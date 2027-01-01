// 백업 파일 형식 검증: node --experimental-strip-types --no-warnings scripts/backup-file.check.mjs
import assert from 'node:assert/strict';

import { isBackupKey, parseBackup, serializeBackup } from '../src/lib/backup-file.ts';

const data = {
  'tasks:2027-01-01': '[{"id":"1","text":"할 일 \\"따옴표\\"","done":false}]',
  'badges:earned': '{"first":"2027-01-01"}',
  categories: '[]',
};
const text = serializeBackup(data, new Date(0));
assert.deepEqual(parseBackup(text), data); // 왕복

assert.equal(isBackupKey('categories'), true);
assert.equal(isBackupKey('categories-old'), false);
assert.equal(isBackupKey('backup:lastAt'), false);
assert.equal(isBackupKey('sb-xxx-auth-token'), false);

const make = (patch) => JSON.stringify({ ...JSON.parse(text), ...patch });
assert.throws(() => parseBackup('not json'), /손상/);
assert.throws(() => parseBackup('null'), /백업 파일이 아니/);
assert.throws(() => parseBackup('{}'), /백업 파일이 아니/);
assert.throws(() => parseBackup(make({ version: 2 })), /업데이트/);
assert.throws(() => parseBackup(make({ data: [] })), /손상/);
assert.throws(() => parseBackup(make({ data: {} })), /기록이 없어요/);
assert.throws(() => parseBackup(make({ data: { 'tasks:a': 1 } })), /손상/);
assert.throws(() => parseBackup(make({ data: { 'tasks:a': '{broken' } })), /손상/);
// 모르는 키는 버린다
assert.deepEqual(parseBackup(make({ data: { ...data, evil: '1' } })), data);

console.log('backup-file: ok');
