// A tiny JSON-file database: plenty for a prototype, and easy to inspect.
// Lives in server/data/ (git-ignored). Swap for a real database (e.g. Postgres) before going live.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const SECRET_FILE = path.join(DATA_DIR, 'secret.txt');

fs.mkdirSync(DATA_DIR, { recursive: true });

const EMPTY_DB = { users: [], libraries: {} };

const load = () => {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return structuredClone(EMPTY_DB);
  }
};

let db = load();

// Write to a temp file first so a crash mid-write can't corrupt the database.
const save = () => {
  const tmp = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
};

// Secret used to sign login cookies: from the environment, or generated once and kept on disk.
const getSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (!fs.existsSync(SECRET_FILE)) fs.writeFileSync(SECRET_FILE, crypto.randomBytes(48).toString('hex'));
  return fs.readFileSync(SECRET_FILE, 'utf8').trim();
};

const findUserByName = (username) =>
  db.users.find((user) => user.username.toLowerCase() === username.toLowerCase());

const findUserById = (id) => db.users.find((user) => user.id === id);

const createUser = (username, passwordHash) => {
  const user = { id: crypto.randomUUID(), username, passwordHash, createdAt: new Date().toISOString() };
  db.users.push(user);
  db.libraries[user.id] = { shelf: [], reviews: {} };
  save();
  return user;
};

const getLibrary = (userId) => db.libraries[userId] ?? { shelf: [], reviews: {} };

const saveLibrary = (userId, library) => {
  db.libraries[userId] = library;
  save();
};

module.exports = { getSecret, findUserByName, findUserById, createUser, getLibrary, saveLibrary };
