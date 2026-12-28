import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  problems,
  equation,
  moves,
  sameSolution,
  evaluateLine,
  solution,
  substitution,
} from './balance.mjs';
const unit = JSON.parse(readFileSync(new URL('../content/unit.json', import.meta.url)));

test('the starting problem and solution match the lesson data', () => {
  const p = unit.lessons.find((l) => l.id === 9).practice;
  assert.equal(p.question, 'Solve ' + equation(problems[0]) + '.');
  assert.equal(p.options[p.answer], 'x = ' + solution(problems[0]));
});

test('both valid first moves work, each second move has one valid option', () => {
  for (const start of problems) {
    const answer = solution(start);
    const valid = (row) => moves(row).filter((move) => sameSolution(row, move.row));
    assert.equal(valid(start).length, 2);
    for (const { row } of valid(start)) {
      assert.equal(valid(row).length, 1);
      assert.equal(new Set(moves(row).map((m) => equation(m.row))).size, 3);
      const last = valid(row)[0].row;
      assert.deepEqual(moves(last), []);
      assert.equal(solution(last), answer);
      const [left, right] = substitution(last, answer);
      assert.equal(left, right);
    }
  }
});
test('blank, malformed and wrong guesses never finish the problem', () => {
  for (const guess of ['', ' ', 'x=3', '3x', '1/3', '0', '-3', '6', '3e0', 'Infinity']) {
    assert.equal(evaluateLine(problems[0], guess).correct, false);
  }
  assert.equal(evaluateLine(problems[0], ' 3.0 ').correct, true);
});
