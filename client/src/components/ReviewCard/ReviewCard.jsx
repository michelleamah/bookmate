import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Flag, Trash2 } from 'lucide-react';
import BookCover from '../BookCover/BookCover.jsx';
import Stars from '../Stars/Stars.jsx';
import { reportReview, unshareReview } from '../../utils/api.js';
import { timeAgo } from '../../utils/timeAgo.js';
import { useLibrary } from '../../context/LibraryContext.jsx';
import './ReviewCard.scss';

// One shared review. In the feed it shows which book it's about (showBook).
// Your own reviews can be taken down; other people's can be reported (logged in only).
const ReviewCard = ({ review, showBook = false, isNew = false, onRemoved }) => {
  const { user, forgetShared } = useLibrary();
  const [reported, setReported] = useState(false);
  const [error, setError] = useState('');

  const handleDelete = async () => {
    if (!window.confirm('Remove this review from the community? It stays in your own notes.')) return;
    try {
      await unshareReview(review.id);
      forgetShared(review.id);
      onRemoved?.(review.id);
    } catch (e) {
      setError(e.message);
    }
  };

  const handleReport = async () => {
    if (!window.confirm('Report this review as spam or abusive? Reviews with several reports are hidden.')) return;
    try {
      const { hidden } = await reportReview(review.id);
      setReported(true);
      if (hidden) onRemoved?.(review.id);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <article className={`review-card ${showBook ? 'review-card--feed' : ''} ${isNew ? 'review-card--new' : ''}`}>
      {showBook && (
        <Link to={`/book/${review.book.id}`} state={{ book: review.book }} className="review-card__cover" aria-label={review.book.title}>
          <BookCover book={review.book} size="M" />
        </Link>
      )}
      <div className="review-card__body">
        <p className="review-card__meta">
          <strong>{review.mine ? 'You' : review.username}</strong>
          {showBook && (
            <>
              {' '}reviewed <Link to={`/book/${review.book.id}`} state={{ book: review.book }} className="review-card__book">{review.book.title}</Link>
              <span className="review-card__author"> by {review.book.author}</span>
            </>
          )}
          <span className="review-card__time"> · {timeAgo(review.createdAt)}</span>
        </p>
        {review.rating > 0 && <Stars value={review.rating} />}
        <p className="review-card__text">{review.text}</p>

        <div className="review-card__footer">
          {review.mine && (
            <button className="review-card__action" onClick={handleDelete}>
              <Trash2 size={14} /> Remove from community
            </button>
          )}
          {!review.mine && user && (
            <button className="review-card__action" onClick={handleReport} disabled={reported}>
              <Flag size={14} /> {reported ? 'Reported. Thanks' : 'Report'}
            </button>
          )}
          {error && <span className="review-card__error">{error}</span>}
        </div>
      </div>
    </article>
  );
};

export default ReviewCard;
