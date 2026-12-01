const path = require('path');
const fs = require('fs');
const express = require('express');
const cookieParser = require('cookie-parser');
const db = require('./db');
const { booksRouter } = require('./books');
const { authRouter } = require('./auth');
const { libraryRouter } = require('./library');
const { communityRouter } = require('./community');

const PORT = process.env.PORT || 3000;
const CLIENT_BUILD = path.join(__dirname, '..', 'client', 'dist');

const app = express();
app.set('trust proxy', 1); // hosting platforms sit behind a proxy; needed for secure cookies
app.use(express.json({ limit: '200kb' }));
app.use(cookieParser());

app.use('/api/books', booksRouter); // GET /api/books?genre=fantasy
app.use('/api/auth', authRouter); // POST /signup, /login, /logout · GET /me
app.use('/api/library', libraryRouter); // GET / PUT the logged-in user's shelf, reviews and taste
app.use('/api/community', communityRouter); // public reviews: feed, per-book reviews, ratings
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

// In production the server also serves the built React app (one service to deploy).
// Any non-API path gets index.html so React Router can handle it (e.g. /bookshelf on refresh).
if (fs.existsSync(CLIENT_BUILD)) {
  app.use(express.static(CLIENT_BUILD, { maxAge: '1h', index: false }));
  app.get('/{*path}', (req, res) => res.sendFile(path.join(CLIENT_BUILD, 'index.html')));
}

// Anything that throws ends up here instead of crashing the server
app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
});

db.connect()
  .then(() => {
    app.listen(PORT, () => console.log(`BookMate server running on http://localhost:${PORT}`));
  })
  .catch((error) => {
    console.error('Could not connect to the database:', error.message);
    process.exit(1);
  });
