import { useState } from 'react';
import { Link } from 'react-router-dom';
import BookCover from '../../components/BookCover/BookCover.jsx';
import { getShelf, removeFromShelf } from '../../utils/books.js';
import './Bookshelf.scss';

const Bookshelf = () => {
  const [books, setBooks] = useState(getShelf);

  return (
    <div className="bookshelf">
      <h1 className="bookshelf__title">Bookshelf</h1>

      {books.length === 0 && (
        <p className="bookshelf__empty">
          Your shelf is empty. <Link to="/genres">Start matching</Link> to add some books!
        </p>
      )}

      <div className="bookshelf__books">
        {books.map((book) => (
          <div key={book.id} className="bookshelf__book">
            <Link className="bookshelf__book-info" to={`/book/${book.id}`}>
              <BookCover book={book} className="bookshelf__book-cover" />
              <span className="bookshelf__book-title">{book.title}</span>
            </Link>
            <button className="bookshelf__delete-button" onClick={() => setBooks(removeFromShelf(book.id))}>
              I&apos;ve read this!
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Bookshelf;
