import { Link } from 'react-router-dom';
import { BookCheck, Globe, PenLine } from 'lucide-react';
import BookCover from '../BookCover/BookCover.jsx';
import Stars from '../Stars/Stars.jsx';
import { useLibrary } from '../../context/LibraryContext.jsx';
import './FinishedList.scss';

const formatDate = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

// Every book you've read, newest first, with all your ratings and comments.
const FinishedList = () => {
  const { finished, reviews } = useLibrary();
  const books = [...finished].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));

  const ratings = books.flatMap((book) => (reviews[book.id] ?? []).map((r) => r.rating).filter(Boolean));
  const thisYear = books.filter((book) => new Date(book.finishedAt).getFullYear() === new Date().getFullYear()).length;
  const average = ratings.length ? (ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(1) : null;

  if (books.length === 0) {
    return (
      <div className="finished__empty">
        <BookCheck size={32} strokeWidth={1.5} />
        <p>Books you mark <strong>Finished it</strong> land here, with your ratings and notes.</p>
        <Link to="/bookshelf" className="finished__cta">Back to your TBR pile</Link>
      </div>
    );
  }

  return (
    <>
      <p className="finished__summary">
        {books.length} book{books.length === 1 ? '' : 's'} read
        {thisYear !== books.length && <> · {thisYear} this year</>}
        {average && <> · average rating <strong>{average}</strong> ★</>}
      </p>

      <ol className="finished__list">
        {books.map((book) => {
          const bookReviews = reviews[book.id] ?? [];
          const latestRating = [...bookReviews].reverse().find((r) => r.rating)?.rating ?? 0;
          return (
            <li key={book.id} className="finished__item">
              <Link to={`/book/${book.id}`} className="finished__cover-link" aria-label={book.title}>
                <BookCover book={book} className="finished__cover" size="M" />
              </Link>
              <div className="finished__body">
                <div className="finished__head">
                  <div>
                    <Link to={`/book/${book.id}`} className="finished__title">{book.title}</Link>
                    <p className="finished__meta">{book.author} · finished {formatDate(book.finishedAt)}</p>
                  </div>
                  {latestRating > 0 && <Stars value={latestRating} />}
                </div>

                {bookReviews.length > 0 ? (
                  <ul className="finished__reviews">
                    {bookReviews.map((review, i) => (
                      <li key={i} className="finished__review">
                        <p>{review.text}</p>
                        {review.date && (
                          <span>
                            {formatDate(review.date)}
                            {review.sharedId && <> · <Globe size={12} /> shared</>}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Link to={`/book/${book.id}`} className="finished__prompt">
                    <PenLine size={15} /> How was it? Rate it and leave a note
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
};

export default FinishedList;
