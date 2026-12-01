// Picks where accounts are stored: Postgres when DATABASE_URL is set (production), otherwise a local JSON file.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createJsonStore } = require('./jsonStore');
const { createPostgresStore } = require('./postgresStore');

const EMPTY_LIBRARY = { shelf: [], reviews: {} };

let store;

const connect = async () => {
  if (process.env.DATABASE_URL) {
    const { Pool } = require('pg');
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      // Hosted databases require SSL; local ones usually don't
      ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false },
    });
    store = await createPostgresStore((sql, params) => pool.query(sql, params));
  } else {
    store = createJsonStore();
  }
  console.log(`Accounts stored in: ${store.name}`);
};

// Secret used to sign login cookies. In production it must come from the environment;
// locally one is generated once and kept in server/data/.
const getSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET must be set in production');
  const file = path.join(__dirname, '..', 'data', 'secret.txt');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(48).toString('hex'));
  return fs.readFileSync(file, 'utf8').trim();
};

module.exports = {
  connect,
  getSecret,
  findUserByName: (username) => store.findUserByName(username),
  findUserById: (id) => store.findUserById(id),
  createUser: (username, passwordHash) => store.createUser(username, passwordHash),
  getLibrary: async (userId) => (await store.getLibrary(userId)) ?? EMPTY_LIBRARY,
  saveLibrary: (userId, library) => store.saveLibrary(userId, library),
  addReview: (userId, review) => store.addReview(userId, review),
  listRecentReviews: (options) => store.listRecentReviews(options),
  listBookReviews: (bookId, limit) => store.listBookReviews(bookId, limit),
  bookRatings: (bookIds) => store.bookRatings(bookIds),
  deleteReview: (id, userId) => store.deleteReview(id, userId),
  reportReview: (id, userId) => store.reportReview(id, userId),
};
