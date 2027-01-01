// 구글 드라이브 백업 규칙 검증: node --experimental-strip-types --no-warnings scripts/cloud-rules.check.mjs
import assert from 'node:assert/strict';

import { fingerprint, hasRecords, isForeign, latestOf, outdated, stampOf } from '../src/lib/cloud-rules.ts';

const f = (id, day, device) => ({
  id,
  name: id,
  modifiedTime: `2027-01-${String(day).padStart(2, '0')}T10:00:00.000Z`,
  appProperties: { device },
});

assert.equal(latestOf([]), null);
assert.equal(latestOf([f('a', 1, 'x'), f('b', 3, 'x'), f('c', 2, 'x')]).id, 'b');

// 내가 올린 건 덮어써도 되고, 다른 폰이 올린 건 확인 전까지 안 된다
assert.equal(isForeign(null, 'me', null), false);
assert.equal(isForeign(f('a', 1, 'me'), 'me', null), false);
assert.equal(isForeign(f('a', 1, 'other'), 'me', null), true);
assert.equal(isForeign(f('a', 1, 'other'), 'me', stampOf(f('a', 1, 'other'))), false);
// 확인한 뒤 그 폰이 또 올리면 다시 물어본다
assert.equal(isForeign(f('a', 2, 'other'), 'me', stampOf(f('a', 1, 'other'))), true);

const ten = Array.from({ length: 10 }, (_, i) => f(`d${i + 1}`, i + 1, 'me'));
assert.deepEqual(outdated(ten).map((x) => x.id), ['d3', 'd2', 'd1']);

assert.equal(hasRecords(['settings:appTheme', 'categories']), false);
assert.equal(hasRecords(['settings:appTheme', 'tasks:2027-01-01']), true);

assert.equal(fingerprint({ a: '1', b: '2' }), fingerprint({ b: '2', a: '1' }));
assert.notEqual(fingerprint({ a: '1' }), fingerprint({ a: '2' }));
console.log('cloud-rules ok');
