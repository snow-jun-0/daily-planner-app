// ---------- 구글 자동 백업: 기록이 바뀌면 알아서 내 드라이브에 저장 ----------

import { AppState } from 'react-native';

import { collectBackup, restoreBackup } from './backup';
import { isBackupKey, parseBackup, serializeBackup } from './backup-file';
import {
  fileNameFor,
  fingerprint,
  hasRecords,
  isForeign,
  latestOf,
  outdated,
  stampOf,
  type CloudFile,
} from './cloud-rules';
import { todayKey } from './date';
import * as drive from './drive';
import { getItem, onStorageWrite, removeItem, setItem } from './storage';

/** 이 기기에만 저장하고 백업에는 넣지 않는다 */
const KEY = 'cloud:state';
const DEVICE = 'cloud:device';

type Saved = {
  email: string;
  lastAt: number | null;
  /** 마지막으로 올린 내용의 지문 — 같으면 다시 올리지 않는다 */
  print: string | null;
  /** 가져왔거나 무시하기로 한 다른 기기 백업 */
  seen: string | null;
};
/** 이용자가 확인해야 저장이 다시 이어지는 상태 (인터넷 끊김처럼 저절로 풀리는 건 빼고) */
export const needsAttention = (s: CloudState) =>
  !!s.saved && (!!s.foreign || (!!s.error && !/인터넷/.test(s.error)));

export type CloudState = {
  loaded: boolean;
  saved: Saved | null;
  busy: boolean;
  error: string | null;
  /** 다른 폰이 올린 더 새로운 기록 — 어떻게 할지 이용자가 정해야 한다 */
  foreign: CloudFile | null;
};

let state: CloudState = { loaded: false, saved: null, busy: false, error: null, foreign: null };
const listeners = new Set<() => void>();

function set(patch: Partial<CloudState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
export const getCloudState = () => state;
export function subscribeCloud(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

async function save(saved: Saved | null) {
  set({ saved });
  if (saved) await setItem(KEY, saved);
  else await removeItem(KEY);
}

let loading: Promise<void> | null = null;
function load(): Promise<void> {
  return (loading ??= getItem<Saved>(KEY).then((saved) => set({ saved, loaded: true })));
}

async function deviceId(): Promise<string> {
  const old = await getItem<string>(DEVICE);
  if (old) return old;
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  await setItem(DEVICE, id);
  return id;
}

// 올리기·가져오기는 한 번에 하나씩
let chain: Promise<unknown> = Promise.resolve();
function queue<T>(job: () => Promise<T>): Promise<T> {
  const p = chain.then(job);
  chain = p.catch(() => {});
  return p;
}

function message(e: unknown): string {
  if (e instanceof Error) {
    if (/network request failed|failed to fetch|NETWORK_ERROR/i.test(e.message))
      return '인터넷에 연결되면 다시 저장할게요.';
    if (/DEVELOPER_ERROR/.test(e.message)) return '구글 연결 설정을 확인해야 해요. (DEVELOPER_ERROR)';
    return e.message;
  }
  return String(e);
}

/**
 * 바뀐 게 있으면 오늘 백업 파일에 올린다.
 * check: 바뀐 게 없어도 다른 폰의 새 기록이 있는지 본다 / force: 내용이 같아도 올린다
 */
function upload(mode: 'auto' | 'check' | 'force' = 'auto'): Promise<void> {
  return queue(async () => {
    const saved = state.saved;
    if (!saved) return;
    const data = await collectBackup();
    const print = fingerprint(data);
    const same = print === saved.print;
    if (mode === 'auto' && same && !state.error) return;
    set({ busy: true });
    try {
      const files = await drive.listFiles();
      const device = await deviceId();
      const latest = latestOf(files);
      if (isForeign(latest, device, saved.seen)) {
        set({ foreign: latest, error: null });
        return;
      }
      // 새 폰이나 초기화 직후처럼 기록이 비었을 땐 올리지 않는다 (남아 있는 백업 보호)
      if (!hasRecords(Object.keys(data))) return set({ error: null });
      if (mode !== 'force' && same) return set({ error: null, foreign: null });
      const name = fileNameFor(todayKey());
      const mine = files.find((f) => f.name === name && f.appProperties?.device === device);
      const done = await drive.writeFile({ id: mine?.id, name, device }, serializeBackup(data, new Date()));
      await save({ ...saved, lastAt: Date.now(), print });
      set({ error: null, foreign: null });
      for (const f of outdated([done, ...files.filter((x) => x.id !== done.id)]))
        await drive.deleteFile(f.id).catch(() => {});
    } catch (e) {
      set({ error: message(e) });
    } finally {
      set({ busy: false });
    }
  });
}

/** 구글 계정을 연결하고 바로 첫 저장. 취소하면 false */
export async function connectCloud(): Promise<boolean> {
  await load();
  set({ busy: true });
  try {
    const email = await drive.signIn();
    if (!email) return false;
    await save({ email, lastAt: null, print: null, seen: null });
  } catch (e) {
    throw new Error(message(e));
  } finally {
    set({ busy: false });
  }
  await upload('force');
  return true;
}

/** 연결 끊기. wipe면 드라이브의 백업도 지운다 */
export function disconnectCloud(wipe: boolean): Promise<void> {
  return queue(async () => {
    if (wipe) for (const f of await drive.listFiles()) await drive.deleteFile(f.id);
    await drive.signOut().catch(() => {});
    await save(null);
    set({ error: null, foreign: null });
  });
}

export const saveNow = () => upload('force');

/** 다른 폰 기록을 가져오지 않고 이 폰 기록으로 계속 저장한다 (그 백업 파일은 그대로 남는다) */
export async function keepThisDevice(): Promise<void> {
  const { foreign, saved } = state;
  if (!foreign || !saved) return;
  await save({ ...saved, seen: stampOf(foreign) });
  set({ foreign: null });
  await upload('force');
}

/** 드라이브에 남은 백업들, 최신순 */
export async function listCloudBackups(): Promise<CloudFile[]> {
  const files = await queue(() => drive.listFiles());
  return files.sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime));
}

/** 드라이브 백업으로 이 기기 기록을 바꾸고 앱을 다시 켠다 */
export function restoreCloud(file: CloudFile): Promise<void> {
  return queue(async () => {
    const data = parseBackup(await drive.readFile(file.id));
    // 지금 드라이브에 있는 가장 새 백업까지는 '확인한 것'으로 — 복원 뒤 자동 저장이 다시 묻지 않게
    const latest = latestOf(await drive.listFiles()) ?? file;
    if (state.saved) await save({ ...state.saved, print: null, seen: stampOf(latest) });
    await restoreBackup(data);
  });
}

/** 앱이 켜져 있는 동안 기록이 바뀌면 잠시 뒤 자동 저장, 화면을 나가면 바로 저장 */
export function startCloudSync(): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const later = (ms: number) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      void upload();
    }, ms);
  };
  void load().then(() => {
    if (state.saved) timer = setTimeout(() => ((timer = null), void upload('check')), 3_000);
  });
  const offWrite = onStorageWrite((key) => {
    if (state.saved && isBackupKey(key)) later(20_000);
  });
  const app = AppState.addEventListener('change', (s) => {
    if (!state.saved) return;
    if (s === 'background' && timer) later(0);
    // 위젯에서 체크한 것, 지난번에 실패한 것까지 챙긴다
    if (s === 'active') later(4_000);
  });
  return () => {
    if (timer) clearTimeout(timer);
    offWrite();
    app.remove();
  };
}
