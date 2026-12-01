import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Heart, RotateCcw, Sparkles, Star, X } from 'lucide-react';
import BookCover from '../../components/BookCover/BookCover.jsx';
import { useLibrary } from '../../context/LibraryContext.jsx';
import { fetchBooks, coverUrl, getRatings } from '../../utils/api.js';
import { getLanguage } from '../../utils/preferences.js';
import { isLearning, reasonText, tasteHints } from '../../utils/taste.js';
import { bookKey } from '../../utils/bookKey.js';
import './BookSwiper.scss';

const ROUND_SIZE = 10;
const FETCH_SIZE = 15; // ask for a few extra: any already seen, saved, finished or passed on are dropped
const PREFETCH_AT = ROUND_SIZE - 4; // start loading the next round when this many books are left

const TODAY = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

const BookSwiper = () => {
  const navigate = useNavigate();
  const { addToShelf, knownBooks, recordSwipe, undoSwipe, taste, shelf, user } = useLibrary();
  const { genre, label, language = getLanguage() } = useLocation().state || {};
  const [books, setBooks] = useState([]);
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error' | 'empty'
  const [showMatch, setShowMatch] = useState(false);
  const [likedThisRound, setLikedThisRound] = useState(0);
  const [ratings, setRatings] = useState({}); // what BookMate readers rated this round's books
  const [lastSwipe, setLastSwipe] = useState(null); // so a slip of the thumb can be undone

  const seen = useRef({ ids: new Set(), keys: new Set() }); // books shown this visit
  const nextRound = useRef(null); // the next round, loading in the background
  // The latest shelf and taste, read when a round starts, without re-running effects on every swipe
  const latest = useRef({ knownBooks, taste });
  latest.current = { knownBooks, taste };

  // Ask for books ranked by your taste so far. Nothing is filtered here: a round loading in the
  // background would miss books you see or like while it loads. Filtering happens in startRound.
  const loadRound = useCallback(
    () => fetchBooks(genre, language, FETCH_SIZE, tasteHints(latest.current.taste)),
    [genre, language],
  );

  // Keep only books you haven't seen this visit, saved, finished or passed on (by id and by title + author)
  const freshOnly = (data) => {
    const known = latest.current.knownBooks();
    const isNew = (b) =>
      !seen.current.ids.has(b.id) && !seen.current.keys.has(bookKey(b)) && !known.ids.has(b.id) && !known.keys.has(bookKey(b));
    const unique = new Set();
    return data.filter((b) => isNew(b) && !unique.has(bookKey(b)) && unique.add(bookKey(b))).slice(0, ROUND_SIZE);
  };

  // Start a round from a batch of books; if every one was a repeat, ask once more before giving up
  const startRound = async (pending, isCancelled = () => false) => {
    let roundBooks = freshOnly(await pending);
    if (!roundBooks.length && !isCancelled()) roundBooks = freshOnly(await loadRound());
    if (isCancelled()) return;
    if (!roundBooks.length) {
      setStatus('empty');
      return;
    }
    setBooks(roundBooks);
    setIndex(0);
    setLikedThisRound(0);
    setLastSwipe(null);
    setRatings({});
    setStatus('ready');
    getRatings(roundBooks.map((b) => b.id)).then((found) => !isCancelled() && setRatings(found));
  };

  // First round
  useEffect(() => {
    if (!genre) {
      navigate('/genres');
      return;
    }
    // If this effect is cleaned up (you leave the page, or React re-runs it in development),
    // ignore the late answer so it can't replace books you're already swiping through.
    let ignore = false;
    startRound(loadRound(), () => ignore).catch(() => !ignore && setStatus('error'));
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- startRound reads the latest state through refs
  }, [genre, navigate, loadRound]);

  const book = books[index];

  // Remember what's been shown; preload the next cover; start fetching the next round early
  useEffect(() => {
    if (book) {
      seen.current.ids.add(book.id);
      seen.current.keys.add(bookKey(book));
    }
    const next = books[index + 1];
    if (next?.coverId) new Image().src = coverUrl(next.coverId);
    if (books.length && index >= PREFETCH_AT && !nextRound.current) {
      nextRound.current = loadRound();
      nextRound.current.catch(() => (nextRound.current = null));
    }
  }, [book, books, index, loadRound]);

  const nextBook = () => setIndex((i) => i + 1);

  const remember = (liked) => setLastSwipe({ book, liked, tasteBefore: taste, index });

  const handleSkip = () => {
    remember(false);
    recordSwipe(book, false);
    nextBook();
  };

  const handleLike = () => {
    remember(true);
    recordSwipe(book, true);
    addToShelf(book);
    setLikedThisRound((n) => n + 1);
    setShowMatch(true);
  };

  const handleCloseMatch = () => {
    setShowMatch(false);
    nextBook();
  };

  // Only the swipe just made can be undone
  const canUndo = lastSwipe && lastSwipe.index === index - 1;
  const handleUndo = () => {
    undoSwipe(lastSwipe);
    if (lastSwipe.liked) setLikedThisRound((n) => n - 1);
    setIndex(lastSwipe.index);
    setLastSwipe(null);
  };

  const handleMoreBooks = async () => {
    setStatus('loading');
    const pending = nextRound.current ?? loadRound();
    nextRound.current = null;
    try {
      await startRound(pending);
    } catch {
      setStatus('error');
    }
  };

  if (status === 'empty') {
    return (
      <div className="browse">
        <div className="browse__status">
          <p>
            You&apos;ve met every {label ? `${label.toLowerCase()} ` : ''}book we could find for now.
            <span className="browse__round-summary">Try another genre or language.</span>
          </p>
          <div className="browse__status-actions">
            <Link to="/genres" className="browse__primary">Try another genre</Link>
            <Link to="/bookshelf" className="browse__secondary">See your TBR pile</Link>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'loading' || status === 'error') {
    return (
      <div className="browse">
        <div className="browse__status">
          {status === 'loading' && <div className="browse__spinner" />}
          <p>{status === 'loading' ? 'Lining up your dates…' : "Couldn't load books. Is the server running?"}</p>
          {status === 'error' && (
            <div className="browse__status-actions">
              <button className="browse__secondary" onClick={handleMoreBooks}>Try again</button>
              <Link to="/genres" className="browse__secondary">Try another genre</Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  // End of a round
  if (!book) {
    return (
      <div className="browse">
        <div className="browse__status">
          <p>
            That&apos;s everyone for this round.
            <span className="browse__round-summary">
              {likedThisRound === 0
                ? 'No sparks this time.'
                : `You matched with ${likedThisRound} book${likedThisRound === 1 ? '' : 's'}.`}
            </span>
          </p>
          <div className="browse__status-actions">
            <button className="browse__primary" onClick={handleMoreBooks}>Meet {ROUND_SIZE} more</button>
            <Link to="/bookshelf" className="browse__secondary">See your TBR pile</Link>
          </div>
          {canUndo && (
            <button className="browse__undo-link" onClick={handleUndo}>
              <RotateCcw size={14} /> Undo last swipe
            </button>
          )}
          {!user && likedThisRound > 0 && (
            <Link to="/login" state={{ from: '/bookshelf' }} className="browse__login-nudge">
              Log in so your matches don&apos;t get lost
            </Link>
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

      {isLearning(taste) && <p className="browse__learning">BookMate learns your taste with every swipe</p>}

      <article className="browse__card" key={book.id}>
        <BookCover book={book} className="browse__cover" />
        <div className="browse__info">
          {book.reason && (
            <p className="browse__reason">
              <Sparkles size={14} /> {reasonText(book.reason, shelf)}
            </p>
          )}
          <h1 className="browse__title">{book.title}</h1>
          <p className="browse__author">{book.author}</p>
          {ratings[book.id] && (
            <p className="browse__rating">
              <Star size={14} fill="currentColor" /> {ratings[book.id].average.toFixed(1)}
              <span> · rated by {ratings[book.id].count} BookMate reader{ratings[book.id].count === 1 ? '' : 's'}</span>
            </p>
          )}
          <p className="browse__description">{book.description || 'No description available for this book yet.'}</p>
        </div>
      </article>

      <div className="browse__actions">
        <button
          className="browse__action browse__action--undo"
          onClick={handleUndo}
          disabled={!canUndo}
          aria-label="Undo last swipe"
          title="Undo last swipe"
        >
          <RotateCcw size={20} strokeWidth={2.25} />
        </button>
        <button className="browse__action browse__action--skip" onClick={handleSkip} aria-label="Skip" title="Skip">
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
