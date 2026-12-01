const { test } = require('node:test');
const assert = require('node:assert/strict');
const { toShortDescription, toFullDescription, uniqueBooks } = require('../books');

const markdown = [
  'Ged, now an old man, lives on *Gont*. [Tenar](https://example.com) visits him.',
  '',
  'Meanwhile a sorcerer cannot sleep, haunted by dreams of the land of the dead.',
  '',
  '----------',
  'See also: [Earthsea](https://example.com)',
].join('\n');

test('the full description keeps every paragraph but drops "See also" sections and markdown', () => {
  assert.equal(
    toFullDescription(markdown),
    'Ged, now an old man, lives on Gont. Tenar visits him.\n\nMeanwhile a sorcerer cannot sleep, haunted by dreams of the land of the dead.',
  );
  assert.equal(toFullDescription({ value: markdown }), toFullDescription(markdown));
  assert.equal(toFullDescription(undefined), null);
});

test('the short description is the first paragraph only', () => {
  assert.equal(toShortDescription(markdown), 'Ged, now an old man, lives on Gont. Tenar visits him.');
});

test('uniqueBooks drops the same title and author listed under another id', () => {
  const books = [
    { id: 'OL1W', title: 'The Hobbit', author: 'J.R.R. Tolkien' },
    { id: 'OL2W', title: 'The Hobbit!', author: 'J.R.R. Tolkien' },
    { id: 'OL3W', title: 'The Hobbit', author: 'Someone Else' },
  ];
  assert.deepEqual(uniqueBooks(books).map((b) => b.id), ['OL1W', 'OL3W']);
});
