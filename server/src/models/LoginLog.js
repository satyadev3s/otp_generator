const crypto = require('crypto');
const { query } = require('../config/db');

function mapLogRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: row.id,
    user: row.user_id || null,
    identifier: row.identifier || null,
    ip: row.ip,
    device: row.device,
    method: row.method,
    status: row.status,
    reason: row.reason || null,
    createdAt: new Date(row.created_at),
  };
}

const LoginLog = {
  async create({
    user = null,
    identifier = null,
    ip = '0.0.0.0',
    device = 'Unknown device',
    method,
    status,
    reason = null,
  }) {
    const id = crypto.randomUUID();
    const res = await query(
      `INSERT INTO login_logs (id, user_id, identifier, ip, device, method, status, reason)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [id, user, identifier, ip, device, method, status, reason]
    );
    return mapLogRow(res.rows[0]);
  },

  async findByUser(userId, limit = 50) {
    const res = await query(
      `SELECT * FROM login_logs
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [userId, limit]
    );
    return res.rows.map(mapLogRow);
  },

  async deleteMany() {
    await query('DELETE FROM login_logs');
  },
};

module.exports = LoginLog;
