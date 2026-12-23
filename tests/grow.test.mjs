// Run: node tests/grow.test.mjs
import assert from 'node:assert/strict';
import { growState } from '../js/components/theme-2.js';

assert.deepEqual(growState(0), { s: 0, end: 0 });
assert.deepEqual(growState(1), { s: 3, end: 1 });
[0, 1, 2, 3].forEach((i) => assert.equal(growState(0.2 * i + 0.04).s, i, `stage ${i} rests`));
assert.equal(growState(0.79).end, 0, 'the line-up waits for the last stage');
let last = -1;
for (let p = 0; p <= 1; p += 0.001) {
  const { s } = growState(p);
  assert.ok(s >= last - 1e-9 && s <= 3, `monotonic at ${p}`);
  assert.ok(s - last < 0.05 || last === -1, `no jump at ${p}`);
  last = s;
}
console.log('grow: passed');
