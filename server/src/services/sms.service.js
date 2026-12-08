const env = require('../config/env');

async function sendOtpSms({ to, otp, purpose = 'login' }) {
  if (env.SMS_PROVIDER === 'console' || env.NODE_ENV === 'development' || env.NODE_ENV === 'test') {
    if (env.NODE_ENV !== 'test') {
      console.log(`\n📱 [DEV SMS] To: ${to} | Purpose: ${purpose} | OTP: ${otp} (expires in 5m)\n`);
    }
    return { delivered: true, provider: 'console' };
  }

  if (env.SMS_PROVIDER === 'twilio') {
    // Provider-agnostic hook: ready for Twilio REST API when credentials are provided
    if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN || !env.TWILIO_FROM_NUMBER) {
      throw new Error('Twilio credentials are not configured');
    }
    const auth = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64');
    const body = new URLSearchParams({
      To: to,
      From: env.TWILIO_FROM_NUMBER,
      Body: `Your SecureOTP ${purpose} code is ${otp}. Expires in 5 minutes.`,
    });
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body,
      }
    );
    if (!res.ok) {
      throw new Error(`Twilio SMS failed with status ${res.status}`);
    }
    return { delivered: true, provider: 'twilio' };
  }

  if (env.SMS_PROVIDER === 'fast2sms') {
    if (!env.FAST2SMS_API_KEY) {
      throw new Error('Fast2SMS API key is not configured');
    }
    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: env.FAST2SMS_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        route: 'otp',
        variables_values: otp,
        numbers: to.replace(/^\+/, ''),
      }),
    });
    if (!res.ok) {
      throw new Error(`Fast2SMS failed with status ${res.status}`);
    }
    return { delivered: true, provider: 'fast2sms' };
  }

  return { delivered: true, provider: 'console' };
}

module.exports = { sendOtpSms };
