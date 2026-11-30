import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Heart, X } from 'lucide-react';
import BookCover from '../../components/BookCover/BookCover.jsx';
import { useLibrary } from '../../context/LibraryContext.jsx';
import { fetchBooks } from '../../utils/api.js';
import './BookSwiper.scss';

const TODAY = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

const BookSwiper = () => {
  const navigate = useNavigate();
  const { addToShelf, user } = useLibrary();
  const { genre, label } = useLocation().state || {};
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
      loading: 'Lining up your dates…',
      error: "Couldn't load books. Is the server running?",
    }[status] ?? "That's everyone for this round.";

    return (
      <div className="browse">
        <div className="browse__status">
          {status === 'loading' && <div className="browse__spinner" />}
          <p>{message}</p>
          {status !== 'loading' && (
            <div className="browse__status-actions">
              <Link to="/genres" className="browse__secondary">Try another genre</Link>
              <Link to="/bookshelf" className="browse__primary">See your TBR pile</Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="browse">
      <p className="browse__progress">
        {label && <span>{label} · </span>}{index + 1} of {books.length}
      </p>

      <div className="browse__dots" aria-hidden="true">
        {books.map((b, i) => (
          <span key={b.id} className={`browse__dot ${i <= index ? 'browse__dot--done' : ''}`} />
        ))}
      </div>

      <article className="browse__card" key={book.id}>
        <BookCover book={book} className="browse__cover" />
        <div className="browse__info">
          <h1 className="browse__title">{book.title}</h1>
          <p className="browse__author">{book.author}</p>
          <p className="browse__description">{book.description || 'No description available for this book yet.'}</p>
        </div>
      </article>

      <div className="browse__actions">
        <button className="browse__action browse__action--skip" onClick={nextBook} aria-label="Skip" title="Skip">
          <X size={28} strokeWidth={2.5} />
        </button>
        <button className="browse__action browse__action--like" onClick={handleLike} aria-label="Want to read" title="Want to read">
          <Heart size={28} strokeWidth={2.5} fill="currentColor" />
        </button>
      </div>

      {showMatch && (
        <div className="modal" onClick={handleCloseMatch}>
          <div className="modal__content" onClick={(e) => e.stopPropagation()}>
            {/* The match looks like an old library checkout card, stamped "MATCHED" */}
            <div className="library-card" role="dialog" aria-label={`It's a match: ${book.title}`}>
              <p className="library-card__header">BookMate Library · Checkout card</p>
              <dl className="library-card__rows">
                <div><dt>Title</dt><dd>{book.title}</dd></div>
                <div><dt>Author</dt><dd>{book.author}</dd></div>
                <div><dt>Borrower</dt><dd className="library-card__hand">{user?.username ?? 'You'}</dd></div>
                <div><dt>Date</dt><dd className="library-card__hand">{TODAY}</dd></div>
              </dl>
              <span className="library-card__stamp">Matched</span>
            </div>
            <p className="modal__text">
              Added to your TBR pile{user ? '.' : ' on this device. Log in to keep it.'}
            </p>
            <div className="modal__actions">
              <button className="browse__primary" onClick={handleCloseMatch} autoFocus>Keep swiping</button>
              <Link to="/bookshelf" className="browse__secondary">See your pile</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookSwiper;
