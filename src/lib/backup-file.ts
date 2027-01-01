// ---------- 백업 파일 형식 (순수 함수 — scripts/backup-file.check.mjs로 검증) ----------

/** 백업에 담는 AsyncStorage 키. 접두어(':'로 끝남)이거나 정확히 일치하는 키 */
const BACKUP_KEYS = [
  'tasks:',
  'events:',
  'memo:',
  'dday:',
  'stats:',
  'pomodoro:',
  'settings:',
  'timetable:',
  'badges:',
  'categories',
  'templates',
  'routines',
];

const APP_ID = 'com.snowjun.dailyplanner';
const FORMAT_VERSION = 1;

export type BackupData = Record<string, string>;

export function isBackupKey(key: string): boolean {
  return BACKUP_KEYS.some((k) => (k.endsWith(':') ? key.startsWith(k) : key === k));
}

export function serializeBackup(data: BackupData, now: Date): string {
  return JSON.stringify({
    app: APP_ID,
    version: FORMAT_VERSION,
    createdAt: now.toISOString(),
    data,
  });
}

/** 파일 내용을 검사해 데이터만 꺼낸다. 이 앱의 백업이 아니거나 손상됐으면 이유를 담아 throw. */
export function parseBackup(text: string): BackupData {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error('백업 파일이 아니거나 손상된 파일이에요.');
  }
  const f = file as { app?: unknown; version?: unknown; data?: unknown } | null;
  if (!f || typeof f !== 'object' || f.app !== APP_ID)
    throw new Error('데일리 플래너 백업 파일이 아니에요.');
  if (typeof f.version !== 'number' || f.version > FORMAT_VERSION)
    throw new Error('더 새로운 버전의 앱에서 만든 백업이에요. 앱을 업데이트해 주세요.');
  if (!f.data || typeof f.data !== 'object' || Array.isArray(f.data))
    throw new Error('백업 파일이 손상됐어요.');

  const out: BackupData = {};
  for (const [key, value] of Object.entries(f.data)) {
    if (!isBackupKey(key)) continue;
    if (typeof value !== 'string') throw new Error('백업 파일이 손상됐어요.');
    try {
      JSON.parse(value);
    } catch {
      throw new Error('백업 파일이 손상됐어요.');
    }
    out[key] = value;
  }
  // 빈 백업으로 기존 기록을 모두 지우는 일을 막는다
  if (Object.keys(out).length === 0) throw new Error('백업 파일에 기록이 없어요.');
  return out;
}
