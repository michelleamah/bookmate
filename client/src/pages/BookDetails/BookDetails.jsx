import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, BookCheck, BookPlus, Check, ChevronDown, ChevronUp, Globe, HeartOff, Star } from 'lucide-react';
import BookCover from '../../components/BookCover/BookCover.jsx';
import Stars from '../../components/Stars/Stars.jsx';
import ReviewCard from '../../components/ReviewCard/ReviewCard.jsx';
import { useLibrary } from '../../context/LibraryContext.jsx';
import { fetchDescriptions, getBookReviews, shareReview, unshareReview } from '../../utils/api.js';
import './BookDetails.scss';

const formatDate = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

// A book's page. Books on your pile or finished have your notes and actions;
// any book (say, one from the community feed) shows what other readers thought.
const BookDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const passedBook = useLocation().state?.book;
  const { user, findBook, updateBook, finishBook, unmatchBook, addToShelf, reviews: allReviews, addReview, forgetShared, ready } =
    useLibrary();
  const mine = findBook(id); // on your pile or finished
  const reviews = allReviews[id] ?? [];

  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(0);
  const [share, setShare] = useState(true);
  const [saving, setSaving] = useState(false);
  const [shareError, setShareError] = useState('');
  const [descriptions, setDescriptions] = useState({ short: undefined, full: null });
  const [showFull, setShowFull] = useState(false);
  const [community, setCommunity] = useState(undefined); // undefined while loading, then { book, reviews, rating }

  const loadCommunity = useCallback(
    () => getBookReviews(id).then(setCommunity).catch(() => setCommunity({ book: null, reviews: [], rating: null })),
    [id],
  );

  useEffect(() => {
    setCommunity(undefined);
    loadCommunity();
  }, [loadCommunity]);

  const book = mine ?? community?.book ?? passedBook;

  // Look up the description (and save the short one onto books saved before descriptions existed)
  useEffect(() => {
    let ignore = false;
    setShowFull(false);
    setDescriptions({ short: undefined, full: null });
    fetchDescriptions(id).then(({ description, full }) => {
      if (ignore) return;
      setDescriptions({ short: description, full });
      if (mine && mine.description === undefined) updateBook(id, { description });
    });
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetch once per book
  }, [id]);

  if (!ready) return null;

  if (!book) {
    if (community === undefined) return <div className="page details__missing"><p>Loading…</p></div>;
    return (
      <div className="page details__missing">
        <p>We couldn&apos;t find this book.</p>
        <Link to="/bookshelf">Back to bookshelf</Link>
      </div>
    );
  }

  const shortDescription = mine && mine.description !== undefined ? mine.description : descriptions.short;
  const fullDescription = descriptions.full;
  // "View full description" only appears when there's more to read than the short blurb
  const hasMore = fullDescription && fullDescription.length > (shortDescription?.length ?? 0) + 20;

  const isFinished = Boolean(mine?.finishedAt);
  const canShare = isFinished && Boolean(user);
  const others = community?.reviews ?? [];

  const handleUnmatch = () => {
    if (window.confirm(`Unmatch from ${book.title}? It leaves your pile and won't be suggested again.`)) {
      unmatchBook(id);
      navigate('/bookshelf');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const text = comment.trim();
    if (!text) return;
    setSaving(true);
    setShareError('');
    let sharedId;
    if (canShare && share) {
      try {
        sharedId = (await shareReview(book, rating, text)).id;
      } catch (error) {
        setShareError(`Saved to your notes, but not shared: ${error.message}`);
      }
    }
    addReview(id, { text, rating, date: new Date().toISOString(), ...(sharedId && { sharedId }) });
    setComment('');
    setRating(0);
    setSaving(false);
    if (sharedId) loadCommunity();
  };

  const makePrivate = async (sharedId) => {
    try {
      await unshareReview(sharedId);
    } catch {
      // Already gone (removed elsewhere, or hidden after reports): just mark it private here
    }
    forgetShared(sharedId);
    loadCommunity();
  };

  const backLink = !mine
    ? { to: '/community', label: 'Community' }
    : isFinished
      ? { to: '/bookshelf?tab=finished', label: 'Finished' }
      : { to: '/bookshelf', label: 'TBR pile' };

  return (
    <div className="page details">
      <Link to={backLink.to} className="details__back">
        <ArrowLeft size={16} /> {backLink.label}
      </Link>

      <section className="details__hero">
        <BookCover book={book} className="details__cover" />
        <div className="details__info">
          <h1 className="details__title">{book.title}</h1>
          <p className="details__author">{book.author}</p>
          {community?.rating && (
            <p className="details__community-rating">
              <Star size={15} fill="currentColor" /> {community.rating.average.toFixed(1)}
              <span> · {community.rating.count} BookMate reader{community.rating.count === 1 ? '' : 's'}</span>
            </p>
          )}
          {showFull && hasMore ? (
            <div className="details__description details__description--full">
              {fullDescription.split('\n\n').map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          ) : (
            <p className="details__description">
              {shortDescription === undefined
                ? 'Loading description…'
                : shortDescription || fullDescription || 'No description available for this book yet.'}
            </p>
          )}
          {hasMore && (
            <button className="details__more" onClick={() => setShowFull((open) => !open)} aria-expanded={showFull}>
              {showFull ? <>Show less <ChevronUp size={16} /></> : <>View full description <ChevronDown size={16} /></>}
            </button>
          )}

          {!mine && (
            <div className="details__actions">
              <button className="details__action" onClick={() => addToShelf(book)}>
                <BookPlus size={16} /> Add to your TBR pile
              </button>
            </div>
          )}
          {mine && isFinished && (
            <p className="details__finished">
              <BookCheck size={16} /> Finished {formatDate(mine.finishedAt)}
              {reviews.length === 0 && <span> · How was it? Rate it below.</span>}
            </p>
          )}
          {mine && !isFinished && (
            <div className="details__actions">
              <button className="details__action" onClick={() => finishBook(id)}>
                <Check size={16} /> Finished it
              </button>
              <button className="details__action details__action--quiet" onClick={handleUnmatch}>
                <HeartOff size={16} /> Unmatch
              </button>
            </div>
          )}
        </div>
      </section>

      {mine && (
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
              maxLength={2000}
            />
            {canShare && (
              <label className="details__share">
                <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />
                Share with the BookMate community (shown with your username)
              </label>
            )}
            {isFinished && !user && (
              <p className="details__share-hint">
                <Link to="/login" state={{ from: `/book/${id}` }}>Log in</Link> to share your review with other readers.
              </p>
            )}
            <button className="details__button" type="submit" disabled={!comment.trim() || saving}>
              {saving ? 'Saving…' : canShare && share ? 'Post review' : 'Add comment'}
            </button>
            {shareError && <p className="details__error">{shareError}</p>}
          </form>

          {reviews.length > 0 && (
            <ul className="details__list">
              {reviews.map((review, i) => (
                <li key={i} className="details__review">
                  {review.rating > 0 && <Stars value={review.rating} />}
                  <p>{review.text}</p>
                  {review.sharedId && (
                    <p className="details__shared">
                      <Globe size={14} /> Shared with the community ·{' '}
                      <button onClick={() => makePrivate(review.sharedId)}>Make private</button>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="details__reviews">
        <h2 className="details__heading">What other readers think</h2>
        {community === undefined && <p className="details__empty">Loading reviews…</p>}
        {community && others.length === 0 && (
          <p className="details__empty">
            No one has shared a review of this book yet.
            {canShare && ' Be the first: post yours above.'}
          </p>
        )}
        {others.length > 0 && (
          <div className="details__community">
            {others.map((review) => (
              <ReviewCard key={review.id} review={review} onRemoved={loadCommunity} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default BookDetails;
