const { test } = require('node:test');
const assert = require('node:assert/strict');
const { cleanTopics, scoreBook } = require('../recommend');

test('cleanTopics keeps meaningful topics and drops catalogue noise', () => {
  const topics = cleanTopics([
    'Fiction', 'Fiction, fantasy, general', 'nyt:series_books=2011-06-11', 'American Fantasy fiction',
    'Wizards -- Fiction', 'Dragons in fiction', 'Quests (Expeditions)', 'Fantasy .', 'Magic', 'MAGIC',
  ]);
  assert.deepEqual(topics, ['Wizards', 'Dragons', 'Quests', 'Magic']);
});

test('scoreBook rewards liked topics and authors and penalises dislikes', () => {
  const book = { topics: ['Dragons', 'Magic', 'Vampires'], author: 'Anne McCaffrey' };
  const taste = { likes: ['Dragons', 'Magic'], dislikes: ['Vampires'], authors: ['Anne McCaffrey'] };
  const { score, reason } = scoreBook(book, taste);
  assert.equal(score, 6 + 2 + 1 - 3);
  assert.deepEqual(reason, { type: 'author', value: 'Anne McCaffrey' });
});

test('scoreBook gives no reason when nothing matches', () => {
  const { score, reason } = scoreBook({ topics: ['Space'], author: 'X' }, { likes: ['Dragons'], dislikes: [], authors: [] });
  assert.equal(score, 0);
  assert.equal(reason, null);
});
