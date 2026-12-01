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

  -- Reviews a reader chose to share with everyone (their private notes stay in libraries).
  CREATE TABLE IF NOT EXISTS community_reviews (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    book_id    TEXT NOT NULL,
    book       JSONB NOT NULL,
    rating     SMALLINT NOT NULL DEFAULT 0,
    text       TEXT NOT NULL,
    hidden     BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS community_reviews_book ON community_reviews (book_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS community_reviews_recent ON community_reviews (created_at DESC);

  -- One report per reader per review. Enough reports hide the review.
  CREATE TABLE IF NOT EXISTS review_reports (
    review_id  UUID NOT NULL REFERENCES community_reviews (id) ON DELETE CASCADE,
    user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (review_id, user_id)
  );
`;

const REPORTS_TO_HIDE = 3;
const isUuid = (id) => /^[0-9a-f-]{36}$/i.test(id ?? '');

const REVIEW_COLUMNS = `r.id, r.user_id, u.username, r.book, r.rating, r.text, r.created_at
  FROM community_reviews r JOIN users u ON u.id = r.user_id`;

const toReview = (row) => ({
  id: row.id,
  userId: row.user_id,
  username: row.username,
  book: row.book,
  rating: row.rating,
  text: row.text,
  createdAt: new Date(row.created_at).toISOString(),
});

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
      if (!isUuid(id)) return null; // not a UUID: can't be a user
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

    // ----- Community reviews -----

    async addReview(userId, { book, rating, text }) {
      const { rows } = await query(
        `INSERT INTO community_reviews (user_id, book_id, book, rating, text) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [userId, book.id, JSON.stringify(book), rating, text],
      );
      const added = await query(`SELECT ${REVIEW_COLUMNS} WHERE r.id = $1`, [rows[0].id]);
      return toReview(added.rows[0]);
    },

    // Newest first; `before` (an ISO date) pages further back
    async listRecentReviews({ limit, before }) {
      const { rows } = await query(
        `SELECT ${REVIEW_COLUMNS}
         WHERE NOT r.hidden AND ($2::timestamptz IS NULL OR r.created_at < $2::timestamptz)
         ORDER BY r.created_at DESC LIMIT $1`,
        [limit, before ?? null],
      );
      return rows.map(toReview);
    },

    async listBookReviews(bookId, limit) {
      const { rows } = await query(
        `SELECT ${REVIEW_COLUMNS} WHERE r.book_id = $1 AND NOT r.hidden ORDER BY r.created_at DESC LIMIT $2`,
        [bookId, limit],
      );
      return rows.map(toReview);
    },

    // { [bookId]: { average, count } } counting only reviews with a star rating
    async bookRatings(bookIds) {
      const { rows } = await query(
        `SELECT book_id, avg(rating)::float AS average, count(*)::int AS count FROM community_reviews
         WHERE book_id = ANY($1) AND NOT hidden AND rating > 0 GROUP BY book_id`,
        [bookIds],
      );
      return Object.fromEntries(rows.map((row) => [row.book_id, { average: row.average, count: row.count }]));
    },

    // Only the author can delete; true if something was deleted
    async deleteReview(id, userId) {
      if (!isUuid(id)) return false;
      const { rows } = await query('DELETE FROM community_reviews WHERE id = $1 AND user_id = $2 RETURNING id', [id, userId]);
      return rows.length > 0;
    },

    // -> 'not-found' | 'own' | 'reported' | 'hidden'
    async reportReview(id, userId) {
      if (!isUuid(id)) return 'not-found';
      const { rows } = await query('SELECT user_id FROM community_reviews WHERE id = $1', [id]);
      if (!rows[0]) return 'not-found';
      if (rows[0].user_id === userId) return 'own';
      await query('INSERT INTO review_reports (review_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, userId]);
      const { rows: hidden } = await query(
        `UPDATE community_reviews SET hidden = true
         WHERE id = $1 AND (SELECT count(*) FROM review_reports WHERE review_id = $1) >= $2 RETURNING id`,
        [id, REPORTS_TO_HIDE],
      );
      return hidden.length ? 'hidden' : 'reported';
    },
  };
};

module.exports = { createPostgresStore, REPORTS_TO_HIDE };
