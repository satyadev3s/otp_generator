const mongoose = require('mongoose');

const loginLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    identifier: {
      type: String,
      trim: true,
      lowercase: true,
    },
    ip: {
      type: String,
      default: '0.0.0.0',
    },
    device: {
      type: String,
      default: 'Unknown device',
    },
    method: {
      type: String,
      enum: ['email-otp', 'sms-otp', 'totp'],
      required: true,
    },
    status: {
      type: String,
      enum: ['success', 'failed'],
      required: true,
    },
    reason: {
      type: String,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { versionKey: false }
);

module.exports = mongoose.model('LoginLog', loginLogSchema);
