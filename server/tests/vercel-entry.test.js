import assert from 'node:assert/strict';
import test from 'node:test';
import handler from '../../api/index.js';

test('Vercel API entrypoint loads its Express app as an ES module', () => {
  assert.equal(typeof handler, 'function');
});
