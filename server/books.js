// Book data from Open Library: random picks per genre, with short descriptions.
const express = require('express');

const OPEN_LIBRARY = 'https://openlibrary.org';
const BOOKS_PER_ROUND = 5;
const POOL_SIZE = 50; // books fetched per request before picking at random
const MAX_DEPTH = 1000; // dig at most this far into a genre (beyond that, books get obscure)
const MAX_DESCRIPTION_LENGTH = 280;

const router = express.Router();

// Remembers how many books each genre has, so later requests can start at a random spot.
const genreSizes = new Map();

// "Science Fiction" -> "science_fiction"
const toSubjectSlug = (genre) => genre.trim().toLowerCase().replace(/[\s-]+/g, '_');

// Fisher–Yates shuffle, then take the first `count` items
const pickRandom = (items, count) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
};

const randomOffset = (slug) => {
  const size = genreSizes.get(slug);
  if (!size) return 0; // first request for this genre: we don't know its size yet
  const maxStart = Math.max(0, Math.min(size, MAX_DEPTH) - POOL_SIZE);
  return Math.floor(Math.random() * (maxStart + 1));
};

// Open Library descriptions are user-written Markdown, sometimes with "See also" sections and links.
// Turn one into a short plain-text blurb that ends on a full sentence.
const toShortDescription = (raw) => {
  const text = (typeof raw === 'object' ? raw?.value : raw) || '';
  const clean = text
    .split(/\n-{3,}|\n\s*\n/)[0] // first paragraph only, before any "----" section
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // [link text](url) -> link text
    .replace(/\[\d+\]|\(\[source\][^)]*\)/gi, '') // footnote markers and source links
    .replace(/[*_#>]/g, '') // Markdown formatting
    .replace(/\s+/g, ' ')
    .trim();

  if (clean.length <= MAX_DESCRIPTION_LENGTH) return clean || null;
  const cut = clean.slice(0, MAX_DESCRIPTION_LENGTH);
  const lastSentenceEnd = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return lastSentenceEnd > 80 ? cut.slice(0, lastSentenceEnd + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
};

const getJson = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Open Library responded with ${response.status} for ${url}`);
  return response.json();
};

// The description lives on each book's own page, not in the genre list.
const fetchDescription = async (id) => {
  try {
    const work = await getJson(`${OPEN_LIBRARY}/works/${encodeURIComponent(id)}.json`);
    return toShortDescription(work.description);
  } catch {
    return null; // a missing description shouldn't stop the book from showing
  }
};

// Keep only the fields the client uses. "/works/OL123W" -> "OL123W"
const toBook = (work) => ({
  id: work.key.replace('/works/', ''),
  title: work.title,
  author: work.authors?.[0]?.name || 'Unknown author',
  coverId: work.cover_id || null,
});

// GET /api/books?genre=fantasy -> 5 random books (with descriptions) from that genre
router.get('/', async (req, res) => {
  const { genre } = req.query;
  if (!genre) {
    return res.status(400).json({ error: 'Please provide a genre, e.g. /api/books?genre=fantasy' });
  }

  try {
    const slug = toSubjectSlug(genre);
    const url = `${OPEN_LIBRARY}/subjects/${encodeURIComponent(slug)}.json?limit=${POOL_SIZE}&offset=${randomOffset(slug)}`;
    const { works = [], work_count: workCount } = await getJson(url);
    if (workCount) genreSizes.set(slug, workCount);

    const withCovers = works.filter((work) => work.cover_id); // books without covers look broken on cards
    const books = pickRandom(withCovers, BOOKS_PER_ROUND).map(toBook);

    const descriptions = await Promise.all(books.map((book) => fetchDescription(book.id)));
    res.json(books.map((book, i) => ({ ...book, description: descriptions[i] })));
  } catch (error) {
    console.error('Error fetching books:', error.message);
    res.status(502).json({ error: 'Could not load books right now. Please try again.' });
  }
});

// GET /api/books/OL27448W/description -> { description } (for books saved before descriptions existed)
router.get('/:id/description', async (req, res) => {
  res.json({ description: await fetchDescription(req.params.id) });
});

module.exports = { booksRouter: router };
