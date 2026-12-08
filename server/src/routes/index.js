const express = require('express');
const AppError = require('../utils/AppError');
const { isDbConnected } = require('../config/db');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const meRoutes = require('./me.routes');

const router = express.Router();

function requireDbConnection(_req, _res, next) {
  if (!isDbConnected()) {
    return next(
      new AppError(
        'Database is not connected. Please configure DATABASE_URL or check server logs.',
        503,
        'DATABASE_UNAVAILABLE'
      )
    );
  }
  return next();
}

router.use('/health', healthRoutes);
router.use('/auth', requireDbConnection, authRoutes);
router.use('/me', requireDbConnection, meRoutes);

module.exports = router;
