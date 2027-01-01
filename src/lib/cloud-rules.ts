// ---------- 구글 드라이브 백업 규칙 (순수 함수 — scripts/cloud-rules.check.mjs로 검증) ----------

/** 드라이브 앱 전용 공간의 백업 파일. 하루에 하나씩 만든다 */
export type CloudFile = {
  id: string;
  name: string;
  /** ISO 시각 */
  modifiedTime: string;
  /** 어느 기기가 올렸는지 */
  appProperties?: { device?: string };
};

/** 실수로 지우거나 덮어써도 되돌릴 수 있게 남겨 두는 날 수 */
export const KEEP_DAYS = 7;

export const fileNameFor = (dateKey: string) => `daily-planner-${dateKey}.json`;

const byNewest = (files: CloudFile[]) =>
  [...files].sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime));

export function latestOf(files: CloudFile[]): CloudFile | null {
  return byNewest(files)[0] ?? null;
}

/** 파일의 '그 순간' 표시 — 다른 기기가 다시 올리면 달라진다 */
export const stampOf = (f: CloudFile) => `${f.id}|${f.modifiedTime}`;

/**
 * 가장 최근 백업이 이 기기가 모르는 기록인가 (다른 폰이 올렸고, 아직 가져오거나 무시하기로 하지 않음).
 * 그렇다면 자동 저장이 그 기록을 덮으면 안 된다.
 */
export function isForeign(latest: CloudFile | null, device: string, seen: string | null): boolean {
  return !!latest && latest.appProperties?.device !== device && stampOf(latest) !== seen;
}

/** 오래된 백업 (최근 KEEP_DAYS개 밖) */
export function outdated(files: CloudFile[]): CloudFile[] {
  return byNewest(files).slice(KEEP_DAYS);
}

/** 지킬 만한 기록이 있는 백업인가 — 설정만 있는 새 폰이 옛 백업을 덮지 않게 */
export function hasRecords(keys: string[]): boolean {
  return keys.some((k) => /^(tasks|events|memo|timetable|dday):/.test(k) || k === 'routines');
}

/** 내용이 바뀌었는지 비교하는 짧은 지문 */
export function fingerprint(data: Record<string, string>): string {
  let h = 5381;
  let n = 0;
  for (const k of Object.keys(data).sort())
    for (const ch of `${k}\n${data[k]}\n`) {
      h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
      n++;
    }
  return `${n}-${h.toString(36)}`;
}
