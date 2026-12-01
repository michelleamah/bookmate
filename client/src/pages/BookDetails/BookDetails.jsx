import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, BookCheck, Check, ChevronDown, ChevronUp, HeartOff } from 'lucide-react';
import BookCover from '../../components/BookCover/BookCover.jsx';
import Stars from '../../components/Stars/Stars.jsx';
import { useLibrary } from '../../context/LibraryContext.jsx';
import { fetchDescriptions } from '../../utils/api.js';
import './BookDetails.scss';

const BookDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { findBook, updateBook, finishBook, unmatchBook, reviews: allReviews, addReview, ready } = useLibrary();
  const book = findBook(id);
  const reviews = allReviews[id] ?? [];
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(0);
  const [fullDescription, setFullDescription] = useState(null);
  const [showFull, setShowFull] = useState(false);
  const onShelf = Boolean(book);
  const needsDescription = onShelf && book.description === undefined;

  // Look up the full description (and the short one, for books saved before descriptions existed)
  useEffect(() => {
    if (!onShelf) return;
    let ignore = false;
    fetchDescriptions(id).then(({ description, full }) => {
      if (ignore) return;
      setFullDescription(full);
      if (needsDescription) updateBook(id, { description });
    });
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetch once per book
  }, [id, onShelf]);

  if (!ready) return null;

  if (!book) {
    return (
      <div className="page details__missing">
        <p>This book isn&apos;t on your shelf or in your finished books.</p>
        <Link to="/bookshelf">Back to bookshelf</Link>
      </div>
    );
  }

  // "View full description" only appears when there's more to read than the short blurb
  const hasMore = fullDescription && fullDescription.length > (book.description?.length ?? 0) + 20;

  const isFinished = Boolean(book.finishedAt);
  const finishedOn = isFinished && new Date(book.finishedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

  // Stay on the page after finishing, so rating it is one step away
  const handleFinish = () => finishBook(id);

  const handleUnmatch = () => {
    if (window.confirm(`Unmatch from ${book.title}? It leaves your pile and won't be suggested again.`)) {
      unmatchBook(id);
      navigate('/bookshelf');
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!comment.trim()) return;
    addReview(id, { text: comment.trim(), rating, date: new Date().toISOString() });
    setComment('');
    setRating(0);
  };

  return (
    <div className="page details">
      <Link to={book.finishedAt ? '/bookshelf?tab=finished' : '/bookshelf'} className="details__back">
        <ArrowLeft size={16} /> {book.finishedAt ? 'Finished' : 'TBR pile'}
      </Link>

      <section className="details__hero">
        <BookCover book={book} className="details__cover" />
        <div className="details__info">
          <h1 className="details__title">{book.title}</h1>
          <p className="details__author">{book.author}</p>
          {showFull && hasMore ? (
            <div className="details__description details__description--full">
              {fullDescription.split('\n\n').map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          ) : (
            <p className="details__description">
              {book.description === undefined
                ? 'Loading description…'
                : book.description || fullDescription || 'No description available for this book yet.'}
            </p>
          )}
          {hasMore && (
            <button className="details__more" onClick={() => setShowFull((open) => !open)} aria-expanded={showFull}>
              {showFull ? <>Show less <ChevronUp size={16} /></> : <>View full description <ChevronDown size={16} /></>}
            </button>
          )}

          {isFinished ? (
            <p className="details__finished">
              <BookCheck size={16} /> Finished {finishedOn}
              {reviews.length === 0 && <span> · How was it? Rate it below.</span>}
            </p>
          ) : (
            <div className="details__actions">
              <button className="details__action" onClick={handleFinish}>
                <Check size={16} /> Finished it
              </button>
              <button className="details__action details__action--quiet" onClick={handleUnmatch}>
                <HeartOff size={16} /> Unmatch
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="details__reviews">
        <h2 className="details__heading">{isFinished ? 'Your review' : 'Your notes'}</h2>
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
