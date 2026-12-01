// Book data from Open Library: random picks per genre (in the reader's language), with short descriptions.
const express = require('express');
const { cleanTopics, scoreBook } = require('./recommend');

const OPEN_LIBRARY = 'https://openlibrary.org';
const MAX_BOOKS_PER_ROUND = 15; // the app asks for a few extra, then drops any it has already shown
const POOL_SIZE = 50; // books fetched per request before picking at random
const MAX_PER_AUTHOR = 2; // so one favourite author can't take over a round
const DISCOVERY_SHARE = 0.3; // even with a taste profile, keep ~30% of each round random so readers find new things
const MAX_DEPTH = 1000; // dig at most this far into a genre (beyond that, books get obscure)
const MAX_DESCRIPTION_LENGTH = 280;

// Languages readers can choose, mapped to Open Library's language codes. 'any' = no filter.
const LANGUAGES = { en: 'eng', es: 'spa', fr: 'fre', de: 'ger', any: null };

const router = express.Router();

// Remembers how many books each genre + language has, so later requests can start at a random spot.
const poolSizes = new Map();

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

const randomOffset = (poolKey) => {
  const size = poolSizes.get(poolKey);
  if (!size) return 0; // first request for this genre: we don't know its size yet
  const maxStart = Math.max(0, Math.min(size, MAX_DEPTH) - POOL_SIZE);
  return Math.floor(Math.random() * (maxStart + 1));
};

// Open Library descriptions are user-written Markdown, sometimes with "See also" sections and links.
const cleanParagraph = (text) =>
  text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // [link text](url) -> link text
    .replace(/\[\d+\]|\(\[source\][^)]*\)/gi, '') // footnote markers and source links
    .replace(/[*_#>]/g, '') // Markdown formatting
    .replace(/\s+/g, ' ')
    .trim();

const rawText = (raw) => (typeof raw === 'object' ? raw?.value : raw) || '';

// The whole description, as plain paragraphs (stops at any "----" section such as "See also")
const toFullDescription = (raw) => {
  const paragraphs = rawText(raw).split(/\n-{3,}/)[0].split(/\n\s*\n/).map(cleanParagraph).filter(Boolean);
  return paragraphs.length ? paragraphs.join('\n\n') : null;
};

// A short blurb for cards: the first paragraph, cut to end on a full sentence.
const toShortDescription = (raw) => {
  const clean = cleanParagraph(rawText(raw).split(/\n-{3,}|\n\s*\n/)[0]);
  if (clean.length <= MAX_DESCRIPTION_LENGTH) return clean || null;
  const cut = clean.slice(0, MAX_DESCRIPTION_LENGTH);
  const lastSentenceEnd = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return lastSentenceEnd > 80 ? cut.slice(0, lastSentenceEnd + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
};

// Open Library asks apps to identify themselves so they can contact heavy users instead of blocking them
const HEADERS = { 'User-Agent': 'BookMate/1.0 (book recommendation portfolio app)' };

// Open Library occasionally has a hiccup (5xx or a timeout), so try up to twice before giving up.
const getJson = async (url, attempts = 2) => {
  try {
    const response = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(15000) });
    if (response.status >= 500 && attempts > 1) throw new Error(`Open Library responded with ${response.status}`);
    if (!response.ok) throw Object.assign(new Error(`Open Library responded with ${response.status} for ${url}`), { final: true });
    return await response.json();
  } catch (error) {
    if (error.final || attempts <= 1) throw error;
    await new Promise((resolve) => setTimeout(resolve, 500));
    return getJson(url, attempts - 1);
  }
};

// The description lives on each book's own page, not in the genre list.
const fetchWork = async (id) => {
  try {
    return await getJson(`${OPEN_LIBRARY}/works/${encodeURIComponent(id)}.json`);
  } catch {
    return null; // a missing description shouldn't stop the book from showing
  }
};
const fetchDescription = async (id) => toShortDescription((await fetchWork(id))?.description);

// Same book, same author = same book, even if Open Library lists it twice
const bookKey = (book) => `${book.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}|${book.author.toLowerCase()}`;
const uniqueBooks = (books) => {
  const seen = new Set();
  return books.filter((book) => !seen.has(bookKey(book)) && seen.add(bookKey(book)));
};

// Keep only the fields the client uses. "/works/OL123W" -> "OL123W".
// When filtering by language, Open Library also returns the matching edition, so we show
// its title and cover ("Krew elfów" -> "Blood of Elves" for English readers).
const toBook = (doc) => {
  const edition = doc.editions?.docs?.[0];
  return {
    id: doc.key.replace('/works/', ''),
    title: edition?.title || doc.title,
    author: doc.author_name?.[0] || 'Unknown author',
    coverId: edition?.cover_i || doc.cover_i || null,
    topics: cleanTopics(doc.subject),
  };
};

const SEARCH_FIELDS = 'key,title,author_name,cover_i,subject,editions,editions.title,editions.cover_i';

const quote = (text) => `"${String(text).replace(/["\\]/g, '')}"`;

// Searches one genre (+ language), optionally narrowed to books matching the reader's taste.
// Starts at a random spot in the results so rounds differ.
const searchBooks = async ({ slug, languageCode, taste }) => {
  const tasteClause = taste && [
    ...taste.likes.map((topic) => `subject:${quote(topic)}`),
    ...taste.authors.map((author) => `author_name:${quote(author)}`),
  ].join(' OR ');
  const query = [`subject:${quote(slug)}`, tasteClause && `(${tasteClause})`, languageCode && `language:${languageCode}`]
    .filter(Boolean)
    .join(' AND ');

  const params = new URLSearchParams({ q: query, fields: SEARCH_FIELDS, limit: POOL_SIZE, offset: randomOffset(query) });
  const { docs = [], numFound } = await getJson(`${OPEN_LIBRARY}/search.json?${params}`);
  if (numFound) poolSizes.set(query, numFound);
  return docs.map(toBook).filter((book) => book.coverId); // books without covers look broken
};

// ?like=Dragons&like=Magic -> ['Dragons', 'Magic'] (at most 5, strongest first)
const listParam = (value) => [].concat(value ?? []).filter(Boolean).slice(0, 5);

// GET /api/books?genre=fantasy&language=en&count=10&like=Dragons&dislike=Vampires&author=Terry%20Pratchett
// -> up to `count` books. With a taste profile, ~70% are ranked picks for the reader (each with a
//    `reason`, e.g. { type: 'topic', value: 'Dragons' }) and ~30% are random discovery picks.
router.get('/', async (req, res) => {
  const { genre, language = 'en' } = req.query;
  if (!genre) {
    return res.status(400).json({ error: 'Please provide a genre, e.g. /api/books?genre=fantasy' });
  }
  if (!(language in LANGUAGES)) {
    return res.status(400).json({ error: `Language must be one of: ${Object.keys(LANGUAGES).join(', ')}` });
  }
  const count = Math.min(Math.max(parseInt(req.query.count, 10) || 5, 1), MAX_BOOKS_PER_ROUND);
  const taste = { likes: listParam(req.query.like), dislikes: listParam(req.query.dislike), authors: listParam(req.query.author) };
  const hasTaste = taste.likes.length > 0 || taste.authors.length > 0;

  try {
    const base = { slug: toSubjectSlug(genre), languageCode: LANGUAGES[language] };
    const [discoveryPool, tastePool] = await Promise.all([
      searchBooks(base),
      hasTaste ? searchBooks({ ...base, taste }).catch(() => []) : [],
    ]);

    // Picks for you: best matches first, with a little shuffling among the top so rounds vary
    const forYouCount = hasTaste ? count - Math.max(1, Math.round(count * DISCOVERY_SHARE)) : 0;
    const ranked = tastePool
      .map((book) => ({ ...book, ...scoreBook(book, taste) }))
      .filter((book) => book.score > 0)
      .sort((a, b) => b.score - a.score);
    const forYou = [];
    const perAuthor = new Map();
    for (const book of pickRandom(ranked.slice(0, forYouCount * 3), forYouCount * 3)) {
      const n = perAuthor.get(book.author) ?? 0;
      if (forYou.length === forYouCount || n >= MAX_PER_AUTHOR) continue;
      perAuthor.set(book.author, n + 1);
      forYou.push(book);
    }

    // Discovery picks: random, but skip books that clearly hit the reader's dislikes
    const taken = new Set(forYou.map((book) => book.id));
    const discovery = pickRandom(
      discoveryPool.filter((book) => !taken.has(book.id) && scoreBook(book, taste).score > -3),
      count - forYou.length,
    ).map((book) => {
      const { score, reason } = scoreBook(book, taste);
      return { ...book, reason: score > 0 ? reason : null }; // a lucky random pick can still match your taste
    });

    const picks = pickRandom(uniqueBooks([...forYou, ...discovery]), count).map(({ score, ...book }) => book);
    const descriptions = await Promise.all(picks.map((book) => fetchDescription(book.id)));
    res.json(picks.map((book, i) => ({ ...book, description: descriptions[i] })));
  } catch (error) {
    console.error('Error fetching books:', error.message);
    res.status(502).json({ error: 'Could not load books right now. Please try again.' });
  }
});

// GET /api/books/OL27448W/description -> { description, full }
// `description` = the short blurb; `full` = every paragraph (for "View full description")
router.get('/:id/description', async (req, res) => {
  if (!/^OL\d+W$/.test(req.params.id)) return res.status(400).json({ error: 'Not a book id.' });
  const work = await fetchWork(req.params.id);
  res.json({ description: toShortDescription(work?.description), full: toFullDescription(work?.description) });
});

module.exports = { booksRouter: router, toShortDescription, toFullDescription, uniqueBooks };
