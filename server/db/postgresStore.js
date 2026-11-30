// Production storage: Postgres (e.g. Neon, Supabase or Render Postgres), used when DATABASE_URL is set.
// `query(sql, params)` is anything that returns { rows }: a pg Pool in production, PGlite in tests.

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username      TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower ON users (lower(username));

  -- One row per user: their shelf, reviews and taste profile, stored together as JSON.
  CREATE TABLE IF NOT EXISTS libraries (
    user_id    UUID PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    data       JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
`;

const toUser = (row) =>
  row && { id: row.id, username: row.username, passwordHash: row.password_hash, createdAt: row.created_at };

const createPostgresStore = async (query) => {
  for (const statement of SCHEMA.split(';').map((s) => s.trim()).filter(Boolean)) {
    await query(statement);
  }

  return {
    name: 'Postgres',

    async findUserByName(username) {
      const { rows } = await query('SELECT * FROM users WHERE lower(username) = lower($1)', [username]);
      return toUser(rows[0]) ?? null;
    },

    async findUserById(id) {
      if (!/^[0-9a-f-]{36}$/i.test(id ?? '')) return null; // not a UUID: can't be a user
      const { rows } = await query('SELECT * FROM users WHERE id = $1', [id]);
      return toUser(rows[0]) ?? null;
    },

    async createUser(username, passwordHash) {
      const { rows } = await query(
        'INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING *',
        [username, passwordHash],
      );
      return toUser(rows[0]);
    },

    async getLibrary(userId) {
      const { rows } = await query('SELECT data FROM libraries WHERE user_id = $1', [userId]);
      return rows[0]?.data ?? null;
    },

    async saveLibrary(userId, library) {
      await query(
        `INSERT INTO libraries (user_id, data, updated_at) VALUES ($1, $2, now())
         ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
        [userId, JSON.stringify(library)],
      );
    },
  };
};

module.exports = { createPostgresStore };
