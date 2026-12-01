// Open Library can list the same book under more than one id, so books are also matched
// by title + author ("The Hobbit" by J.R.R. Tolkien is one book, whatever its id).
export const bookKey = (book) =>
  `${(book.title ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}|${(book.author ?? '').toLowerCase()}`;
