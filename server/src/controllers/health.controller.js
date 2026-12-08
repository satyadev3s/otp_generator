const { getDbStatus } = require('../config/db');
const env = require('../config/env');

function getHealth(_req, res) {
  res.status(200).json({
    success: true,
    data: {
      service: 'secureotp-api',
      status: 'ok',
      environment: env.NODE_ENV,
      database: getDbStatus(),
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
}

module.exports = { getHealth };
