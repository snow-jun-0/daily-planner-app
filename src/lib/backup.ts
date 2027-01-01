// ---------- 데이터 백업/복원 (AsyncStorage ↔ 백업 파일) ----------
// 구글 자동 백업(cloud-backup.ts)과 같은 형식. 계정 없이도 백업 파일을 공유 시트로 내보내고(드라이브·카톡·내 파일 등) 골라서 불러온다.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { reloadAppAsync } from 'expo';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { isBackupKey, parseBackup, serializeBackup, type BackupData } from './backup-file';
import { todayKey } from './date';
import { cancelDailyReflection, scheduleDailyReflection } from './notify';
import { getNotifyDaily, getPrefs } from './settings';
import { getItem, setItem } from './storage';
import { syncWidgets } from './widget-sync';

const LAST_AT_KEY = 'backup:lastAt';

async function collectKeys(): Promise<string[]> {
  return (await AsyncStorage.getAllKeys()).filter(isBackupKey);
}

/** 백업에 담을 이 기기의 모든 기록 */
export async function collectBackup(): Promise<BackupData> {
  const data: BackupData = {};
  for (const [k, v] of await AsyncStorage.multiGet(await collectKeys())) if (v != null) data[k] = v;
  return data;
}

/** 백업 파일을 만들어 공유 시트를 연다. 실제로 저장했는지는 OS가 알려주지 않는다. */
export async function exportBackup(): Promise<void> {
  const data = await collectBackup();
  const file = new File(Paths.cache, `daily-planner-backup-${todayKey()}.json`);
  file.create({ overwrite: true });
  file.write(serializeBackup(data, new Date()));
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: '백업 파일 저장',
  });
  await setItem(LAST_AT_KEY, Date.now());
}

/** 백업 파일을 고른다. 취소하면 null, 올바른 백업이 아니면 throw. */
export async function pickBackup(): Promise<BackupData | null> {
  // 파일 앱마다 .json의 MIME이 달라(text/plain, octet-stream 등) 형식은 내용으로 검사한다
  const picked = await File.pickFileAsync({ mimeTypes: '*/*' });
  if (picked.canceled) return null;
  return parseBackup(await picked.result.text());
}

/** 이 기기의 기록을 백업으로 교체하고 앱을 다시 켠다 (화면에 남은 옛 기록이 덮어쓰지 않도록). */
export async function restoreBackup(data: BackupData): Promise<void> {
  const before = await collectKeys();
  // 먼저 쓰고 나중에 지워야 중간에 실패해도 기록이 사라지지 않는다
  await AsyncStorage.multiSet(Object.entries(data));
  const extra = before.filter((k) => !(k in data));
  if (extra.length) await AsyncStorage.multiRemove(extra);
  await syncWidgets();
  // 예약 알림은 기기에 걸려 있어 백업에 없다 — 복원한 설정대로 다시 건다
  if (await getNotifyDaily()) await scheduleDailyReflection((await getPrefs()).dailyHour).catch(() => {});
  else await cancelDailyReflection().catch(() => {});
  await reloadAppAsync('백업 복원');
}

/** 마지막으로 백업 파일을 만든 시각(epoch ms) — 백업 대상 키가 아님 */
export async function getLastBackupAt(): Promise<number | null> {
  return getItem<number>(LAST_AT_KEY);
}

/** 백업 항목별 개수 (설정 화면 표시용) */
export async function backupCounts(): Promise<Record<string, number>> {
  const keys = await collectKeys();
  const pairs = await AsyncStorage.multiGet(keys);
  const count = (pfx: string) =>
    pairs
      .filter(([k]) => k.startsWith(pfx))
      .reduce((n, [, v]) => {
        try {
          const parsed = JSON.parse(v ?? 'null');
          return n + (Array.isArray(parsed) ? parsed.length : parsed ? 1 : 0);
        } catch {
          return n;
        }
      }, 0);
  return {
    tasks: count('tasks:'),
    events: count('events:'),
    memos: count('memo:'),
    ddays: count('dday:list'),
    timetableDays: keys.filter((k) => k.startsWith('timetable:')).length,
  };
}
