import { useState } from 'react';
import { coverUrl } from '../../utils/books.js';
import './BookCover.scss';

// Shows a book's cover, or a simple title card if the cover is missing or fails to load.
const BookCover = ({ book, className = '' }) => {
  const [failed, setFailed] = useState(false);
  const src = coverUrl(book.coverId);

  if (!src || failed) {
    return <div className={`book-cover book-cover--placeholder ${className}`}>{book.title}</div>;
  }
  return (
    <img className={`book-cover ${className}`} src={src} alt={book.title} onError={() => setFailed(true)} />
  );
};

export default BookCover;
