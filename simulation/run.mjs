// Node 22.18+ • Run from the repository root with node simulation/run.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tracePath } from '../src/engine/index.ts';

const { lessons } = JSON.parse(readFileSync(new URL('../content/unit.json', import.meta.url)));
const prior = lessons.slice(0,8);
assert.deepEqual(prior.map(l => l.id), [1,2,3,4,5,6,7,8]);
assert.equal(lessons[8].id, 9);
// Independent hand trace of the agreed map: 9 ← (3,6), 3 ← 2, 6 ← (2,5), 2 and 5 ← 1.
const required = new Set([1,2,3,5,6]);
const minutes = new Map(prior.map(l => [l.id,l.minutes]));
const strategies = {
  'All missed lessons': missed => missed,
  'Latest missed lesson': missed => missed.slice(-1),
  'Re-entry': missed => tracePath({ lessons }, missed, [], 9).tonight,
};
const rows = Object.entries(strategies).map(([name, plan]) => {
  let total = 0, covered = 0, needed = 0, complete = 0, eligible = 0;
  for (let mask = 1; mask <= 255; mask++) {
    const missed = prior.filter((_,i) => mask & (1 << i)).map(l => l.id);
    const expected = missed.filter(id => required.has(id));
    const chosen = plan(missed);
    if (name === 'Re-entry') assert.deepEqual(chosen, expected);
    for (const id of chosen) {
      assert.ok(Number.isFinite(minutes.get(id)) && minutes.get(id) > 0);
      total += minutes.get(id);
    }
    if (!expected.length) continue;
    eligible++;
    const hits = expected.filter(id => chosen.includes(id)).length;
    covered += hits;
    needed += expected.length;
    if (hits === expected.length) complete++;
  }
  return [name,(total/255).toFixed(2),covered + '/' + needed + ' (' + (100*covered/needed).toFixed(1) + '%)',complete + '/' + eligible];
});
console.log('| Strategy | Mean estimated minutes | Required lessons included | Complete plans when needed |');
console.log('| --- | ---: | ---: | ---: |');
for (const row of rows) console.log('| ' + row.join(' | ') + ' |');
