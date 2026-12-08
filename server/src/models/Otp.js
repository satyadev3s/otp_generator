const crypto = require('crypto');
const { query } = require('../config/db');

function mapOtpRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: row.id,
    identifier: row.identifier,
    channel: row.channel,
    otpHash: row.otp_hash,
    purpose: row.purpose,
    attempts: Number(row.attempts),
    expiresAt: new Date(row.expires_at),
    verified: Boolean(row.verified),
    lastSentAt: new Date(row.last_sent_at),
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

const Otp = {
  async findLatestActive({ identifier, purpose, now = new Date() }) {
    const res = await query(
      `SELECT * FROM otps
       WHERE identifier = $1 AND purpose = $2 AND verified = FALSE AND expires_at > $3
       ORDER BY created_at DESC
       LIMIT 1`,
      [identifier, purpose, now]
    );
    return mapOtpRow(res.rows[0]);
  },

  async findLatest({ identifier, purpose }) {
    const res = await query(
      `SELECT * FROM otps
       WHERE identifier = $1 AND purpose = $2
       ORDER BY created_at DESC
       LIMIT 1`,
      [identifier, purpose]
    );
    return mapOtpRow(res.rows[0]);
  },

  async invalidateActive({ identifier, purpose, expiredAt }) {
    await query(
      `UPDATE otps
       SET expires_at = $3, updated_at = NOW()
       WHERE identifier = $1 AND purpose = $2 AND verified = FALSE`,
      [identifier, purpose, expiredAt]
    );
  },

  async create({
    identifier,
    channel = 'email',
    otpHash,
    purpose = 'login',
    attempts = 0,
    expiresAt,
    verified = false,
    lastSentAt = new Date(),
  }) {
    const id = crypto.randomUUID();
    const res = await query(
      `INSERT INTO otps (id, identifier, channel, otp_hash, purpose, attempts, expires_at, verified, last_sent_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [id, identifier, channel, otpHash, purpose, attempts, expiresAt, verified, lastSentAt]
    );
    return mapOtpRow(res.rows[0]);
  },

  async updateById(id, { attempts, expiresAt, verified }) {
    const sets = [];
    const values = [];
    let idx = 1;

    if (attempts !== undefined) {
      sets.push(`attempts = $${idx++}`);
      values.push(attempts);
    }
    if (expiresAt !== undefined) {
      sets.push(`expires_at = $${idx++}`);
      values.push(expiresAt);
    }
    if (verified !== undefined) {
      sets.push(`verified = $${idx++}`);
      values.push(verified);
    }

    if (sets.length === 0) return null;

    sets.push('updated_at = NOW()');
    values.push(id);

    const res = await query(
      `UPDATE otps SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    return mapOtpRow(res.rows[0]);
  },

  async deleteMany() {
    await query('DELETE FROM otps');
  },
};

module.exports = Otp;
