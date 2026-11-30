import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { coverUrl } from '../../utils/api.js';
import './BookCover.scss';

// Shows a book's cover, or a simple title card if the cover is missing or fails to load.
// size: 'M' for thumbnails (faster), 'L' for big covers
const BookCover = ({ book, className = '', size = 'L' }) => {
  const [failed, setFailed] = useState(false);
  const src = coverUrl(book.coverId, size);

  if (!src || failed) {
    return (
      <div className={`book-cover book-cover--placeholder ${className}`}>
        <BookOpen size={28} strokeWidth={1.5} />
        <span>{book.title}</span>
      </div>
    );
  }
  return (
    <img className={`book-cover ${className}`} src={src} alt={book.title} onError={() => setFailed(true)} />
  );
};

export default BookCover;
