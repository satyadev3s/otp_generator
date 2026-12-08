const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;
let connectionPromise = null;

/**
 * Connect to MongoDB using Mongoose.
 * In development, if the configured MONGODB_URI is unreachable,
 * falls back to an in-memory MongoDB instance so OTP flows work out-of-the-box.
 */
async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = (async () => {
    try {
      mongoose.set('strictQuery', true);
      const conn = await mongoose.connect(env.MONGODB_URI, {
        serverSelectionTimeoutMS: 5000,
      });
      console.log(`✅ MongoDB connected: ${conn.connection.host}`);
      return conn;
    } catch (err) {
      console.error(`❌ MongoDB connection failed: ${err.message}`);
      if (env.NODE_ENV === 'production') {
        if (process.env.VERCEL) {
          throw err;
        }
        process.exit(1);
      }

      if (env.NODE_ENV === 'development') {
        try {
          const { MongoMemoryServer } = require('mongodb-memory-server');
          memoryServer = await MongoMemoryServer.create();
          const uri = memoryServer.getUri();
          const conn = await mongoose.connect(uri);
          console.warn(`⚠️  Using in-memory MongoDB for development: ${conn.connection.host}`);
          return conn;
        } catch (memErr) {
          console.error(`❌ In-memory MongoDB fallback failed: ${memErr.message}`);
        }
      }

      return null;
    } finally {
      connectionPromise = null;
    }
  })();

  return connectionPromise;
}

function getDbStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}

module.exports = { connectDB, getDbStatus };
