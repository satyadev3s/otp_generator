const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyAccessToken } = require('../services/jwt.service');

const requireAuth = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }

  const decoded = verifyAccessToken(token);
  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new AppError('User no longer exists', 401, 'UNAUTHORIZED');
  }
  if (user.isBlocked) {
    throw new AppError('Account is suspended', 403, 'USER_BLOCKED');
  }

  req.user = user;
  next();
});

function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError('Administrator access required', 403, 'FORBIDDEN'));
  }
  return next();
}

module.exports = { requireAuth, requireAdmin };
