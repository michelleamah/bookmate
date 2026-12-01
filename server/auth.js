// Accounts: sign up, log in, log out, "who am I". Passwords are hashed with bcrypt;
// the login is kept in an httpOnly cookie holding a signed token (JavaScript on the page can't read it).
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');
const { rateLimit } = require('./rateLimit');

const COOKIE_NAME = 'bookmate_session';
const SESSION_DAYS = 30;
const SECRET = db.getSecret();

const router = express.Router();

const publicUser = (user) => ({ id: user.id, username: user.username });

const startSession = (res, user) => {
  const token = jwt.sign({ sub: user.id }, SECRET, { expiresIn: `${SESSION_DAYS}d` });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
};

// Returns the logged-in user from the cookie, or null if it's missing, expired or tampered with.
const userFromCookie = async (req) => {
  try {
    const { sub } = jwt.verify(req.cookies[COOKIE_NAME], SECRET);
    return (await db.findUserById(sub)) ?? null;
  } catch {
    return null;
  }
};

// Used by every route that needs a login.
const requireUser = async (req, res, next) => {
  req.user = await userFromCookie(req);
  if (req.user) return next();
  res.status(401).json({ error: 'Please log in.' });
};

// Slow down password guessing and mass sign-ups from one address
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });
const signupLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 5 });

const validate = ({ username, password }) => {
  if (typeof username !== 'string' || !/^[a-zA-Z0-9_]{3,30}$/.test(username)) {
    return 'Usernames are 3–30 characters: letters, numbers and underscores.';
  }
  if (typeof password !== 'string' || password.length < 8) {
    return 'Passwords need at least 8 characters.';
  }
  return null;
};

router.post('/signup', signupLimit, async (req, res) => {
  const error = validate(req.body);
  if (error) return res.status(400).json({ error });

  const { username, password } = req.body;
  if (await db.findUserByName(username)) {
    return res.status(409).json({ error: 'That username is taken.' });
  }
  const user = await db.createUser(username, await bcrypt.hash(password, 10));
  startSession(res, user);
  res.status(201).json({ user: publicUser(user) });
});

router.post('/login', loginLimit, async (req, res) => {
  const { username, password } = req.body ?? {};
  const user = typeof username === 'string' && (await db.findUserByName(username));
  const ok = user && typeof password === 'string' && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) return res.status(401).json({ error: 'Wrong username or password.' });

  startSession(res, user);
  res.json({ user: publicUser(user) });
});

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.json({ ok: true });
});

// Not logged in is a normal answer here, not an error.
router.get('/me', async (req, res) => {
  const user = await userFromCookie(req);
  res.json({ user: user ? publicUser(user) : null });
});

module.exports = { authRouter: router, requireUser, userFromCookie };
