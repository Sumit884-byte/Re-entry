import test from 'node:test';
import assert from 'node:assert/strict';
import { fitReview } from './session.mjs';

const lessons = [{id:5,minutes:6},{id:6,minutes:8},{id:7,minutes:4}];
test('a shorter later lesson cannot jump over a prerequisite', () => {
  const ids = [5,6,7];
  assert.deepEqual(fitReview(lessons, ids, 10), {total:18, fits:[5], extra:[6,7]});
  assert.deepEqual(fitReview(lessons, ids, 5).extra, ids);
});
test('passing a check can make the review fit exactly', () => {
  assert.deepEqual(fitReview(lessons, [6], 8), {total:8, fits:[6], extra:[]});
  assert.deepEqual(fitReview(lessons, [], 8), {total:0, fits:[], extra:[]});
});
