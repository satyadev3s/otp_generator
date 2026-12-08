const bcrypt = require('bcryptjs');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const User = require('../models/User');
const env = require('../config/env');
const { createAndSendOtp, verifyOtpCode, verifyResetOtp } = require('../services/otp.service');
const {
  REFRESH_COOKIE_NAME,
  REFRESH_TTL_MS,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  setRefreshCookie,
  clearRefreshCookie,
} = require('../services/jwt.service');

function extractClientMeta(req) {
  const ip = req.ip || req.headers['x-forwarded-for'] || '0.0.0.0';
  const device = (req.headers['user-agent'] || 'Unknown device').slice(0, 160);
  return { ip: String(ip), device };
}

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name || '',
    email: user.email || null,
    phone: user.phone || null,
    isEmailVerified: user.isEmailVerified,
    twoFactorEnabled: user.twoFactorEnabled,
    role: user.role,
    isBlocked: user.isBlocked,
    createdAt: user.createdAt,
  };
}

const registerWithPassword = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = email.trim().toLowerCase();
  const rounds = env.NODE_ENV === 'test' ? 6 : 10;
  const passwordHash = await bcrypt.hash(password, rounds);

  let user = await User.findOne({ email: normalizedEmail });
  if (user && user.isEmailVerified) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
  }

  if (!user) {
    user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      isEmailVerified: false,
    });
  } else {
    user.name = name.trim();
    user.passwordHash = passwordHash;
    await user.save();
  }

  const otpResult = await createAndSendOtp({
    identifier: normalizedEmail,
    channel: 'email',
    purpose: 'signup',
  });

  res.status(201).json({
    success: true,
    data: {
      identifier: normalizedEmail,
      channel: 'email',
      purpose: 'signup',
      ...otpResult,
    },
  });
});

const loginWithPassword = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (user.isBlocked) {
    throw new AppError('Account is suspended. Contact support.', 403, 'USER_BLOCKED');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const otpResult = await createAndSendOtp({
    identifier: normalizedEmail,
    channel: 'email',
    purpose: 'login',
  });

  res.status(200).json({
    success: true,
    data: {
      identifier: normalizedEmail,
      channel: 'email',
      purpose: 'login',
      ...otpResult,
    },
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  const otpResult = await createAndSendOtp({
    identifier: normalizedEmail,
    channel: 'email',
    purpose: 'reset',
  });

  res.status(200).json({
    success: true,
    data: {
      identifier: normalizedEmail,
      ...otpResult,
    },
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;
  const normalizedEmail = await verifyResetOtp({ identifier: email, otp });

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash +refreshTokens');
  if (!user) {
    throw new AppError('Unable to reset password for this account', 400, 'RESET_FAILED');
  }
  if (user.isBlocked) {
    throw new AppError('Account is suspended. Contact support.', 403, 'USER_BLOCKED');
  }

  const rounds = env.NODE_ENV === 'test' ? 6 : 10;
  user.passwordHash = await bcrypt.hash(newPassword, rounds);
  user.isEmailVerified = true;
  user.refreshTokens = []; // Revoke active sessions on password reset
  await user.save();

  res.status(200).json({
    success: true,
    data: {
      message: 'Password updated successfully. You can now sign in.',
    },
  });
});

const requestOtp = asyncHandler(async (req, res) => {
  const { identifier, channel, purpose } = req.body;
  const result = await createAndSendOtp({ identifier, channel, purpose });
  res.status(200).json({
    success: true,
    data: result,
  });
});

const resendOtp = asyncHandler(async (req, res) => {
  const { identifier, channel, purpose } = req.body;
  const result = await createAndSendOtp({ identifier, channel, purpose });
  res.status(200).json({
    success: true,
    data: result,
  });
});

const verifyOtp = asyncHandler(async (req, res) => {
  const { identifier, channel, purpose, otp, name } = req.body;
  const { ip, device } = extractClientMeta(req);

  const user = await verifyOtpCode({
    identifier,
    channel,
    purpose,
    otp,
    name,
    ip,
    device,
  });

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const tokenHash = hashToken(refreshToken);

  await User.findByIdAndUpdate(user._id, {
    $push: {
      refreshTokens: {
        $each: [
          {
            tokenHash,
            device,
            ip,
            expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
          },
        ],
        $slice: -10, // Keep up to 10 most recent active sessions
      },
    },
  });

  setRefreshCookie(res, refreshToken);

  res.status(200).json({
    success: true,
    data: {
      accessToken,
      user: sanitizeUser(user),
      requiresTwoFactor: Boolean(user.twoFactorEnabled),
    },
  });
});

const refreshSession = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!incomingToken) {
    throw new AppError('Refresh token missing', 401, 'REFRESH_MISSING');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(incomingToken);
  } catch {
    clearRefreshCookie(res);
    throw new AppError('Invalid or expired refresh token', 401, 'REFRESH_INVALID');
  }

  const incomingHash = hashToken(incomingToken);
  const user = await User.findById(decoded.sub).select('+refreshTokens');

  if (!user || user.isBlocked) {
    clearRefreshCookie(res);
    throw new AppError('Session unavailable', 401, 'REFRESH_INVALID');
  }

  const now = new Date();
  const matchingSession = user.refreshTokens.find(
    (s) => s.tokenHash === incomingHash && s.expiresAt > now
  );

  if (!matchingSession) {
    clearRefreshCookie(res);
    throw new AppError('Session revoked or expired', 401, 'REFRESH_REVOKED');
  }

  // Rotate refresh token
  const { ip, device } = extractClientMeta(req);
  const newRefreshToken = signRefreshToken(user);
  const newHash = hashToken(newRefreshToken);

  user.refreshTokens = user.refreshTokens
    .filter((s) => s.tokenHash !== incomingHash && s.expiresAt > now)
    .concat([
      {
        tokenHash: newHash,
        device,
        ip,
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      },
    ]);
  await user.save();

  const accessToken = signAccessToken(user);
  setRefreshCookie(res, newRefreshToken);

  res.status(200).json({
    success: true,
    data: {
      accessToken,
      user: sanitizeUser(user),
    },
  });
});

const logout = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (incomingToken) {
    const incomingHash = hashToken(incomingToken);
    await User.updateOne(
      { 'refreshTokens.tokenHash': incomingHash },
      { $pull: { refreshTokens: { tokenHash: incomingHash } } }
    );
  }
  clearRefreshCookie(res);
  res.status(200).json({
    success: true,
    data: { message: 'Logged out successfully' },
  });
});

module.exports = {
  registerWithPassword,
  loginWithPassword,
  forgotPassword,
  resetPassword,
  requestOtp,
  resendOtp,
  verifyOtp,
  refreshSession,
  logout,
};
