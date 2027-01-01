// 주간 시간표 계산 검증: node --experimental-strip-types --no-warnings scripts/routine.check.mjs
import assert from 'node:assert/strict';

import { blocksForDay, boardRange, fmtClock } from '../src/lib/routine-layout.ts';

const r = (id, ...slots) => ({ id, title: id, color: 0, slots: slots.map(([days, start, end]) => ({ days, start, end })) });
const pos = (list, day) => blocksForDay(list, day).map((b) => [b.routine.id, b.col, b.cols]);

const os = r('os', [[0, 2], 540, 630], [[4], 780, 840]);
assert.deepEqual(pos([os], 0), [['os', 0, 1]]);
assert.deepEqual(pos([os], 1), []);
assert.equal(blocksForDay([os], 4)[0].start, 780);

// 맞닿으면 겹침이 아니다
assert.deepEqual(pos([r('a', [[0], 540, 600]), r('b', [[0], 600, 660])], 0), [['a', 0, 1], ['b', 0, 1]]);
// 겹치면 나란히, 다음 묶음은 다시 한 칸
assert.deepEqual(
  pos([r('a', [[0], 540, 660]), r('b', [[0], 600, 720]), r('c', [[0], 660, 700]), r('d', [[0], 720, 780])], 0),
  [['a', 0, 2], ['b', 1, 2], ['c', 0, 2], ['d', 0, 1]],
);

assert.deepEqual(boardRange([]), { from: 9, to: 18, days: 5 });
assert.deepEqual(boardRange([os]), { from: 9, to: 18, days: 5 });
assert.deepEqual(boardRange([r('alba', [[5], 1320, 1560])]), { from: 9, to: 26, days: 6 });
assert.deepEqual(boardRange([r('run', [[6], 390, 450])]), { from: 6, to: 15, days: 7 });
assert.equal(fmtClock(1500), '01:00');
console.log('routine ok');
