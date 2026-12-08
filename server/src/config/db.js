const { Pool } = require('pg');
const env = require('./env');

let pool = null;
let initialized = false;
let connectionPromise = null;

function shouldUseSsl(connectionString) {
  if (!connectionString) return false;
  if (/localhost|127\.0\.0\.1/.test(connectionString) && env.NODE_ENV !== 'production') {
    return false;
  }
  return true;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  name VARCHAR(80) NOT NULL DEFAULT '',
  email VARCHAR(255) UNIQUE,
  password_hash TEXT,
  phone VARCHAR(50) UNIQUE,
  is_email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  totp_secret TEXT,
  backup_codes JSONB NOT NULL DEFAULT '[]'::jsonb,
  role VARCHAR(20) NOT NULL DEFAULT 'user',
  is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  refresh_tokens JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS otps (
  id UUID PRIMARY KEY,
  identifier VARCHAR(255) NOT NULL,
  channel VARCHAR(20) NOT NULL DEFAULT 'email',
  otp_hash TEXT NOT NULL,
  purpose VARCHAR(20) NOT NULL DEFAULT 'login',
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  last_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_otps_lookup ON otps (identifier, purpose, verified);
CREATE INDEX IF NOT EXISTS idx_otps_expires_at ON otps (expires_at);

CREATE TABLE IF NOT EXISTS login_logs (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  identifier VARCHAR(255),
  ip VARCHAR(100) NOT NULL DEFAULT '0.0.0.0',
  device VARCHAR(255) NOT NULL DEFAULT 'Unknown device',
  method VARCHAR(20) NOT NULL,
  status VARCHAR(20) NOT NULL,
  reason VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_login_logs_user_id ON login_logs (user_id, created_at DESC);
`;

async function ensureSchema(targetPool) {
  await targetPool.query(SCHEMA_SQL);
}

/**
 * Connect to PostgreSQL using pg Pool and ensure schema tables exist.
 */
async function connectDB() {
  if (pool && initialized) {
    return pool;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = (async () => {
    try {
      if (!pool) {
        if (!env.DATABASE_URL) {
          throw new Error('DATABASE_URL (or POSTGRES_URL) is not configured');
        }
        pool = new Pool({
          connectionString: env.DATABASE_URL,
          ssl: shouldUseSsl(env.DATABASE_URL) ? { rejectUnauthorized: false } : false,
          max: 5,
          connectionTimeoutMillis: 5000,
        });
      }

      await pool.query('SELECT 1');
      await ensureSchema(pool);
      initialized = true;
      console.log('✅ PostgreSQL connected');
      return pool;
    } catch (err) {
      console.error(`❌ PostgreSQL connection failed: ${err.message}`);
      initialized = false;
      if (env.NODE_ENV === 'production') {
        if (process.env.VERCEL) {
          throw err;
        }
        process.exit(1);
      }
      return null;
    } finally {
      connectionPromise = null;
    }
  })();

  return connectionPromise;
}

function setPool(customPool, isReady = true) {
  pool = customPool;
  initialized = isReady;
}

function getPool() {
  if (!pool) {
    throw new Error('PostgreSQL pool is not initialized');
  }
  return pool;
}

async function query(text, params = []) {
  return getPool().query(text, params);
}

function isDbConnected() {
  return Boolean(pool && initialized);
}

function getDbStatus() {
  return isDbConnected() ? 'connected' : 'disconnected';
}

async function closeDB() {
  if (pool) {
    await pool.end();
    pool = null;
    initialized = false;
  }
}

module.exports = {
  connectDB,
  ensureSchema,
  setPool,
  getPool,
  query,
  isDbConnected,
  getDbStatus,
  closeDB,
};
