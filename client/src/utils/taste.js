// BookMate's taste profile: learns from every swipe.
//
// Each book comes with topics ("Dragons", "Time travel") and an author. A like adds points to them,
// a skip takes a point away. Older swipes slowly fade, so tastes can change. The strongest likes and
// dislikes are sent with each request, and the server ranks books against them (server/recommend.js).

const LIKE_TOPIC = 2;
const SKIP_TOPIC = -1;
const LIKE_AUTHOR = 3;
const SKIP_AUTHOR = -1;
const MAX_SCORE = 20; // so one topic can't dominate forever
const FADE = 0.98; // every swipe, older scores shrink by 2%
const MAX_REMEMBERED_SKIPS = 300;

export const LEARNING_AFTER = 3; // swipes before recommendations start

export const emptyTaste = () => ({
  topics: {},
  authors: {},
  skipped: [], // book ids, so skipped books don't come back
  swipes: 0,
  // For measuring whether it works: how often people like the picks made for them vs. random picks
  stats: { forYou: { shown: 0, liked: 0 }, discovery: { shown: 0, liked: 0 } },
});

const clamp = (n) => Math.max(-MAX_SCORE, Math.min(MAX_SCORE, n));

// Shrink every score a little; forget ones that have faded to almost nothing.
const fade = (scores) =>
  Object.fromEntries(
    Object.entries(scores)
      .map(([key, score]) => [key, score * FADE])
      .filter(([, score]) => Math.abs(score) >= 0.3),
  );

export const recordSwipe = (taste = emptyTaste(), book, liked) => {
  const topics = fade(taste.topics);
  for (const topic of book.topics ?? []) {
    topics[topic] = clamp((topics[topic] ?? 0) + (liked ? LIKE_TOPIC : SKIP_TOPIC));
  }

  const authors = fade(taste.authors);
  if (book.author && book.author !== 'Unknown author') {
    authors[book.author] = clamp((authors[book.author] ?? 0) + (liked ? LIKE_AUTHOR : SKIP_AUTHOR));
  }

  const bucket = book.reason ? 'forYou' : 'discovery';
  const stats = {
    ...taste.stats,
    [bucket]: { shown: taste.stats[bucket].shown + 1, liked: taste.stats[bucket].liked + (liked ? 1 : 0) },
  };

  const skipped = liked ? taste.skipped : [...taste.skipped, book.id].slice(-MAX_REMEMBERED_SKIPS);

  return { topics, authors, skipped, swipes: taste.swipes + 1, stats };
};

// Unmatching a saved book: take back its like, count it as a pass, and never suggest it again.
export const recordUnmatch = (taste = emptyTaste(), book) => {
  const topics = { ...taste.topics };
  for (const topic of book.topics ?? []) {
    topics[topic] = clamp((topics[topic] ?? 0) - LIKE_TOPIC + SKIP_TOPIC);
  }
  const authors = { ...taste.authors };
  if (book.author && book.author !== 'Unknown author') {
    authors[book.author] = clamp((authors[book.author] ?? 0) - LIKE_AUTHOR + SKIP_AUTHOR);
  }
  const skipped = [...taste.skipped.filter((id) => id !== book.id), book.id].slice(-MAX_REMEMBERED_SKIPS);
  return { ...taste, topics, authors, skipped };
};

const strongest = (scores, { min, max, limit }) =>
  Object.entries(scores)
    .filter(([, score]) => score >= min && score <= max)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, limit)
    .map(([key]) => key);

// For display: everything with a clear positive score, strongest first
export const likedTopics = (taste, limit = 5) => strongest(taste.topics, { min: 1.5, max: Infinity, limit });

// For recommendations: topics liked across several books first (score 3+ means 2+ likes),
// then a random few liked once, so one recent book can't steer the whole next round.
const topicsToAskFor = (taste, limit = 5) => {
  const strong = strongest(taste.topics, { min: 3, max: Infinity, limit });
  const once = strongest(taste.topics, { min: 1.5, max: 3, limit: 50 }).sort(() => Math.random() - 0.5);
  return [...strong, ...once].slice(0, limit);
};
export const dislikedTopics = (taste, limit = 5) => strongest(taste.topics, { min: -Infinity, max: -2, limit });
export const likedAuthors = (taste, limit = 3) => strongest(taste.authors, { min: 3, max: Infinity, limit });

export const isLearning = (taste) => taste.swipes < LEARNING_AFTER;

// What to send the server with a request for books
export const tasteHints = (taste) =>
  isLearning(taste)
    ? { like: [], dislike: [], author: [] }
    : { like: topicsToAskFor(taste), dislike: dislikedTopics(taste), author: likedAuthors(taste) };

// "Because you liked Dune" (or "Because you like dragons" if no saved book explains it)
export const reasonText = (reason, shelf) => {
  if (!reason) return null;
  const wanted = reason.value.toLowerCase();
  const source = [...shelf].reverse().find((book) =>
    reason.type === 'author'
      ? book.author?.toLowerCase() === wanted
      : book.topics?.some((topic) => topic.toLowerCase() === wanted),
  );
  if (source) return `Because you liked ${source.title}`;
  return reason.type === 'author' ? `More from ${reason.value}` : `Because you like ${reason.value.toLowerCase()}`;
};

// Like rate as a whole percentage, or null if there's not enough data yet
export const likeRate = ({ shown, liked }, minimum = 3) => (shown >= minimum ? Math.round((liked / shown) * 100) : null);

// Combine two profiles (a guest's swipes merging into their new account)
export const mergeTastes = (a = emptyTaste(), b = emptyTaste()) => {
  const add = (x, y) => {
    const out = { ...x };
    Object.entries(y).forEach(([key, score]) => (out[key] = clamp((out[key] ?? 0) + score)));
    return out;
  };
  return {
    topics: add(a.topics, b.topics),
    authors: add(a.authors, b.authors),
    skipped: [...new Set([...a.skipped, ...b.skipped])].slice(-MAX_REMEMBERED_SKIPS),
    swipes: a.swipes + b.swipes,
    stats: {
      forYou: { shown: a.stats.forYou.shown + b.stats.forYou.shown, liked: a.stats.forYou.liked + b.stats.forYou.liked },
      discovery: {
        shown: a.stats.discovery.shown + b.stats.discovery.shown,
        liked: a.stats.discovery.liked + b.stats.discovery.liked,
      },
    },
  };
};
