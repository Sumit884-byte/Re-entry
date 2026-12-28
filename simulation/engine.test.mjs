import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tracePath, nextCheck, bestWarmup } from '../src/engine/index.ts';
import { students, sample } from '../src/engine/sample.ts';

const unit = JSON.parse(readFileSync(new URL('../content/unit.json', import.meta.url)));
const { missed } = sample;
const empty = { tonight: [], skipped: [], canWait: [] };
const wait = [{ id: 7, neededBy: 10 }, { id: 8, neededBy: 11 }];

test('no absences, no prerequisites and no warm-up', () => {
  assert.deepEqual(tracePath(unit, [], [], 9), empty);
  assert.deepEqual(tracePath(unit, [], [], 1), empty);
  assert.equal(nextCheck(unit, [], {}, 1), null);
  assert.equal(bestWarmup(unit, [students[2],students[3]], 9), null);
  assert.equal(bestWarmup(unit, [], 9), null);
});

test('shared example, unordered and duplicate inputs, then successful downstream check', () => {
  assert.deepEqual(tracePath(unit, [8,5,6,5,7], [], 9), { tonight:[5,6], skipped:[], canWait:wait });
  assert.equal(nextCheck(unit,missed,{},9), 6);
  assert.equal(nextCheck(unit,missed,{6:true},9), null);
  assert.deepEqual(tracePath(unit,missed,[6],9), { tonight:[], skipped:[5,6], canWait:wait });
});

test('failure backs up once and a later pass does not erase a failed downstream check', () => {
  assert.equal(nextCheck(unit,missed,{6:false},9), 5);
  assert.equal(nextCheck(unit,missed,{6:false,5:true},9), null);
  assert.deepEqual(tracePath(unit,missed,[5],9).tonight,[6]);
  assert.equal(nextCheck(unit,missed,{6:false,5:false},9), null);
});

test('all missed, prerequisites shared by two paths and indirect deferrals', () => {
  const all = [1,2,3,4,5,6,7,8];
  assert.deepEqual(tracePath(unit,all,[],9), {
    tonight:[1,2,3,5,6], skipped:[], canWait:[{id:4,neededBy:10},...wait]
  });
  assert.deepEqual(tracePath(unit,all,[6],9).tonight,[1,2,3]);
  assert.deepEqual(tracePath(unit,all,[6,3],9).tonight,[]);
  assert.deepEqual(tracePath(unit,[7],[],11).canWait,[{id:7,neededBy:null}]);
});

test('warm-up uses unique missed lessons per student and breaks ties in lesson order', () => {
  assert.deepEqual(bestWarmup(unit,students,9),{lessonId:6,helps:['Sam','Jo']});
  assert.deepEqual(bestWarmup(unit,[{ name:'A', missed:[6,6,5], known:[] }],9),{lessonId:5,helps:['A']});
});

test('invalid graphs and stale selections fail explicitly, then valid input works', () => {
  assert.throws(()=>tracePath({lessons:[{id:1,needs:[1]}]},[],[],1),/prerequisite/);
  assert.throws(()=>tracePath(unit,[9],[],9),/earlier/);
  assert.throws(()=>tracePath(unit,[42],[],9),/Unknown/);
  assert.throws(()=>tracePath(unit,[],[],12),/Unknown/);
  assert.deepEqual(tracePath(unit,[5],[],9).tonight,[5]);
});

test('all targets and every absence subset agree with an independent forward graph scan', () => {
  for (const [i,target] of unit.lessons.entries()) {
    const prior = unit.lessons.slice(0,i);
    for (let mask=0; mask < 2**i; mask++) {
      const absent = prior.filter((_,j)=>mask & (1<<j)).map(l=>l.id);
      const expected = absent.filter(id=>{
        const reached = new Set([id]);
        for (const l of unit.lessons) if (l.needs.some(n=>reached.has(n))) reached.add(l.id);
        return reached.has(target.id);
      });
      const plan = tracePath(unit,absent,[],target.id);
      assert.deepEqual(plan.tonight,expected);
      assert.deepEqual(plan.canWait.map(l=>l.id),absent.filter(id=>!expected.includes(id)));
      const results = {};
      for (const id of [...expected].reverse()) {
        assert.equal(nextCheck(unit,absent,results,target.id),id);
        results[id] = false;
      }
      assert.equal(nextCheck(unit,absent,results,target.id),null);
    }
  }
});
