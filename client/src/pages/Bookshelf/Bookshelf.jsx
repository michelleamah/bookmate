import { Link } from 'react-router-dom';
import { Check, CloudOff, Compass } from 'lucide-react';
import BookCover from '../../components/BookCover/BookCover.jsx';
import { useLibrary } from '../../context/LibraryContext.jsx';
import './Bookshelf.scss';

const Bookshelf = () => {
  const { shelf, removeFromShelf, user, ready } = useLibrary();

  return (
    <div className="page bookshelf">
      <h1 className="page-title">Your bookshelf</h1>
      <p className="page-subtitle">
        {shelf.length === 0
          ? 'Nothing here yet.'
          : `${shelf.length} book${shelf.length === 1 ? '' : 's'} you want to read`}
      </p>

      {ready && !user && shelf.length > 0 && (
        <div className="bookshelf__notice">
          <CloudOff size={18} />
          <span>Your shelf is only saved on this device.</span>
          <Link to="/login" state={{ from: '/bookshelf' }}>Log in to keep it everywhere</Link>
        </div>
      )}

      {shelf.length === 0 ? (
        <div className="bookshelf__empty">
          <Compass size={32} strokeWidth={1.5} />
          <p>Books you match with will show up here.</p>
          <Link to="/genres" className="bookshelf__cta">Start matching</Link>
        </div>
      ) : (
        <div className="bookshelf__grid">
          {shelf.map((book) => (
            <div key={book.id} className="bookshelf__book">
              <Link className="bookshelf__link" to={`/book/${book.id}`}>
                <BookCover book={book} className="bookshelf__cover" size="M" />
                <span className="bookshelf__title">{book.title}</span>
                <span className="bookshelf__author">{book.author}</span>
              </Link>
              <button className="bookshelf__remove" onClick={() => removeFromShelf(book.id)}>
                <Check size={14} /> I&apos;ve read this
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Bookshelf;
