// The "learning" part of BookMate: turning Open Library's messy subject tags into clean topics,
// and ranking books against a reader's taste (topics and authors they like or skip).
// The taste profile itself is kept with the reader's library (see client/src/utils/taste.js);
// the client sends its strongest likes and dislikes with each request.

const MAX_TOPICS_PER_BOOK = 10;

// Tags that say nothing about taste ("Fiction", library codes, formats…)
const IGNORED_TOPICS = new Set([
  'accessible book', 'protected daisy', 'in library', 'lending library', 'large type books', 'open library staff picks',
  'general', 'literature', 'novel', 'novels', 'juvenile literature', 'english language', 'reading level-grade 7',
  'new york times reviewed', 'textbooks', 'translations into english', 'long now manual for civilization',
  'fiction', 'nonfiction', 'non-fiction', 'fantasy', 'science fiction', 'mystery', 'romance', 'thriller',
  'thrillers', 'horror', 'suspense', 'mystery and detective stories', 'love stories', 'horror tales',
  'detective and mystery stories', 'romance fiction',
]);

const sentenceCase = (text) => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();

// ["Dragons -- Fiction", "Fiction, fantasy, general", "nyt:series_books=2011", "Wizards"] -> ["Dragons", "Wizards"]
const cleanTopics = (subjects = []) => {
  const topics = new Map(); // lower-case -> display form, keeps first-seen order
  for (const raw of subjects) {
    const topic = raw
      .replace(/\s*--.*$/, '') // "Dragons -- Fiction" -> "Dragons"
      .replace(/\s+in fiction$/i, '') // "Dragons in fiction" -> "Dragons"
      .replace(/\s*\(.*\)$/, '') // "Quests (Expeditions)" -> "Quests"
      .replace(/[\s.]+$/, '') // "Fantasy ." -> "Fantasy"
      .trim();
    const key = topic.toLowerCase();
    const useless =
      !topic ||
      topic.length > 32 ||
      /[,:=;]/.test(topic) || // lists, library codes, foreign-language cataloguing
      /fiction|stories|literature|juvenile|bestseller/i.test(topic) ||
      topic.split(/\s+/).length > 4 ||
      IGNORED_TOPICS.has(key);
    if (!useless && !topics.has(key)) topics.set(key, sentenceCase(topic));
    if (topics.size >= MAX_TOPICS_PER_BOOK) break;
  }
  return [...topics.values()];
};

// How well a book fits the reader. `likes` is ordered strongest-first.
const scoreBook = (book, { likes, dislikes, authors }) => {
  const topics = new Set(book.topics.map((t) => t.toLowerCase()));
  let score = 0;
  let reason = null;

  if (authors.some((a) => a.toLowerCase() === book.author.toLowerCase())) {
    score += 6;
    reason = { type: 'author', value: book.author };
  }
  likes.forEach((topic, i) => {
    if (topics.has(topic.toLowerCase())) {
      score += likes.length - i; // the stronger the like, the bigger the boost
      reason ??= { type: 'topic', value: topic };
    }
  });
  dislikes.forEach((topic) => {
    if (topics.has(topic.toLowerCase())) score -= 3;
  });
  return { score, reason };
};

module.exports = { cleanTopics, scoreBook };
