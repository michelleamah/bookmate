// Local development storage: a JSON file in server/data/ (git-ignored). Easy to inspect, no setup.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const REPORTS_TO_HIDE = 3;

const createJsonStore = () => {
  fs.mkdirSync(DATA_DIR, { recursive: true });

  let db;
  try {
    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    db = { users: [], libraries: {} };
  }
  db.communityReviews ??= [];
  db.reviewReports ??= [];

  // Write to a temp file first so a crash mid-write can't corrupt the database.
  const save = () => {
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, DB_FILE);
  };

  // Newest first, without hidden ones
  const visible = () =>
    db.communityReviews.filter((r) => !r.hidden).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const withUsername = ({ hidden, ...review }) => ({
    ...review,
    username: db.users.find((user) => user.id === review.userId)?.username ?? 'reader',
  });

  return {
    name: 'JSON file (server/data/db.json)',

    async findUserByName(username) {
      return db.users.find((user) => user.username.toLowerCase() === username.toLowerCase()) ?? null;
    },

    async findUserById(id) {
      return db.users.find((user) => user.id === id) ?? null;
    },

    async createUser(username, passwordHash) {
      const user = { id: crypto.randomUUID(), username, passwordHash, createdAt: new Date().toISOString() };
      db.users.push(user);
      db.libraries[user.id] = null;
      save();
      return user;
    },

    async getLibrary(userId) {
      return db.libraries[userId] ?? null;
    },

    async saveLibrary(userId, library) {
      db.libraries[userId] = library;
      save();
    },

    // ----- Community reviews (same behaviour as postgresStore.js) -----

    async addReview(userId, { book, rating, text }) {
      const review = { id: crypto.randomUUID(), userId, book, rating, text, hidden: false, createdAt: new Date().toISOString() };
      db.communityReviews.push(review);
      save();
      return withUsername(review);
    },

    async listRecentReviews({ limit, before }) {
      return visible()
        .filter((r) => !before || r.createdAt < new Date(before).toISOString())
        .slice(0, limit)
        .map(withUsername);
    },

    async listBookReviews(bookId, limit) {
      return visible().filter((r) => r.book.id === bookId).slice(0, limit).map(withUsername);
    },

    async bookRatings(bookIds) {
      const ratings = {};
      for (const id of bookIds) {
        const stars = visible().filter((r) => r.book.id === id && r.rating > 0).map((r) => r.rating);
        if (stars.length) ratings[id] = { average: stars.reduce((a, b) => a + b, 0) / stars.length, count: stars.length };
      }
      return ratings;
    },

    async deleteReview(id, userId) {
      const before = db.communityReviews.length;
      db.communityReviews = db.communityReviews.filter((r) => !(r.id === id && r.userId === userId));
      db.reviewReports = db.reviewReports.filter((report) => db.communityReviews.some((r) => r.id === report.reviewId));
      save();
      return db.communityReviews.length < before;
    },

    async reportReview(id, userId) {
      const review = db.communityReviews.find((r) => r.id === id);
      if (!review) return 'not-found';
      if (review.userId === userId) return 'own';
      if (!db.reviewReports.some((r) => r.reviewId === id && r.userId === userId)) {
        db.reviewReports.push({ reviewId: id, userId, createdAt: new Date().toISOString() });
      }
      if (db.reviewReports.filter((r) => r.reviewId === id).length >= REPORTS_TO_HIDE) review.hidden = true;
      save();
      return review.hidden ? 'hidden' : 'reported';
    },
  };
};

module.exports = { createJsonStore };
