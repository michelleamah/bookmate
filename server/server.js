const express = require('express');
const cors = require('cors');

const PORT = process.env.PORT || 3000;
const OPEN_LIBRARY = 'https://openlibrary.org';
const BOOKS_PER_ROUND = 5;
const POOL_SIZE = 50; // how many books to pull from Open Library before picking at random

const app = express();
app.use(cors());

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

// Keep only the fields the client uses. "/works/OL123W" -> "OL123W"
const toBook = (work) => ({
  id: work.key.replace('/works/', ''),
  title: work.title,
  author: work.authors?.[0]?.name || 'Unknown author',
  coverId: work.cover_id || null,
});

// GET /api/books?genre=fantasy -> 5 random books from that genre
app.get('/api/books', async (req, res) => {
  const { genre } = req.query;
  if (!genre) {
    return res.status(400).json({ error: 'Please provide a genre, e.g. /api/books?genre=fantasy' });
  }

  try {
    const url = `${OPEN_LIBRARY}/subjects/${encodeURIComponent(toSubjectSlug(genre))}.json?limit=${POOL_SIZE}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Open Library responded with ${response.status}`);

    const { works = [] } = await response.json();
    const withCovers = works.filter((work) => work.cover_id); // books without covers look broken on cards
    res.json(pickRandom(withCovers, BOOKS_PER_ROUND).map(toBook));
  } catch (error) {
    console.error('Error fetching books:', error.message);
    res.status(502).json({ error: 'Could not load books right now. Please try again.' });
  }
});

app.listen(PORT, () => {
  console.log(`BookMate server running on http://localhost:${PORT}`);
});
