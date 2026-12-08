const asyncHandler = require('../utils/asyncHandler');
const User = require('../models/User');
const LoginLog = require('../models/LoginLog');

const getMe = asyncHandler(async (req, res) => {
  const user = req.user;
  res.status(200).json({
    success: true,
    data: {
      user: {
        id: user._id.toString(),
        name: user.name || '',
        email: user.email || null,
        phone: user.phone || null,
        isEmailVerified: user.isEmailVerified,
        twoFactorEnabled: user.twoFactorEnabled,
        role: user.role,
        isBlocked: user.isBlocked,
        createdAt: user.createdAt,
      },
    },
  });
});

const getLoginHistory = asyncHandler(async (req, res) => {
  const logs = await LoginLog.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  res.status(200).json({
    success: true,
    data: { logs },
  });
});

const getSessions = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+refreshTokens').lean();
  const now = new Date();
  const sessions = (user?.refreshTokens || [])
    .filter((s) => new Date(s.expiresAt) > now)
    .map((s) => ({
      id: s._id.toString(),
      device: s.device,
      ip: s.ip,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
    }));

  res.status(200).json({
    success: true,
    data: { sessions },
  });
});

module.exports = {
  getMe,
  getLoginHistory,
  getSessions,
};
