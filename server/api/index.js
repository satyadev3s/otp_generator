const { connectDB } = require('../src/config/db');
const app = require('../src/app');

module.exports = async (req, res) => {
  if (req.method !== 'OPTIONS') {
    try {
      await connectDB();
    } catch (err) {
      console.error('Vercel DB connection error:', err.message);
    }
  }
  return app(req, res);
};
