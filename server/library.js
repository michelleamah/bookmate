// A logged-in user's saved books and reviews.
const express = require('express');
const db = require('./db');
const { requireUser } = require('./auth');

const router = express.Router();
router.use(requireUser);

const MAX_BOOKS = 500;

const isValidLibrary = (library) =>
  library &&
  Array.isArray(library.shelf) &&
  library.shelf.length <= MAX_BOOKS &&
  library.shelf.every((book) => typeof book?.id === 'string' && typeof book?.title === 'string') &&
  typeof library.reviews === 'object' &&
  !Array.isArray(library.reviews) &&
  (library.taste === undefined || (typeof library.taste === 'object' && !Array.isArray(library.taste))) &&
  (library.finished === undefined || (Array.isArray(library.finished) && library.finished.length <= MAX_BOOKS * 4));

// GET /api/library -> { shelf, reviews, taste }
router.get('/', async (req, res) => {
  res.json(await db.getLibrary(req.user.id));
});

// PUT /api/library { shelf, reviews, taste, finished } -> saves the whole library
router.put('/', async (req, res) => {
  if (!isValidLibrary(req.body)) {
    return res.status(400).json({ error: 'Invalid library data.' });
  }
  const { shelf, reviews, taste, finished } = req.body;
  await db.saveLibrary(req.user.id, { shelf, reviews, taste, finished });
  res.json({ ok: true });
});

module.exports = { libraryRouter: router };
