import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessagesSquare } from 'lucide-react';
import ReviewCard from '../../components/ReviewCard/ReviewCard.jsx';
import { useLibrary } from '../../context/LibraryContext.jsx';
import { getFeed } from '../../utils/api.js';
import './Community.scss';

const REFRESH_SECONDS = 15;

// Put the newest page on top of what's already loaded: new reviews appear,
// removed ones disappear, and older pages you've scrolled to are kept.
const mergeNewest = (newest, current) => {
  const oldestNew = newest.at(-1)?.createdAt;
  const older = oldestNew ? current.filter((r) => r.createdAt < oldestNew) : [];
  return [...newest, ...older];
};

// The live feed: reviews readers have shared, newest first. Checks for new ones every few seconds.
const Community = () => {
  const { user, ready } = useLibrary();
  const [reviews, setReviews] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [more, setMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [newIds, setNewIds] = useState(new Set());
  const known = useRef(null); // ids already shown, to highlight new arrivals

  const refresh = useCallback(async () => {
    try {
      const page = await getFeed();
      const firstLoad = known.current === null;
      const arrived = known.current ? page.reviews.filter((r) => !known.current.has(r.id)).map((r) => r.id) : [];
      known.current = new Set([...(known.current ?? []), ...page.reviews.map((r) => r.id)]);
      setNewIds(new Set(arrived));
      setReviews((current) => mergeNewest(page.reviews, current));
      if (firstLoad) setMore(page.more);
      setStatus('ready');
    } catch {
      setStatus((current) => (current === 'loading' ? 'error' : current)); // keep showing what we have
    }
  }, []);

  useEffect(() => {
    refresh();
    // Only check while the tab is visible; catch up as soon as you come back to it
    const timer = setInterval(() => document.visibilityState === 'visible' && refresh(), REFRESH_SECONDS * 1000);
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh]);

  const loadOlder = async () => {
    setLoadingOlder(true);
    try {
      const page = await getFeed(reviews.at(-1).createdAt);
      page.reviews.forEach((r) => known.current.add(r.id));
      setReviews((current) => [...current, ...page.reviews.filter((r) => !current.some((c) => c.id === r.id))]);
      setMore(page.more);
    } finally {
      setLoadingOlder(false);
    }
  };

  const removeReview = (id) => setReviews((current) => current.filter((r) => r.id !== id));

  return (
    <div className="page community">
      <div className="community__head">
        <h1 className="page-title">Community</h1>
        <span className="community__live" title={`Checks for new reviews every ${REFRESH_SECONDS} seconds`}>
          <span className="community__pulse" aria-hidden="true" /> Live
        </span>
      </div>
      <p className="page-subtitle">What BookMate readers are finishing, and what they thought.</p>

      {ready && !user && (
        <p className="community__notice">
          <Link to="/login" state={{ from: '/community' }}>Log in</Link> to share your own reviews. Finish a book on your
          pile, rate it, and tick &ldquo;Share with the BookMate community&rdquo;.
        </p>
      )}

      {status === 'loading' && <p className="community__status">Loading reviews…</p>}
      {status === 'error' && <p className="community__status">Couldn&apos;t load reviews. Is the server running?</p>}

      {status === 'ready' && reviews.length === 0 && (
        <div className="community__empty">
          <MessagesSquare size={32} strokeWidth={1.5} />
          <p>No shared reviews yet. Finish a book, rate it and share it to start the feed.</p>
          <Link to="/bookshelf" className="community__cta">Go to your TBR pile</Link>
        </div>
      )}

      {reviews.length > 0 && (
        <div className="community__feed" aria-live="polite">
          {reviews.map((review) => (
            <ReviewCard key={review.id} review={review} showBook isNew={newIds.has(review.id)} onRemoved={removeReview} />
          ))}
        </div>
      )}

      {more && (
        <button className="community__older" onClick={loadOlder} disabled={loadingOlder}>
          {loadingOlder ? 'Loading…' : 'Show older reviews'}
        </button>
      )}
    </div>
  );
};

export default Community;
