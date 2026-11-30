import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Star } from 'lucide-react';
import BookCover from '../../components/BookCover/BookCover.jsx';
import { useLibrary } from '../../context/LibraryContext.jsx';
import { fetchDescription } from '../../utils/api.js';
import './BookDetails.scss';

const MAX_STARS = 5;

const Stars = ({ value, onChange }) => (
  <div className="stars" role={onChange ? 'radiogroup' : undefined}>
    {Array.from({ length: MAX_STARS }, (_, i) => (
      <button
        key={i}
        type="button"
        className={`stars__star ${i < value ? 'stars__star--on' : ''}`}
        onClick={onChange && (() => onChange(i + 1))}
        disabled={!onChange}
        aria-label={`${i + 1} star${i ? 's' : ''}`}
      >
        <Star size={onChange ? 26 : 16} fill={i < value ? 'currentColor' : 'none'} strokeWidth={1.75} />
      </button>
    ))}
  </div>
);

const BookDetails = () => {
  const { id } = useParams();
  const { findBook, updateBook, reviews: allReviews, addReview, ready } = useLibrary();
  const book = findBook(id);
  const reviews = allReviews[id] ?? [];
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(0);
  const needsDescription = book && book.description === undefined;

  // Books saved before descriptions existed: look the description up once and save it.
  useEffect(() => {
    if (needsDescription) fetchDescription(id).then((description) => updateBook(id, { description }));
  }, [needsDescription, id, updateBook]);

  if (!ready) return null;

  if (!book) {
    return (
      <div className="page details__missing">
        <p>This book isn&apos;t on your shelf.</p>
        <Link to="/bookshelf">Back to bookshelf</Link>
      </div>
    );
  }

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!comment.trim()) return;
    addReview(id, { text: comment.trim(), rating, date: new Date().toISOString() });
    setComment('');
    setRating(0);
  };

  return (
    <div className="page details">
      <Link to="/bookshelf" className="details__back"><ArrowLeft size={16} /> Bookshelf</Link>

      <section className="details__hero">
        <BookCover book={book} className="details__cover" />
        <div className="details__info">
          <h1 className="details__title">{book.title}</h1>
          <p className="details__author">{book.author}</p>
          <p className="details__description">
            {book.description === undefined
              ? 'Loading description…'
              : book.description || 'No description available for this book yet.'}
          </p>
        </div>
      </section>

      <section className="details__reviews">
        <h2 className="details__heading">Your notes</h2>
        <form className="details__form" onSubmit={handleSubmit}>
          <Stars value={rating} onChange={setRating} />
          <textarea
            className="details__box"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="What did you think?"
            rows={3}
          />
          <button className="details__button" type="submit" disabled={!comment.trim()}>
            Add comment
          </button>
        </form>

        {reviews.length > 0 && (
          <ul className="details__list">
            {reviews.map((review, i) => (
              <li key={i} className="details__review">
                {review.rating > 0 && <Stars value={review.rating} />}
                <p>{review.text}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default BookDetails;
