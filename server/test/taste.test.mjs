// The taste profile lives in the client; it's plain JavaScript, so it can be tested here too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyTaste, recordSwipe, recordUnmatch, tasteHints, reasonText, likeRate, mergeTastes } from '../../client/src/utils/taste.js';
import { bookKey } from '../../client/src/utils/bookKey.js';

const book = (id, topics, author = 'Someone', reason = null) => ({ id, title: id, topics, author, reason });

test('likes and skips move topic scores up and down', () => {
  let taste = emptyTaste();
  taste = recordSwipe(taste, book('a', ['Dragons']), true);
  taste = recordSwipe(taste, book('b', ['Vampires']), false);
  assert.ok(taste.topics.Dragons > 1.9);
  assert.ok(taste.topics.Vampires < 0);
  assert.deepEqual(taste.skipped, ['b']);
  assert.equal(taste.swipes, 2);
});

test('no hints until the reader has swiped a few books', () => {
  const taste = recordSwipe(emptyTaste(), book('a', ['Dragons']), true);
  assert.deepEqual(tasteHints(taste), { like: [], dislike: [], author: [] });
});

test('topics liked in several books are always asked for', () => {
  let taste = emptyTaste();
  taste = recordSwipe(taste, book('a', ['Dragons', 'Castles']), true);
  taste = recordSwipe(taste, book('b', ['Dragons', 'Pirates']), true);
  taste = recordSwipe(taste, book('c', ['Dragons', 'Gangs', 'Heists', 'Ships', 'Crime']), true);
  assert.equal(tasteHints(taste).like[0], 'Dragons');
});

test('repeated skips become dislikes', () => {
  let taste = emptyTaste();
  for (const id of ['a', 'b', 'c']) taste = recordSwipe(taste, book(id, ['Vampires']), false);
  assert.deepEqual(tasteHints(taste).dislike, ['Vampires']);
});

test('like rates are tracked separately for picks-for-you and random picks', () => {
  let taste = emptyTaste();
  taste = recordSwipe(taste, book('a', [], 'X', { type: 'topic', value: 'Dragons' }), true);
  taste = recordSwipe(taste, book('b', []), false);
  assert.deepEqual(taste.stats, { forYou: { shown: 1, liked: 1 }, discovery: { shown: 1, liked: 0 } });
  assert.equal(likeRate(taste.stats.forYou), null); // too few to say
  assert.equal(likeRate({ shown: 4, liked: 3 }), 75);
});

test('reasonText names the saved book that explains a pick', () => {
  const shelf = [{ title: 'Dune', topics: ['Deserts'], author: 'Frank Herbert' }];
  assert.equal(reasonText({ type: 'topic', value: 'Deserts' }, shelf), 'Because you liked Dune');
  assert.equal(reasonText({ type: 'topic', value: 'Robots' }, shelf), 'Because you like robots');
  assert.equal(reasonText({ type: 'author', value: 'Ursula K. Le Guin' }, shelf), 'More from Ursula K. Le Guin');
});

test('mergeTastes adds a guest profile into an account profile', () => {
  const a = recordSwipe(emptyTaste(), book('a', ['Dragons']), true);
  const b = recordSwipe(emptyTaste(), book('b', ['Dragons']), true);
  const merged = mergeTastes(a, b);
  assert.equal(merged.swipes, 2);
  assert.ok(merged.topics.Dragons > 3.9);
});

test('unmatching takes back the like, counts it against the topics, and blocks the book', () => {
  const dune = book('dune', ['Deserts'], 'Frank Herbert');
  const liked = recordSwipe(emptyTaste(), dune, true);
  const unmatched = recordUnmatch(liked, dune);
  assert.ok(unmatched.topics.Deserts < 0);
  assert.ok(unmatched.authors['Frank Herbert'] < 0);
  assert.deepEqual(unmatched.skipped, ['dune']);
  assert.deepEqual(unmatched.stats, liked.stats); // the original swipe still counted
});

test('bookKey treats the same title and author as one book, whatever the punctuation', () => {
  assert.equal(bookKey({ title: 'The Hobbit', author: 'J.R.R. Tolkien' }), bookKey({ title: 'the hobbit!', author: 'j.r.r. tolkien' }));
  assert.notEqual(bookKey({ title: 'The Hobbit', author: 'A' }), bookKey({ title: 'The Hobbit', author: 'B' }));
});
