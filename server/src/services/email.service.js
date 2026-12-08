const nodemailer = require('nodemailer');
const env = require('../config/env');
const AppError = require('../utils/AppError');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });

  return transporter;
}

async function sendOtpEmail({ to, otp, purpose = 'login' }) {
  if (env.NODE_ENV === 'test') {
    return { delivered: true, provider: 'test' };
  }

  const mailer = getTransporter();
  if (!mailer) {
    throw new AppError(
      'Gmail/SMTP is not configured. Set SMTP_USER and SMTP_PASS in server/.env and restart the server.',
      500,
      'SMTP_NOT_CONFIGURED'
    );
  }

  const fromAddress =
    env.SMTP_HOST.includes('gmail') && env.SMTP_USER
      ? `"OtpGate" <${env.SMTP_USER}>`
      : env.EMAIL_FROM;

  const info = await mailer.sendMail({
    from: fromAddress,
    to,
    subject: `Your verification code: ${otp}`,
    text: `Your ${purpose} verification code is ${otp}. It expires in 5 minutes.`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 460px; margin: 0 auto; padding: 32px 24px; background: #ffffff; color: #0f172a; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="margin: 0 0 8px; font-size: 20px; font-weight: 700; color: #0f172a;">Your verification code</h2>
        <p style="margin: 0 0 24px; font-size: 14px; color: #64748b;">Use the code below to complete your ${purpose}. It expires in 5 minutes.</p>
        <div style="font-family: monospace; font-size: 32px; font-weight: 700; letter-spacing: 8px; padding: 16px; text-align: center; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; color: #2563eb;">
          ${otp}
        </div>
        <p style="margin: 24px 0 0; font-size: 12px; color: #94a3b8;">If you didn't request this email, you can safely ignore it.</p>
      </div>
    `,
  });

  if (env.NODE_ENV === 'development') {
    console.log(
      `📧 [DEV EMAIL] to=${to} purpose=${purpose} otp=${otp} accepted=${JSON.stringify(info.accepted)} rejected=${JSON.stringify(info.rejected)} response="${info.response}"`
    );
  }

  return { delivered: true, provider: 'smtp' };
}

module.exports = { sendOtpEmail };
