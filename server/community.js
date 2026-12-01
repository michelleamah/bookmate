// Community reviews: reviews readers chose to share, a live feed of them, and per-book pages.
// Reading is open to everyone; writing, deleting and reporting need a login.
const express = require('express');
const db = require('./db');
const { requireUser, userFromCookie } = require('./auth');
const { rateLimit } = require('./rateLimit');

const router = express.Router();

const FEED_PAGE = 20;
const BOOK_PAGE = 50;
const MAX_TEXT = 2000;
const BOOK_ID = /^OL\d+W$/;

// What the browser sees: never the author's user id, just whether it's yours
const forViewer = (viewer) => ({ userId, ...review }) => ({ ...review, mine: Boolean(viewer && viewer.id === userId) });

const cleanBook = (book) => {
  if (!book || typeof book !== 'object' || !BOOK_ID.test(book.id ?? '')) return null;
  if (typeof book.title !== 'string' || !book.title.trim() || book.title.length > 300) return null;
  const author = typeof book.author === 'string' ? book.author.slice(0, 200) : 'Unknown author';
  const coverId = Number.isInteger(book.coverId) ? book.coverId : null;
  return { id: book.id, title: book.title.trim(), author, coverId };
};

// GET /api/community/feed?before=<date> -> { reviews } newest first
router.get('/feed', async (req, res) => {
  const before = typeof req.query.before === 'string' && !Number.isNaN(Date.parse(req.query.before)) ? req.query.before : null;
  const [viewer, reviews] = await Promise.all([userFromCookie(req), db.listRecentReviews({ limit: FEED_PAGE, before })]);
  res.json({ reviews: reviews.map(forViewer(viewer)), more: reviews.length === FEED_PAGE });
});

// GET /api/community/ratings?ids=OL1W&ids=OL2W -> { ratings: { OL1W: { average, count } } }
router.get('/ratings', async (req, res) => {
  const ids = [req.query.ids].flat().filter((id) => typeof id === 'string' && BOOK_ID.test(id)).slice(0, 30);
  res.json({ ratings: ids.length ? await db.bookRatings(ids) : {} });
});

// GET /api/community/books/:id -> { book, reviews, rating }
router.get('/books/:id', async (req, res) => {
  if (!BOOK_ID.test(req.params.id)) return res.status(400).json({ error: 'Unknown book.' });
  const [viewer, reviews, ratings] = await Promise.all([
    userFromCookie(req),
    db.listBookReviews(req.params.id, BOOK_PAGE),
    db.bookRatings([req.params.id]),
  ]);
  res.json({
    book: reviews[0]?.book ?? null,
    reviews: reviews.map(forViewer(viewer)),
    rating: ratings[req.params.id] ?? null,
  });
});

const perUser = (max, windowMinutes) =>
  rateLimit({ windowMs: windowMinutes * 60 * 1000, max, key: (req) => req.user.id, message: 'Slow down a little. Try again in a few minutes.' });

// POST /api/community/reviews { book, rating, text } -> { review }
router.post('/reviews', requireUser, perUser(10, 10), async (req, res) => {
  const book = cleanBook(req.body?.book);
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const rating = req.body?.rating ?? 0;
  if (!book) return res.status(400).json({ error: 'Unknown book.' });
  if (!text || text.length > MAX_TEXT) return res.status(400).json({ error: `Reviews are 1–${MAX_TEXT} characters.` });
  if (!Number.isInteger(rating) || rating < 0 || rating > 5) return res.status(400).json({ error: 'Ratings are 0–5 stars.' });

  const review = await db.addReview(req.user.id, { book, rating, text });
  res.status(201).json({ review: forViewer(req.user)(review) });
});

// DELETE /api/community/reviews/:id -> only your own
router.delete('/reviews/:id', requireUser, async (req, res) => {
  const deleted = await db.deleteReview(req.params.id, req.user.id);
  if (!deleted) return res.status(404).json({ error: 'Review not found.' });
  res.json({ ok: true });
});

// POST /api/community/reviews/:id/report -> { hidden }
router.post('/reviews/:id/report', requireUser, perUser(20, 60), async (req, res) => {
  const result = await db.reportReview(req.params.id, req.user.id);
  if (result === 'not-found') return res.status(404).json({ error: 'Review not found.' });
  if (result === 'own') return res.status(400).json({ error: "You can't report your own review." });
  res.json({ hidden: result === 'hidden' });
});

module.exports = { communityRouter: router };
