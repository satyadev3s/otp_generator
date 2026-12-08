process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/secureotp_test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_key_32_characters_long';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_key_32_characters_long';
process.env.TOTP_ENCRYPTION_KEY =
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

const mongoose = require('mongoose');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const User = require('../src/models/User');
const Otp = require('../src/models/Otp');
const LoginLog = require('../src/models/LoginLog');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await User.deleteMany({});
  await Otp.deleteMany({});
  await LoginLog.deleteMany({});
});

describe('OTP Security Requirements', () => {
  test('1. Expired OTP is rejected with 400 OTP_EXPIRED', async () => {
    const email = 'expired@example.com';
    const otpCode = '123456';
    const otpHash = await bcrypt.hash(otpCode, 6);

    await Otp.create({
      identifier: email,
      channel: 'email',
      otpHash,
      purpose: 'login',
      attempts: 0,
      expiresAt: new Date(Date.now() - 10_000),
      verified: false,
      lastSentAt: new Date(Date.now() - 60_000),
    });

    const res = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ identifier: email, channel: 'email', purpose: 'login', otp: otpCode });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('OTP_EXPIRED');
  });

  test('2. Wrong OTP five times invalidates the OTP and rejects further attempts', async () => {
    const email = 'bruteforce@example.com';
    const realOtp = '654321';
    const otpHash = await bcrypt.hash(realOtp, 6);

    await Otp.create({
      identifier: email,
      channel: 'email',
      otpHash,
      purpose: 'login',
      attempts: 0,
      expiresAt: new Date(Date.now() + 5 * 60_000),
      verified: false,
      lastSentAt: new Date(),
    });

    // Attempts 1 through 4 return 400 OTP_INVALID with decremented attemptsRemaining
    for (let i = 1; i <= 4; i++) {
      const res = await request(app)
        .post('/api/v1/auth/otp/verify')
        .send({ identifier: email, channel: 'email', purpose: 'login', otp: '000000' });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('OTP_INVALID');
      expect(res.body.error.details.attemptsRemaining).toBe(5 - i);
    }

    // 5th wrong attempt triggers 429 OTP_MAX_ATTEMPTS and invalidates the OTP
    const fifth = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ identifier: email, channel: 'email', purpose: 'login', otp: '000000' });

    expect(fifth.status).toBe(429);
    expect(fifth.body.error.code).toBe('OTP_MAX_ATTEMPTS');

    // Even the real OTP is now rejected because the record was invalidated
    const afterLockout = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ identifier: email, channel: 'email', purpose: 'login', otp: realOtp });

    expect(afterLockout.status).toBe(400);
    expect(afterLockout.body.error.code).toBe('OTP_EXPIRED');
  });

  test('3. Reused OTP is rejected after successful verification', async () => {
    const email = 'reuse@example.com';
    const otpCode = '482910';
    const otpHash = await bcrypt.hash(otpCode, 6);

    await Otp.create({
      identifier: email,
      channel: 'email',
      otpHash,
      purpose: 'login',
      attempts: 0,
      expiresAt: new Date(Date.now() + 5 * 60_000),
      verified: false,
      lastSentAt: new Date(),
    });

    const first = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ identifier: email, channel: 'email', purpose: 'login', otp: otpCode });

    expect(first.status).toBe(200);
    expect(first.body.success).toBe(true);
    expect(first.body.data.accessToken).toBeTruthy();

    // Replay the same OTP
    const second = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ identifier: email, channel: 'email', purpose: 'login', otp: otpCode });

    expect(second.status).toBe(400);
    expect(second.body.success).toBe(false);
    expect(second.body.error.code).toBe('OTP_ALREADY_USED');
  });

  test('4. Resend before 30s cooldown is rejected with 429 OTP_COOLDOWN', async () => {
    const email = 'cooldown@example.com';

    const first = await request(app)
      .post('/api/v1/auth/otp/request')
      .send({ identifier: email, channel: 'email', purpose: 'login' });

    expect(first.status).toBe(200);

    const immediateResend = await request(app)
      .post('/api/v1/auth/otp/resend')
      .send({ identifier: email, channel: 'email', purpose: 'login' });

    expect(immediateResend.status).toBe(429);
    expect(immediateResend.body.success).toBe(false);
    expect(immediateResend.body.error.code).toBe('OTP_COOLDOWN');
    expect(immediateResend.body.error.details.retryAfterSeconds).toBeGreaterThan(0);
    expect(immediateResend.body.error.details.retryAfterSeconds).toBeLessThanOrEqual(30);
  });

  test('5. Enumeration protection: identical response for existing and unknown emails', async () => {
    await User.create({ email: 'known@example.com', isEmailVerified: true });

    const knownRes = await request(app)
      .post('/api/v1/auth/otp/request')
      .send({ identifier: 'known@example.com', channel: 'email', purpose: 'login' });

    const unknownRes = await request(app)
      .post('/api/v1/auth/otp/request')
      .send({ identifier: 'unknown-user-xyz@example.com', channel: 'email', purpose: 'login' });

    expect(knownRes.status).toBe(200);
    expect(unknownRes.status).toBe(200);
    expect(unknownRes.body).toEqual(knownRes.body);
  });

  test('6. Forgot password & reset password updates passwordHash and revokes sessions in DB', async () => {
    const email = 'resetuser@example.com';
    const oldPasswordHash = await bcrypt.hash('OldPass123!', 6);
    await User.create({
      name: 'Reset User',
      email,
      passwordHash: oldPasswordHash,
      isEmailVerified: true,
      refreshTokens: [
        {
          tokenHash: 'stale_session_hash',
          device: 'Old Browser',
          ip: '127.0.0.1',
          expiresAt: new Date(Date.now() + 60_000),
        },
      ],
    });

    const resetOtp = '739201';
    await Otp.create({
      identifier: email,
      channel: 'email',
      otpHash: await bcrypt.hash(resetOtp, 6),
      purpose: 'reset',
      attempts: 0,
      expiresAt: new Date(Date.now() + 5 * 60_000),
      verified: false,
      lastSentAt: new Date(),
    });

    const resetRes = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ email, otp: resetOtp, newPassword: 'NewSecurePassword99!' });

    expect(resetRes.status).toBe(200);
    expect(resetRes.body.success).toBe(true);

    // Verify sessions were revoked and new password works on /login
    const updatedUser = await User.findOne({ email }).select('+refreshTokens');
    expect(updatedUser.refreshTokens).toHaveLength(0);

    const oldLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: 'OldPass123!' });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: 'NewSecurePassword99!' });
    expect(newLogin.status).toBe(200);
  });
});
