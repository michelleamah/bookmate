import { Link } from 'react-router-dom';
import { Check, CloudOff, HeartOff } from 'lucide-react';
import BookCover from '../../components/BookCover/BookCover.jsx';
import TastePanel from '../../components/TastePanel/TastePanel.jsx';
import { useLibrary } from '../../context/LibraryContext.jsx';
import './Bookshelf.scss';

const Bookshelf = () => {
  const { shelf, finishBook, unmatchBook, user, ready } = useLibrary();

  const confirmUnmatch = (book) => {
    if (window.confirm(`Unmatch from ${book.title}? It leaves your pile and won't be suggested again.`)) {
      unmatchBook(book.id);
    }
  };
  const count = shelf.length;

  return (
    <div className="page bookshelf">
      <h1 className="page-title">Your TBR pile</h1>
      <p className="page-subtitle">
        {count === 0 ? 'To be read: nothing yet.' : `${count} book${count === 1 ? '' : 's'} waiting to be read.`}
      </p>

      {ready && !user && count > 0 && (
        <div className="bookshelf__notice">
          <CloudOff size={18} />
          <span>Only saved on this device.</span>
          <Link to="/login" state={{ from: '/bookshelf' }}>Log in to keep your pile</Link>
        </div>
      )}

      <TastePanel />

      {count === 0 ? (
        <div className="bookshelf__empty">
          <div className="bookshelf__empty-shelf" aria-hidden="true" />
          <p>No matches yet. Go meet some books.</p>
          <Link to="/genres" className="bookshelf__cta">Start matching</Link>
        </div>
      ) : (
        <div className="bookshelf__shelves">
          {shelf.map((book) => (
            <div key={book.id} className="bookshelf__book">
              <Link className="bookshelf__link" to={`/book/${book.id}`}>
                {/* the shelf ledge is drawn under each cover; covers in a row line up into one shelf */}
                <div className="bookshelf__spot">
                  <BookCover book={book} className="bookshelf__cover" size="M" />
                </div>
                <span className="bookshelf__title">{book.title}</span>
                <span className="bookshelf__author">{book.author}</span>
              </Link>
              <div className="bookshelf__actions">
                <button className="bookshelf__action" onClick={() => finishBook(book.id)} title="Read it: take it off your pile">
                  <Check size={14} /> Finished it
                </button>
                <button
                  className="bookshelf__action bookshelf__action--quiet"
                  onClick={() => confirmUnmatch(book)}
                  title="Not for you after all: remove it and don't suggest it again"
                >
                  <HeartOff size={14} /> Unmatch
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Bookshelf;
