import { RotateCcw, Sparkles } from 'lucide-react';
import { useLibrary } from '../../context/LibraryContext.jsx';
import { LEARNING_AFTER, dislikedTopics, isLearning, likeRate, likedAuthors, likedTopics } from '../../utils/taste.js';
import './TastePanel.scss';

// Shows what BookMate has learned, and whether its picks are working (like rate vs. random picks).
const TastePanel = () => {
  const { taste, resetTaste } = useLibrary();

  if (isLearning(taste)) {
    const left = LEARNING_AFTER - taste.swipes;
    return (
      <section className="taste taste--learning">
        <Sparkles size={18} />
        <p>
          <strong>Your taste</strong> · Swipe {left} more book{left === 1 ? '' : 's'} and BookMate will start
          picking books for you.
        </p>
      </section>
    );
  }

  const into = [...likedAuthors(taste), ...likedTopics(taste, 6)];
  const notFor = dislikedTopics(taste, 4);
  const forYouRate = likeRate(taste.stats.forYou);
  const randomRate = likeRate(taste.stats.discovery);

  return (
    <section className="taste">
      <div className="taste__header">
        <h2 className="taste__title"><Sparkles size={16} /> Your taste</h2>
        <button
          className="taste__reset"
          onClick={() => window.confirm('Forget everything BookMate has learned about your taste?') && resetTaste()}
        >
          <RotateCcw size={13} /> Reset
        </button>
      </div>

      <div className="taste__rows">
        <div className="taste__row">
          <span className="taste__label">Into</span>
          <span className="taste__chips">
            {into.length ? into.map((t) => <span key={t} className="taste__chip">{t}</span>) : <em>Still figuring it out…</em>}
          </span>
        </div>
        {notFor.length > 0 && (
          <div className="taste__row">
            <span className="taste__label">Not for you</span>
            <span className="taste__chips">
              {notFor.map((t) => <span key={t} className="taste__chip taste__chip--off">{t}</span>)}
            </span>
          </div>
        )}
      </div>

      <p className="taste__stats">
        {taste.swipes} swipes so far.
        {forYouRate !== null && randomRate !== null
          ? ` You liked ${forYouRate}% of the picks made for you, vs. ${randomRate}% of random picks.`
          : ' Match rates appear after a few more rounds.'}
      </p>
    </section>
  );
};

export default TastePanel;
