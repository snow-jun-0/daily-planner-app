import { AppState } from 'react-native';
import { getWidgetInfo, requestWidgetUpdate, type WidgetInfo } from 'react-native-android-widget';

import { AndroidWidget } from '../widgets/android-widget';
import { WIDGET_NAMES, type WidgetName } from '../widgets/catalog';
import { buildScene } from '../widgets/scene';
import * as pomodoro from './pomodoro';
import { onStorageWrite } from './storage';
import { loadWidgetData, nextChangeAt, type WidgetData } from './widget-data';
import { getWidgetStyle } from './widget-style';
import { scheduleWidgetRefresh } from '../../modules/widget-refresh';

/** 놓인 위젯 하나를 그 위젯의 스타일·크기로 그린다 */
export async function renderWidget(info: WidgetInfo, data: WidgetData) {
  const style = await getWidgetStyle(info.widgetId);
  const scene = buildScene(
    info.widgetName as WidgetName,
    data,
    style === 'app' ? data.appTheme : style,
    info.width,
    info.height,
  );
  return <AndroidWidget scene={scene} />;
}

/** 홈 화면에 놓인 위젯을 모두 새로 그린다. 실패해도 앱 저장에는 영향이 없다. */
export async function syncWidgets(): Promise<void> {
  try {
    const placed = await Promise.all(WIDGET_NAMES.map((n) => getWidgetInfo(n)));
    const names = WIDGET_NAMES.filter((_, i) => placed[i].length > 0);
    if (!names.length) return;
    const data = await loadWidgetData();
    for (const widgetName of names)
      await requestWidgetUpdate({ widgetName, renderWidget: (info) => renderWidget(info, data) });
    scheduleWidgetRefresh(nextChangeAt(data));
  } catch (e) {
    if (__DEV__) console.warn('[widget]', e);
  }
}

/** 위젯에 보이는 데이터의 저장 키 */
const WATCHED = ['tasks:', 'events:', 'routines', 'timetable:', 'categories', 'dday:', 'settings:', 'pomodoro:settings'];

/** 앱이 켜져 있는 동안 기록·설정·타이머가 바뀌면 위젯도 따라 바꾼다 */
export function startWidgetSync(): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    void syncWidgets();
  };
  const later = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(flush, 700);
  };
  // 타이머는 매초 알리므로 위젯에 보이는 값이 바뀔 때만
  const timerKey = () => {
    const s = pomodoro.getState();
    return `${s.status}|${s.phase}|${s.focusSubject}|${s.endTime}`;
  };
  let last = timerKey();
  const offStorage = onStorageWrite((key) => {
    if (WATCHED.some((w) => key.startsWith(w))) later();
  });
  const offTimer = pomodoro.subscribe(() => {
    const k = timerKey();
    if (k === last) return;
    last = k;
    later();
  });
  const app = AppState.addEventListener('change', (s) => {
    if (s === 'background' && timer) flush();
  });
  later();
  return () => {
    if (timer) clearTimeout(timer);
    offStorage();
    offTimer();
    app.remove();
  };
}
