import { THEME_IDS, type AppThemeId } from '@/constants/theme';

import { getItem, removeItem, setItem } from './storage';

/** 'app' = 앱 테마 따라가기 */
export type WidgetStyle = AppThemeId | 'app';

const styleKey = (widgetId: number) => `widget:style:${widgetId}`;
/** 앱에서 '홈 화면에 추가'를 눌렀을 때 고른 스타일 — 위젯이 놓이면 그 위젯 것이 된다 */
const pendingKey = (name: string) => `widget:pending:${name}`;

const valid = (v: WidgetStyle | null): WidgetStyle =>
  v && (THEME_IDS as string[]).includes(v) ? v : 'app';

export async function getWidgetStyle(widgetId: number): Promise<WidgetStyle> {
  return valid(await getItem<WidgetStyle>(styleKey(widgetId)));
}
export async function setWidgetStyle(widgetId: number, style: WidgetStyle): Promise<void> {
  await setItem(styleKey(widgetId), style);
}
export async function removeWidgetStyle(widgetId: number): Promise<void> {
  await removeItem(styleKey(widgetId));
}

export async function setPendingStyle(name: string, style: WidgetStyle): Promise<void> {
  await setItem(pendingKey(name), style);
}
/** 새로 놓인 위젯에 미리 고른 스타일을 붙인다 */
export async function claimPendingStyle(name: string, widgetId: number): Promise<void> {
  const style = await getItem<WidgetStyle>(pendingKey(name));
  if (!style) return;
  await setWidgetStyle(widgetId, style);
  await removeItem(pendingKey(name));
}
