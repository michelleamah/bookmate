import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import BookCover from '../../components/BookCover/BookCover.jsx';
import { fetchBooks, addToShelf } from '../../utils/books.js';
import './BookSwiper.scss';

const BookSwiper = () => {
  const navigate = useNavigate();
  const { genre } = useLocation().state || {};
  const [books, setBooks] = useState([]);
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [showMatch, setShowMatch] = useState(false);

  useEffect(() => {
    if (!genre) {
      navigate('/genres');
      return;
    }
    fetchBooks(genre)
      .then((data) => {
        setBooks(data);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, [genre, navigate]);

  const book = books[index];
  const nextBook = () => setIndex((i) => i + 1);

  const handleLike = () => {
    addToShelf(book);
    setShowMatch(true);
  };

  const handleCloseMatch = () => {
    setShowMatch(false);
    nextBook();
  };

  if (status !== 'ready' || !book) {
    const message = {
      loading: 'Finding books for you…',
      error: "Couldn't load books. Is the server running?",
    }[status] ?? 'No more books to display for today. Come back tomorrow!';

    return (
      <div className="bookswiper">
        <p>{message}</p>
        {status !== 'loading' && (
          <button className="bookswiper__button" onClick={() => navigate('/bookshelf')}>
            Go to Bookshelf 📚
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="browse">
      <h1 className="browse__discover">Discover</h1>
      <div className="browse__container">
        <BookCover book={book} className="browse__image" />
        <h2 className="browse__title">{book.title}</h2>
        <p className="browse__author">{book.author}</p>
        <button className="browse__button" onClick={nextBook} aria-label="Skip">❌</button>
        <button className="browse__button" onClick={handleLike} aria-label="Want to read">✔️</button>
      </div>

      {showMatch && (
        <div className="modal" onClick={handleCloseMatch}>
          <div className="modal__content">
            <button className="modal__close" onClick={handleCloseMatch} aria-label="Close">&times;</button>
            <h2>It&apos;s a match! ❤️</h2>
            <p>You&apos;ve matched with {book.title}!</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookSwiper;
