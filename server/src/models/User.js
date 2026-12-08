const crypto = require('crypto');
const { query } = require('../config/db');

function mapUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: row.id,
    name: row.name || '',
    email: row.email || null,
    passwordHash: row.password_hash || null,
    phone: row.phone || null,
    isEmailVerified: Boolean(row.is_email_verified),
    twoFactorEnabled: Boolean(row.two_factor_enabled),
    totpSecret: row.totp_secret || null,
    backupCodes: Array.isArray(row.backup_codes) ? row.backup_codes : [],
    role: row.role || 'user',
    isBlocked: Boolean(row.is_blocked),
    refreshTokens: Array.isArray(row.refresh_tokens) ? row.refresh_tokens : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const User = {
  async findById(id) {
    const res = await query('SELECT * FROM users WHERE id = $1 LIMIT 1', [id]);
    return mapUserRow(res.rows[0]);
  },

  async findOne({ email, phone }) {
    if (email) {
      const res = await query('SELECT * FROM users WHERE email = $1 LIMIT 1', [
        email.trim().toLowerCase(),
      ]);
      return mapUserRow(res.rows[0]);
    }
    if (phone) {
      const res = await query('SELECT * FROM users WHERE phone = $1 LIMIT 1', [phone.trim()]);
      return mapUserRow(res.rows[0]);
    }
    return null;
  },

  async create({
    name = '',
    email = null,
    passwordHash = null,
    phone = null,
    isEmailVerified = false,
    twoFactorEnabled = false,
    role = 'user',
    isBlocked = false,
    refreshTokens = [],
  }) {
    const id = crypto.randomUUID();
    const res = await query(
      `INSERT INTO users (id, name, email, password_hash, phone, is_email_verified, two_factor_enabled, role, is_blocked, refresh_tokens)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
       RETURNING *`,
      [
        id,
        name.trim(),
        email ? email.trim().toLowerCase() : null,
        passwordHash,
        phone ? phone.trim() : null,
        isEmailVerified,
        twoFactorEnabled,
        role,
        isBlocked,
        JSON.stringify(refreshTokens),
      ]
    );
    return mapUserRow(res.rows[0]);
  },

  async updateById(id, fields) {
    const columnMap = {
      name: 'name',
      email: 'email',
      passwordHash: 'password_hash',
      phone: 'phone',
      isEmailVerified: 'is_email_verified',
      twoFactorEnabled: 'two_factor_enabled',
      totpSecret: 'totp_secret',
      backupCodes: 'backup_codes',
      role: 'role',
      isBlocked: 'is_blocked',
      refreshTokens: 'refresh_tokens',
    };

    const sets = [];
    const values = [];
    let idx = 1;

    for (const [key, value] of Object.entries(fields)) {
      const col = columnMap[key];
      if (!col) continue;
      if (col === 'backup_codes' || col === 'refresh_tokens') {
        sets.push(`${col} = $${idx}::jsonb`);
        values.push(JSON.stringify(value));
      } else {
        sets.push(`${col} = $${idx}`);
        values.push(value);
      }
      idx += 1;
    }

    if (sets.length === 0) {
      return this.findById(id);
    }

    sets.push(`updated_at = NOW()`);
    values.push(id);

    const res = await query(
      `UPDATE users SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    return mapUserRow(res.rows[0]);
  },

  async pushRefreshToken(id, session) {
    const user = await this.findById(id);
    if (!user) return null;
    const now = Date.now();
    const nextTokens = (user.refreshTokens || [])
      .filter((s) => new Date(s.expiresAt).getTime() > now)
      .concat([{ id: crypto.randomUUID(), ...session, createdAt: new Date().toISOString() }])
      .slice(-10);
    return this.updateById(id, { refreshTokens: nextTokens });
  },

  async pullRefreshToken(tokenHash) {
    const res = await query(
      `SELECT * FROM users WHERE refresh_tokens @> $1::jsonb LIMIT 1`,
      [JSON.stringify([{ tokenHash }])]
    );
    const user = mapUserRow(res.rows[0]);
    if (!user) return null;
    const nextTokens = (user.refreshTokens || []).filter((s) => s.tokenHash !== tokenHash);
    return this.updateById(user.id, { refreshTokens: nextTokens });
  },

  async deleteMany() {
    await query('DELETE FROM users');
  },
};

module.exports = User;
