const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const skipInTest = () => env.NODE_ENV === 'test';

const otpIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_IP',
      message: 'Too many OTP requests from this IP. Please try again later.',
    },
  },
});

const otpIdentifierLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  keyGenerator: (req) => {
    const id = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase() : '';
    return id || req.ip;
  },
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_IDENTIFIER',
      message: 'Too many requests for this account. Please wait before trying again.',
    },
  },
});

const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_VERIFY',
      message: 'Too many verification attempts. Please slow down.',
    },
  },
});

module.exports = {
  otpIpLimiter,
  otpIdentifierLimiter,
  verifyLimiter,
};
