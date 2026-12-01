const { test } = require('node:test');
const assert = require('node:assert/strict');
const { rateLimit } = require('../rateLimit');

const fakeResponse = () => {
  const res = { statusCode: 200, headers: {} };
  res.status = (code) => ((res.statusCode = code), res);
  res.set = (name, value) => (res.headers[name] = value);
  res.json = (body) => (res.body = body);
  return res;
};

test('lets `max` requests through per key, then answers 429', () => {
  const limit = rateLimit({ windowMs: 60_000, max: 2 });
  let passed = 0;
  for (let i = 0; i < 3; i++) limit({ ip: '1.1.1.1' }, fakeResponse(), () => passed++);
  assert.equal(passed, 2);

  const res = fakeResponse();
  limit({ ip: '1.1.1.1' }, res, () => passed++);
  assert.equal(res.statusCode, 429);
  assert.ok(res.headers['Retry-After'] > 0);

  limit({ ip: '2.2.2.2' }, fakeResponse(), () => passed++); // someone else is unaffected
  assert.equal(passed, 3);
});
