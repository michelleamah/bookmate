// Local development storage: a JSON file in server/data/ (git-ignored). Easy to inspect, no setup.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const createJsonStore = () => {
  fs.mkdirSync(DATA_DIR, { recursive: true });

  let db;
  try {
    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    db = { users: [], libraries: {} };
  }

  // Write to a temp file first so a crash mid-write can't corrupt the database.
  const save = () => {
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, DB_FILE);
  };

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
  };
};

module.exports = { createJsonStore };
