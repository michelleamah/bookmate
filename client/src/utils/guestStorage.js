// When nobody is logged in, the shelf and reviews are kept in this browser's localStorage.
const SHELF_KEY = 'bookmate:shelf';
const REVIEWS_KEY = 'bookmate:reviews';
const TASTE_KEY = 'bookmate:taste';
const FINISHED_KEY = 'bookmate:finished';

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

// Books saved by the original 2024 version used a different key and shape; convert them once.
const migrateOldShelf = () => {
  const old = read('matchedBooks', null);
  if (!old) return [];
  localStorage.removeItem('matchedBooks');
  const seen = new Set();
  return old
    .map((b) => ({ id: b.id.replace('/works/', ''), title: b.title, author: b.author, coverId: b.cover_id || null }))
    .filter((b) => !seen.has(b.id) && seen.add(b.id));
};

export const loadGuestLibrary = () => ({
  shelf: read(SHELF_KEY, null) ?? migrateOldShelf(),
  reviews: read(REVIEWS_KEY, {}),
  taste: read(TASTE_KEY, null),
  finished: read(FINISHED_KEY, []),
});

export const saveGuestLibrary = ({ shelf, reviews, taste, finished }) => {
  localStorage.setItem(FINISHED_KEY, JSON.stringify(finished));
  localStorage.setItem(SHELF_KEY, JSON.stringify(shelf));
  localStorage.setItem(REVIEWS_KEY, JSON.stringify(reviews));
  localStorage.setItem(TASTE_KEY, JSON.stringify(taste));
};

export const clearGuestLibrary = () => {
  localStorage.removeItem(SHELF_KEY);
  localStorage.removeItem(REVIEWS_KEY);
  localStorage.removeItem(TASTE_KEY);
  localStorage.removeItem(FINISHED_KEY);
};
