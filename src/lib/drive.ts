// ---------- 구글 로그인 + 드라이브 앱 전용 공간(appDataFolder) ----------
// 이 앱이 만든 숨은 폴더에만 접근한다. 이용자의 다른 드라이브 파일은 볼 수 없다.

import { GoogleSignin } from '@react-native-google-signin/google-signin';

import type { CloudFile } from './cloud-rules';

GoogleSignin.configure({ scopes: ['https://www.googleapis.com/auth/drive.appdata'] });

const API = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const FIELDS = 'id,name,modifiedTime,appProperties';

/** 구글 계정을 고르고 저장 권한을 받는다. 취소하면 null, 성공하면 이메일 */
export async function signIn(): Promise<string | null> {
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const res = await GoogleSignin.signIn();
  return res.type === 'success' ? res.data.user.email : null;
}

export async function signOut(): Promise<void> {
  await GoogleSignin.signOut();
}

/** 로그인이 풀려 다시 연결해야 할 때 */
export class NeedSignIn extends Error {
  constructor() {
    super('구글 연결이 풀렸어요. 다시 연결해 주세요.');
  }
}

async function token(): Promise<string> {
  if (!GoogleSignin.getCurrentUser()) {
    const res = await GoogleSignin.signInSilently();
    if (res.type !== 'success') throw new NeedSignIn();
  }
  return (await GoogleSignin.getTokens()).accessToken;
}

async function call(url: string, init: RequestInit = {}): Promise<Response> {
  for (let retry = 0; ; retry++) {
    const t = await token();
    const res = await fetch(url, {
      ...init,
      headers: { ...init.headers, Authorization: `Bearer ${t}` },
    });
    if (res.ok) return res;
    // 저장돼 있던 토큰이 만료됐으면 버리고 한 번만 다시
    if (res.status === 401 && retry === 0) {
      await GoogleSignin.clearCachedAccessToken(t);
      continue;
    }
    const body = await res.text();
    if (res.status === 401) throw new NeedSignIn();
    if (/insufficient/i.test(body))
      throw new Error('드라이브 저장 권한이 필요해요. 연결을 끊고 다시 연결할 때 권한을 체크해 주세요.');
    if (/storageQuotaExceeded/.test(body)) throw new Error('구글 드라이브 용량이 가득 찼어요.');
    throw new Error(`구글 드라이브에 저장하지 못했어요. (${res.status})`);
  }
}

export async function listFiles(): Promise<CloudFile[]> {
  const q = `spaces=appDataFolder&pageSize=100&fields=${encodeURIComponent(`files(${FIELDS})`)}`;
  return ((await (await call(`${API}?${q}`)).json()) as { files: CloudFile[] }).files;
}

export async function readFile(id: string): Promise<string> {
  return (await call(`${API}/${id}?alt=media`)).text();
}

export async function deleteFile(id: string): Promise<void> {
  await call(`${API}/${id}`, { method: 'DELETE' });
}

/** id가 있으면 그 파일을 바꾸고, 없으면 새로 만든다 */
export async function writeFile(
  file: { id?: string; name: string; device: string },
  content: string,
): Promise<CloudFile> {
  const meta = {
    appProperties: { device: file.device },
    ...(file.id ? {} : { name: file.name, parents: ['appDataFolder'] }),
  };
  const edge = `dp-${Date.now()}`;
  const part = (body: string) => `--${edge}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${body}\r\n`;
  const res = await call(
    `${UPLOAD}${file.id ? `/${file.id}` : ''}?uploadType=multipart&fields=${encodeURIComponent(FIELDS)}`,
    {
      method: file.id ? 'PATCH' : 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${edge}` },
      body: `${part(JSON.stringify(meta))}${part(content)}--${edge}--`,
    },
  );
  return res.json() as Promise<CloudFile>;
}
