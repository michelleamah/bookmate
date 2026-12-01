// All calls to the BookMate server. Vite forwards /api to it (see vite.config.js).

const request = async (path, { method = 'GET', body } = {}) => {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
};

// Books
// `hints` = the reader's strongest likes/dislikes (see utils/taste.js), sent as repeated params
export const fetchBooks = (genre, language, count, hints = {}) => {
  const params = new URLSearchParams({ genre, language, count });
  Object.entries(hints).forEach(([key, values]) => values.forEach((value) => params.append(key, value)));
  return request(`/books?${params}`);
};
// { description: the short blurb, full: every paragraph } (either can be null)
export const fetchDescriptions = (id) =>
  request(`/books/${encodeURIComponent(id)}/description`).catch(() => ({ description: null, full: null }));

// Accounts
export const getCurrentUser = () => request('/auth/me').then((data) => data.user).catch(() => null);
export const logIn = (username, password) =>
  request('/auth/login', { method: 'POST', body: { username, password } }).then((data) => data.user);
export const signUp = (username, password) =>
  request('/auth/signup', { method: 'POST', body: { username, password } }).then((data) => data.user);
export const logOut = () => request('/auth/logout', { method: 'POST' });

// A logged-in user's shelf + reviews
export const getLibrary = () => request('/library');
export const saveLibrary = (library) => request('/library', { method: 'PUT', body: library });

// Community reviews (shared by readers who chose to)
export const getFeed = (before) => request(`/community/feed${before ? `?before=${encodeURIComponent(before)}` : ''}`);
export const getBookReviews = (id) => request(`/community/books/${encodeURIComponent(id)}`);
// { [bookId]: { average, count } }; a failed lookup just means no ratings are shown
export const getRatings = (ids) => {
  if (!ids.length) return Promise.resolve({});
  const params = new URLSearchParams();
  ids.forEach((id) => params.append('ids', id));
  return request(`/community/ratings?${params}`).then((data) => data.ratings).catch(() => ({}));
};
export const shareReview = (book, rating, text) =>
  request('/community/reviews', {
    method: 'POST',
    body: { book: { id: book.id, title: book.title, author: book.author, coverId: book.coverId ?? null }, rating, text },
  }).then((data) => data.review);
export const unshareReview = (id) => request(`/community/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const reportReview = (id) => request(`/community/reviews/${encodeURIComponent(id)}/report`, { method: 'POST' });

// Covers come straight from Open Library's image server
export const coverUrl = (coverId, size = 'L') =>
  coverId ? `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg` : null;
