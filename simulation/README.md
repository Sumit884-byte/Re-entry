# Re-entry • Lesson 9 simulation

Run from the project root with Node 22.18+ and the lesson content from [PR #1](https://github.com/Sumit884-byte/Re-entry/pull/1). No packages required.

```sh
node --test simulation/engine.test.mjs
node simulation/run.mjs
```

## Results for the write-up

| Strategy | Mean estimated minutes | Required lessons included | Complete plans when needed |
| --- | ---: | ---: | ---: |
| All missed lessons | 31.62 | 640/640 (100.0%) | 248/248 |
| Latest missed lesson | 8.61 | 55/640 (8.6%) | 7/248 |
| Re-entry | 18.57 | 640/640 (100.0%) | 248/248 |

We enumerated all 255 nonempty subsets of lessons 1–8 with lesson 9 next. We gave each pattern equal weight, assumed no diagnostic passes and added the estimated lesson durations. Re-entry scheduled 13.05 fewer minutes on average than reviewing every absence, deferring work that can wait. The estimates exclude check time. The deferred work still matters later.

The reference list comes from tracing lesson 9 by hand through lessons 3 and 6 to 1, 2 and 5. Each of those five lessons occurs in 128 absence patterns. Coverage counts scheduled instances of those missing prerequisites across all patterns. Seven patterns have no required misses and count only toward mean time. Complete plans include every required miss in that pattern.

This checks consistency with one proposed map. It cannot validate the map, the estimated times, or learning. An independent teacher review and a fresh lesson 9 problem after catch-up would test those assumptions.

## Integration

Import `tracePath`, `nextCheck`, and `bestWarmup` from `src/engine/index.ts`. Sample inputs live in `src/engine/sample.ts`. The unit array must be in teaching order with prerequisites first. Pass IDs, not offsets.

- Ask `nextCheck(unit, missed, results, tomorrow)` until it returns null. Start with an empty object. Store true only when **both** the answer and the reason match. Store false for a failed or declined check. Null means checks are finished. The student may still have work.
- Call `tracePath(unit, missed, known, tomorrow)` with the IDs that passed. Study `tonight` in order. A pass prunes that branch only. An earlier skill needed through another branch stays. Show `skipped` separately from `canWait`. A null deadline means no later dependency in this unit.
- `bestWarmup(unit, students, tomorrow)` picks the most common outstanding lesson, breaking ties in teaching order. It returns null when nobody needs one.

Try [5, 6, 7, 8] before 9. A pass on 6 skips 5 and 6. A miss on 6 prompts 5. Missing both leaves 14 estimated minutes, with 7 due before 10 and 8 before 11. Change tomorrow to 10 and 7 moves into tonight's plan.
