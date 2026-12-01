// Community reviews in the real Postgres storage code, run against PGlite.
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const { createPostgresStore, REPORTS_TO_HIDE } = require('../db/postgresStore');

let store;
let alice;
let bob;
const book = { id: 'OL1W', title: 'One', author: 'A. Writer', coverId: 1 };

before(async () => {
  const { PGlite } = await import('@electric-sql/pglite');
  const pg = new PGlite();
  store = await createPostgresStore((sql, params) => pg.query(sql, params));
  alice = await store.createUser('alice', 'hash');
  bob = await store.createUser('bob', 'hash');
});

test('shares a review and lists it in the feed and on the book, with the username', async () => {
  const review = await store.addReview(alice.id, { book, rating: 4, text: 'Loved it' });
  assert.equal(review.username, 'alice');
  assert.equal((await store.listRecentReviews({ limit: 10 }))[0].id, review.id);
  assert.equal((await store.listBookReviews('OL1W', 10))[0].text, 'Loved it');
});

test('averages star ratings per book, ignoring reviews with no stars', async () => {
  await store.addReview(bob.id, { book, rating: 2, text: 'Not for me' });
  await store.addReview(bob.id, { book, rating: 0, text: 'Just a note' });
  const ratings = await store.bookRatings(['OL1W', 'OL9W']);
  assert.deepEqual(ratings.OL1W, { average: 3, count: 2 });
  assert.equal(ratings.OL9W, undefined);
});

test('pages the feed with `before`', async () => {
  const [newest] = await store.listRecentReviews({ limit: 1 });
  const older = await store.listRecentReviews({ limit: 10, before: newest.createdAt });
  assert.ok(older.every((r) => r.createdAt < newest.createdAt));
});

test('only the author can delete a review', async () => {
  const review = await store.addReview(alice.id, { book, rating: 5, text: 'Mine' });
  assert.equal(await store.deleteReview(review.id, bob.id), false);
  assert.equal(await store.deleteReview(review.id, alice.id), true);
  assert.equal(await store.deleteReview('not-a-uuid', alice.id), false);
});

test('reports hide a review once enough different readers report it', async () => {
  const review = await store.addReview(alice.id, { book, rating: 1, text: 'Spam spam spam' });
  assert.equal(await store.reportReview(review.id, alice.id), 'own');

  const reporters = [bob];
  for (let i = reporters.length; i < REPORTS_TO_HIDE; i++) reporters.push(await store.createUser(`reader${i}`, 'hash'));

  assert.equal(await store.reportReview(review.id, bob.id), 'reported');
  assert.equal(await store.reportReview(review.id, bob.id), 'reported'); // the same reader twice counts once
  for (const reader of reporters.slice(1, -1)) await store.reportReview(review.id, reader.id);
  assert.equal(await store.reportReview(review.id, reporters.at(-1).id), 'hidden');

  const feed = await store.listRecentReviews({ limit: 50 });
  assert.ok(!feed.some((r) => r.id === review.id));
});
