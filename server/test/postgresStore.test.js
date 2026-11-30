// Runs the real Postgres storage code against PGlite (Postgres compiled to run inside Node).
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const { createPostgresStore } = require('../db/postgresStore');

let store;

before(async () => {
  const { PGlite } = await import('@electric-sql/pglite');
  const pg = new PGlite();
  store = await createPostgresStore((sql, params) => pg.query(sql, params));
});

test('creates a user and finds them by name, ignoring case', async () => {
  const user = await store.createUser('ReaderOne', 'hash-1');
  assert.match(user.id, /^[0-9a-f-]{36}$/);
  assert.equal((await store.findUserByName('readerone')).id, user.id);
  assert.equal((await store.findUserById(user.id)).username, 'ReaderOne');
});

test('rejects a second user with the same name in different case', async () => {
  await assert.rejects(store.createUser('READERONE', 'hash-2'));
});

test('returns null for unknown or malformed ids', async () => {
  assert.equal(await store.findUserById('00000000-0000-0000-0000-000000000000'), null);
  assert.equal(await store.findUserById('not-a-uuid'), null);
  assert.equal(await store.findUserByName('nobody'), null);
});

test('saves, replaces and reads back a library', async () => {
  const user = await store.createUser('ReaderTwo', 'hash');
  assert.equal(await store.getLibrary(user.id), null);

  await store.saveLibrary(user.id, { shelf: [{ id: 'OL1W', title: 'One' }], reviews: {} });
  await store.saveLibrary(user.id, { shelf: [{ id: 'OL2W', title: 'Two' }], reviews: { OL2W: [] }, taste: { swipes: 3 } });

  const library = await store.getLibrary(user.id);
  assert.deepEqual(library.shelf, [{ id: 'OL2W', title: 'Two' }]);
  assert.equal(library.taste.swipes, 3);
});
