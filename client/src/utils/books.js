// Everything the app saves lives in the browser's localStorage, so no account or database is needed.
const SHELF_KEY = 'bookmate:shelf';
const REVIEWS_KEY = 'bookmate:reviews';

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

// ---- Open Library ----

export const coverUrl = (coverId, size = 'L') =>
  coverId ? `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg` : null;

export const fetchBooks = async (genre) => {
  const response = await fetch(`/api/books?genre=${encodeURIComponent(genre)}`);
  if (!response.ok) throw new Error('Could not load books');
  return response.json();
};

// ---- Bookshelf ----

// Books saved by the older version of the app used a different key and shape; convert them once.
const migrateOldShelf = () => {
  const old = read('matchedBooks', null);
  if (!old) return [];
  const seen = new Set();
  const shelf = old
    .map((b) => ({ id: b.id.replace('/works/', ''), title: b.title, author: b.author, coverId: b.cover_id || null }))
    .filter((b) => !seen.has(b.id) && seen.add(b.id));
  write(SHELF_KEY, shelf);
  localStorage.removeItem('matchedBooks');
  return shelf;
};

export const getShelf = () => read(SHELF_KEY, null) ?? migrateOldShelf();

export const findOnShelf = (id) => getShelf().find((book) => book.id === id);

export const addToShelf = (book) => {
  const shelf = getShelf();
  if (!shelf.some((saved) => saved.id === book.id)) write(SHELF_KEY, [...shelf, book]);
};

export const removeFromShelf = (id) => {
  const shelf = getShelf().filter((book) => book.id !== id);
  write(SHELF_KEY, shelf);
  return shelf;
};

// ---- Ratings & comments (saved per book) ----

export const getReviews = (bookId) => read(REVIEWS_KEY, {})[bookId] ?? [];

export const addReview = (bookId, review) => {
  const all = read(REVIEWS_KEY, {});
  all[bookId] = [...(all[bookId] ?? []), review];
  write(REVIEWS_KEY, all);
  return all[bookId];
};
