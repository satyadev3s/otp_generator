const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const {
  otpIpLimiter,
  otpIdentifierLimiter,
  verifyLimiter,
} = require('../middleware/rateLimiter');
const {
  registerWithPassword,
  loginWithPassword,
  forgotPassword,
  resetPassword,
  requestOtp,
  resendOtp,
  verifyOtp,
  refreshSession,
  logout,
} = require('../controllers/auth.controller');

const router = express.Router();

const identifierSchema = z
  .object({
    identifier: z.string().trim().min(3).max(160),
    channel: z.enum(['email', 'sms']).default('email'),
    purpose: z.enum(['login', 'signup', 'verify', 'reset']).default('login'),
  })
  .superRefine((data, ctx) => {
    if (data.channel === 'email') {
      const emailCheck = z.string().email().safeParse(data.identifier);
      if (!emailCheck.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['identifier'],
          message: 'Please enter a valid email address',
        });
      }
    } else {
      const phoneRegex = /^\+?[1-9]\d{6,14}$/;
      if (!phoneRegex.test(data.identifier.replace(/\s+/g, ''))) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['identifier'],
          message: 'Please enter a valid phone number (e.g. +14155552671)',
        });
      }
    }
  });

const verifySchema = z.object({
  identifier: z.string().trim().min(3).max(160),
  channel: z.enum(['email', 'sms']).default('email'),
  purpose: z.enum(['login', 'signup', 'verify']).default('login'),
  name: z.string().trim().max(80).optional(),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'OTP must be a 6-digit numeric code'),
});

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required').max(128),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

const resetPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'OTP must be a 6-digit numeric code'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

router.post('/register', otpIpLimiter, validate(registerSchema), registerWithPassword);
router.post('/login', otpIpLimiter, validate(loginSchema), loginWithPassword);
router.post('/forgot-password', otpIpLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', verifyLimiter, validate(resetPasswordSchema), resetPassword);
router.post('/otp/request', otpIpLimiter, otpIdentifierLimiter, validate(identifierSchema), requestOtp);
router.post('/otp/resend', otpIpLimiter, otpIdentifierLimiter, validate(identifierSchema), resendOtp);
router.post('/otp/verify', verifyLimiter, validate(verifySchema), verifyOtp);
router.post('/refresh', refreshSession);
router.post('/logout', logout);

module.exports = router;
