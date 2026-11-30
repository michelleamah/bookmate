const express = require('express');
const cookieParser = require('cookie-parser');
const { booksRouter } = require('./books');
const { authRouter } = require('./auth');
const { libraryRouter } = require('./library');

const PORT = process.env.PORT || 3000;

const app = express();
app.use(express.json({ limit: '200kb' }));
app.use(cookieParser());

app.use('/api/books', booksRouter); // GET /api/books?genre=fantasy
app.use('/api/auth', authRouter); // POST /signup, /login, /logout · GET /me
app.use('/api/library', libraryRouter); // GET / PUT the logged-in user's shelf + reviews

app.listen(PORT, () => {
  console.log(`BookMate server running on http://localhost:${PORT}`);
});
