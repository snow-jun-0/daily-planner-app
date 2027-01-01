import { Appearance } from 'react-native';

import type { AppThemeId } from '@/constants/theme';

import { addDays, formatMonthDay, streakOf, weekKeys } from './date';
import { getDDayCount, loadVisibleDDays } from './dday';
import { loadEvents, type EventColor } from './events';
import * as pomodoro from './pomodoro';
import { blocksForDay, DAY_END, type Routine } from './routine-layout';
import { loadRoutines } from './routines';
import { getAppFontStored, getAppThemeStored, getPrefs, type FontPref } from './settings';
import { getKeysWithPrefix } from './storage';
import { loadTasks, type Task } from './tasks';
import {
  achievementRate,
  CELL_MIN,
  loadCategories,
  loadTimetable,
  START_HOUR,
  timetableDateKey,
  totalActualMin,
  type Category,
  type Cell,
} from './timetable';

/** 시간표 항목(팔레트 자리)과 그날 일정(EventColor)을 시간순으로 합친 것 */
export type AgendaItem = {
  title: string;
  place?: string;
  start: number;
  end: number;
  color: number | EventColor;
};

/** 위젯들이 함께 쓰는 '지금 이 순간' 데이터 */
export type WidgetData = {
  dateKey: string;
  /** "1월 6일" */
  title: string;
  /** 월요일=0 */
  weekday: number;
  /** 그날 자정 기준 분. 새벽(00~05시)은 1440을 넘긴다 */
  nowMin: number;
  appTheme: AppThemeId;
  fontPref: FontPref;
  cats: Category[];
  day: Cell[];
  /** 오늘 계획 달성률(%) */
  rate: number;
  /** 월~일 */
  week: Cell[][];
  tasks: Task[];
  routines: Routine[];
  agenda: AgendaItem[];
  dday: { title: string; count: string; left: number; date: string } | null;
  streak: number;
  /** history[n] = n일 전에 집중한 분 */
  history: number[];
  goalMin: number;
  focus: { subject: string; end: string; endMs: number } | null;
  focusMinutes: number;
};

const TT = 'timetable:';
const HISTORY_DAYS = 7 * 40;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export async function loadWidgetData(now = new Date()): Promise<WidgetData> {
  await pomodoro.ensureInitialized();
  const dateKey = timetableDateKey(now);
  const [y, m, d] = dateKey.split('-').map(Number);
  const weekday = (new Date(y, m - 1, d).getDay() + 6) % 7;
  const clock = now.getHours() * 60 + now.getMinutes();

  const [keys, tasks, events, routines, ddays, cats, prefs, storedTheme, fontPref] =
    await Promise.all([
      getKeysWithPrefix(TT),
      loadTasks(dateKey),
      loadEvents(dateKey),
      loadRoutines(),
      loadVisibleDDays(),
      loadCategories(),
      getPrefs(),
      getAppThemeStored(),
      getAppFontStored(),
    ]);
  const dates = keys.map((k) => k.slice(TT.length));
  const days = new Map(
    await Promise.all(dates.map(async (k) => [k, await loadTimetable(k)] as const)),
  );
  const minutes = (k: string) => {
    const t = days.get(k);
    return t ? totalActualMin(t) : 0;
  };
  const today = days.get(dateKey) ?? (await loadTimetable(dateKey));

  const st = pomodoro.getState();
  const running = st.status === 'running' && st.phase === 'focus' && st.endTime != null;
  const next = [...ddays].sort((a, b) => a.date.localeCompare(b.date))[0];

  return {
    dateKey,
    title: formatMonthDay(dateKey),
    weekday,
    nowMin: clock < START_HOUR * 60 ? clock + 1440 : clock,
    appTheme: storedTheme ?? (Appearance.getColorScheme() === 'dark' ? 'dark' : 'clean'),
    fontPref,
    cats,
    day: today.cells,
    rate: Math.round(achievementRate(today) * 100),
    week: weekKeys(dateKey).map((k) => days.get(k)?.cells ?? []),
    tasks,
    routines,
    agenda: [
      ...blocksForDay(routines, weekday).map((b) => ({
        title: b.routine.title,
        place: b.routine.place,
        start: b.start,
        end: b.end,
        color: b.routine.color,
      })),
      ...events.map((e) => {
        const start = e.start < START_HOUR * 60 ? e.start + 1440 : e.start;
        return {
          title: e.title,
          place: e.memo?.split('\n')[0],
          start,
          end: e.end <= e.start || e.end < START_HOUR * 60 ? Math.min(DAY_END, e.end + 1440) : e.end,
          color: e.color,
        };
      }),
    ].sort((a, b) => a.start - b.start),
    dday: next ? ddayInfo(next.title, next.date) : null,
    streak: streakOf(new Set(dates.filter((k) => minutes(k) > 0)), dateKey).current,
    history: Array.from({ length: HISTORY_DAYS }, (_, i) => minutes(addDays(dateKey, -i))),
    goalMin: (prefs.goalHours[weekday] ?? 0) * 60,
    focus: running
      ? {
          subject: st.focusSubject,
          endMs: st.endTime!,
          end: new Date(st.endTime!).toTimeString().slice(0, 5),
        }
      : null,
    focusMinutes: st.settings.focusMinutes,
  };
}

function ddayInfo(title: string, date: string) {
  const [y, m, d] = date.split('-').map(Number);
  const count = getDDayCount(date);
  return {
    title,
    count,
    left: count === 'D-DAY' ? 0 : Number(count.slice(2)),
    date: `${m}월 ${d}일 ${WEEKDAYS[new Date(y, m - 1, d).getDay()]}요일`,
  };
}

/** 위젯 내용이 다음으로 바뀌는 시각(ms): 일정·계획 경계, 정각, 집중 종료, 새 하루 */
export function nextChangeAt(d: WidgetData, now = Date.now()): number {
  const marks = [
    (Math.floor(d.nowMin / 60) + 1) * 60,
    (START_HOUR + 24) * 60,
    ...d.agenda.flatMap((a) => [a.start, a.end]),
  ];
  d.day.forEach((c, i) => {
    if (i && c.planned !== d.day[i - 1].planned) marks.push(START_HOUR * 60 + i * CELL_MIN);
  });
  const next = Math.min(...marks.filter((m) => m > d.nowMin));
  const minuteStart = Math.floor(now / 60_000) * 60_000;
  const at = minuteStart + (next - d.nowMin) * 60_000;
  return d.focus && d.focus.endMs > now ? Math.min(at, d.focus.endMs) : at;
}
