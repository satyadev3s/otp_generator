const express = require('express');
const mongoose = require('mongoose');
const AppError = require('../utils/AppError');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const meRoutes = require('./me.routes');

const router = express.Router();

function requireDbConnection(_req, _res, next) {
  if (mongoose.connection.readyState !== 1) {
    return next(
      new AppError(
        'Database is not connected. Please start MongoDB or check server logs.',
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
