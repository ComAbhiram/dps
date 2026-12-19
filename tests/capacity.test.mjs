// Run: node tests/capacity.test.mjs
import assert from 'node:assert/strict';
import { capacityFor } from '../js/components/adaptive-carousel.js';

assert.equal(capacityFor(1200, 260, 2), 8);   // 4 per row x 2 rows
assert.equal(capacityFor(390, 260, 9), 9);    // phone: one column, nine rows
assert.equal(capacityFor(100, 260, 0), 1);    // never below one card
assert.equal(capacityFor(539, 260, 1), 1);    // 2 cards need 540px with the 20px gap
assert.equal(capacityFor(540, 260, 1), 2);
console.log('capacity checks passed');
