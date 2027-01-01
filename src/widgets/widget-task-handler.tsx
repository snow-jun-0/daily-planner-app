import type { WidgetTaskHandlerProps } from 'react-native-android-widget';

import * as pomodoro from '../lib/pomodoro';
import { loadTasks, saveTasks } from '../lib/tasks';
import { loadWidgetData, nextChangeAt } from '../lib/widget-data';
import { claimPendingStyle, removeWidgetStyle } from '../lib/widget-style';
import { renderWidget, syncWidgets } from '../lib/widget-sync';
import { WIDGETS } from './catalog';
import { scheduleWidgetRefresh } from '../../modules/widget-refresh';

/** 앱이 꺼져 있어도 불리는 위젯 처리 (추가·새로고침·크기 변경·누르기) */
export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  const { widgetInfo, widgetAction } = props;
  if (!(widgetInfo.widgetName in WIDGETS)) return;

  switch (widgetAction) {
    case 'WIDGET_ADDED':
      await claimPendingStyle(widgetInfo.widgetName, widgetInfo.widgetId);
    // 이어서 그린다
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED': {
      const data = await loadWidgetData();
      props.renderWidget(await renderWidget(widgetInfo, data));
      scheduleWidgetRefresh(nextChangeAt(data));
      break;
    }
    case 'WIDGET_DELETED':
      await removeWidgetStyle(widgetInfo.widgetId);
      break;
    case 'WIDGET_CLICK':
      await handleClick(props.clickAction, props.clickActionData ?? {});
      break;
  }
}

async function handleClick(action: string | undefined, data: Record<string, unknown>) {
  if (action === 'TOGGLE_TASK') {
    const dateKey = String(data.dateKey);
    const tasks = await loadTasks(dateKey);
    await saveTasks(
      dateKey,
      tasks.map((t) => (t.id === data.id ? { ...t, done: !t.done } : t)),
    );
  } else if (action === 'STOP_FOCUS') {
    pomodoro.reset();
  } else return;
  await syncWidgets();
}
