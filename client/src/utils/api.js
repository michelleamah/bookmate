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
export const fetchBooks = (genre, language, count) =>
  request(`/books?${new URLSearchParams({ genre, language, count })}`);
export const fetchDescription = (id) =>
  request(`/books/${encodeURIComponent(id)}/description`)
    .then((data) => data.description)
    .catch(() => null);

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

// Covers come straight from Open Library's image server
export const coverUrl = (coverId, size = 'L') =>
  coverId ? `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg` : null;
