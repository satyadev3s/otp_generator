const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const Otp = require('../models/Otp');
const User = require('../models/User');
const LoginLog = require('../models/LoginLog');
const AppError = require('../utils/AppError');
const env = require('../config/env');
const { sendOtpEmail } = require('./email.service');
const { sendOtpSms } = require('./sms.service');

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
const MAX_ATTEMPTS = 5;
const BCRYPT_ROUNDS = env.NODE_ENV === 'test' ? 6 : 10;

function normalizeIdentifier(identifier, channel) {
  const trimmed = identifier.trim();
  return channel === 'email' ? trimmed.toLowerCase() : trimmed.replace(/\s+/g, '');
}

function generateNumericOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

async function createAndSendOtp({ identifier, channel = 'email', purpose = 'login' }) {
  const normalized = normalizeIdentifier(identifier, channel);
  const now = new Date();

  // Enforce 30-second resend cooldown on the server
  const recentOtp = await Otp.findLatestActive({
    identifier: normalized,
    purpose,
    now,
  });

  if (recentOtp && recentOtp.lastSentAt) {
    const elapsedMs = now.getTime() - recentOtp.lastSentAt.getTime();
    if (elapsedMs < RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((RESEND_COOLDOWN_MS - elapsedMs) / 1000);
      throw new AppError(
        `Please wait ${retryAfterSeconds}s before requesting another code`,
        429,
        'OTP_COOLDOWN',
        { retryAfterSeconds }
      );
    }
  }

  // Invalidate any previous active OTPs for this identifier + purpose
  await Otp.invalidateActive({
    identifier: normalized,
    purpose,
    expiredAt: new Date(now.getTime() - 1000),
  });

  const otp = generateNumericOtp();
  const otpHash = await bcrypt.hash(otp, BCRYPT_ROUNDS);
  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

  await Otp.create({
    identifier: normalized,
    channel,
    otpHash,
    purpose,
    attempts: 0,
    expiresAt,
    verified: false,
    lastSentAt: now,
  });

  // Check if user exists (for blocked check, without leaking existence in response!)
  const userQuery = channel === 'email' ? { email: normalized } : { phone: normalized };
  const existingUser = await User.findOne(userQuery);

  if (!existingUser || !existingUser.isBlocked) {
    if (channel === 'email') {
      await sendOtpEmail({ to: normalized, otp, purpose });
    } else {
      await sendOtpSms({ to: normalized, otp, purpose });
    }
  }

  // Identical response for existing and non-existing users (prevents enumeration)
  return {
    message: 'If this identifier is eligible, a 6-digit verification code has been sent.',
    expiresInSeconds: OTP_EXPIRY_MS / 1000,
    cooldownSeconds: RESEND_COOLDOWN_MS / 1000,
  };
}

async function verifyOtpCode({
  identifier,
  channel = 'email',
  purpose = 'login',
  otp,
  name = '',
  ip = '0.0.0.0',
  device = 'Unknown device',
}) {
  const normalized = normalizeIdentifier(identifier, channel);
  const now = new Date();
  const method = channel === 'email' ? 'email-otp' : 'sms-otp';

  // Find latest OTP for identifier + purpose
  const record = await Otp.findLatest({
    identifier: normalized,
    purpose,
  });

  const userQuery = channel === 'email' ? { email: normalized } : { phone: normalized };
  const existingUser = await User.findOne(userQuery);

  const logAttempt = async (status, reason = null, userId = existingUser?._id || null) => {
    await LoginLog.create({
      user: userId,
      identifier: normalized,
      ip,
      device,
      method,
      status,
      reason,
    });
  };

  if (!record) {
    await logAttempt('failed', 'OTP_NOT_FOUND');
    throw new AppError('Invalid or expired verification code', 400, 'OTP_INVALID');
  }

  if (record.verified) {
    await logAttempt('failed', 'OTP_ALREADY_USED');
    throw new AppError('This verification code has already been used', 400, 'OTP_ALREADY_USED');
  }

  if (record.expiresAt <= now) {
    await logAttempt('failed', 'OTP_EXPIRED');
    throw new AppError('Verification code has expired. Please request a new one.', 400, 'OTP_EXPIRED');
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    await logAttempt('failed', 'OTP_MAX_ATTEMPTS');
    throw new AppError(
      'Maximum verification attempts exceeded. Please request a new code.',
      429,
      'OTP_MAX_ATTEMPTS'
    );
  }

  const isMatch = await bcrypt.compare(otp, record.otpHash);

  if (!isMatch) {
    const nextAttempts = record.attempts + 1;
    const exhausted = nextAttempts >= MAX_ATTEMPTS;
    const nextExpiresAt = exhausted ? new Date(now.getTime() - 1000) : record.expiresAt;
    await Otp.updateById(record.id, {
      attempts: nextAttempts,
      expiresAt: nextExpiresAt,
    });
    await logAttempt('failed', exhausted ? 'OTP_MAX_ATTEMPTS' : 'OTP_MISMATCH');

    if (exhausted) {
      throw new AppError(
        'Maximum verification attempts exceeded. Code invalidated.',
        429,
        'OTP_MAX_ATTEMPTS'
      );
    }

    throw new AppError(
      `Invalid verification code. ${MAX_ATTEMPTS - nextAttempts} attempt(s) remaining.`,
      400,
      'OTP_INVALID',
      { attemptsRemaining: MAX_ATTEMPTS - nextAttempts }
    );
  }

  // Mark OTP as verified (single-use)
  await Otp.updateById(record.id, { verified: true });

  // Passwordless user provisioning or lookup
  let user = existingUser;
  if (!user) {
    user = await User.create({
      ...(name ? { name: name.trim() } : {}),
      ...(channel === 'email' ? { email: normalized, isEmailVerified: true } : { phone: normalized }),
    });
  } else {
    if (user.isBlocked) {
      await logAttempt('failed', 'USER_BLOCKED', user.id);
      throw new AppError('Account is suspended. Contact support.', 403, 'USER_BLOCKED');
    }
    const updates = {};
    if (name && !user.name) {
      updates.name = name.trim();
    }
    if (channel === 'email' && !user.isEmailVerified) {
      updates.isEmailVerified = true;
    }
    if (Object.keys(updates).length > 0) {
      user = await User.updateById(user.id, updates);
    }
  }

  await logAttempt('success', null, user._id);
  return user;
}

async function verifyResetOtp({ identifier, otp }) {
  const normalized = normalizeIdentifier(identifier, 'email');
  const now = new Date();

  const record = await Otp.findLatest({
    identifier: normalized,
    purpose: 'reset',
  });

  if (!record) {
    throw new AppError('Invalid or expired verification code', 400, 'OTP_INVALID');
  }
  if (record.verified) {
    throw new AppError('This verification code has already been used', 400, 'OTP_ALREADY_USED');
  }
  if (record.expiresAt <= now) {
    throw new AppError('Verification code has expired. Please request a new one.', 400, 'OTP_EXPIRED');
  }
  if (record.attempts >= MAX_ATTEMPTS) {
    throw new AppError(
      'Maximum verification attempts exceeded. Please request a new code.',
      429,
      'OTP_MAX_ATTEMPTS'
    );
  }

  const isMatch = await bcrypt.compare(otp, record.otpHash);
  if (!isMatch) {
    const nextAttempts = record.attempts + 1;
    const exhausted = nextAttempts >= MAX_ATTEMPTS;
    const nextExpiresAt = exhausted ? new Date(now.getTime() - 1000) : record.expiresAt;
    await Otp.updateById(record.id, {
      attempts: nextAttempts,
      expiresAt: nextExpiresAt,
    });

    if (exhausted) {
      throw new AppError(
        'Maximum verification attempts exceeded. Code invalidated.',
        429,
        'OTP_MAX_ATTEMPTS'
      );
    }
    throw new AppError(
      `Invalid verification code. ${MAX_ATTEMPTS - nextAttempts} attempt(s) remaining.`,
      400,
      'OTP_INVALID',
      { attemptsRemaining: MAX_ATTEMPTS - nextAttempts }
    );
  }

  await Otp.updateById(record.id, { verified: true });
  return normalized;
}

module.exports = {
  OTP_EXPIRY_MS,
  RESEND_COOLDOWN_MS,
  MAX_ATTEMPTS,
  normalizeIdentifier,
  generateNumericOtp,
  createAndSendOtp,
  verifyOtpCode,
  verifyResetOtp,
};
