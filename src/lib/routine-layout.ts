// ---------- 주간 시간표 계산 (순수 함수 — scripts/routine.check.mjs로 검증) ----------

/** 요일마다 반복되는 시간. 분은 그날 자정 기준이고, 새벽은 1440을 넘겨 적는다 (다음 날 01:00 = 1500) */
export type RoutineSlot = {
  /** 월요일=0 */
  days: number[];
  start: number;
  end: number;
};

/** 수업·알바·운동·할 일처럼 매주 반복되는 것 */
export type Routine = {
  id: string;
  title: string;
  /** 장소나 짧은 메모 */
  place?: string;
  /** 팔레트 자리(0~7) — 실제 색은 앱 테마가 정한다 */
  color: number;
  slots: RoutineSlot[];
};

/** 플래너 하루(06:00~익일 02:00)와 같은 범위 */
export const DAY_START = 6 * 60;
export const DAY_END = 26 * 60;

export type RoutineBlock = {
  key: string;
  routine: Routine;
  start: number;
  end: number;
  /** 겹치는 시간끼리 나란히 놓을 때의 자리 */
  col: number;
  cols: number;
};

/** 그 요일의 블록들 — 시작 시간순, 겹치면 나란히 */
export function blocksForDay(routines: Routine[], day: number): RoutineBlock[] {
  const blocks: RoutineBlock[] = routines
    .flatMap((routine) =>
      routine.slots
        .map((s, i) => ({ key: `${routine.id}-${i}`, routine, ...s, col: 0, cols: 1 }))
        .filter((s) => s.days.includes(day)),
    )
    .map(({ key, routine, start, end, col, cols }) => ({ key, routine, start, end, col, cols }))
    .sort((a, b) => a.start - b.start || b.end - a.end);

  let group: RoutineBlock[] = [];
  let groupEnd = -1;
  const close = () => {
    const cols = Math.max(0, ...group.map((b) => b.col)) + 1;
    for (const b of group) b.cols = cols;
    group = [];
  };
  for (const b of blocks) {
    if (b.start >= groupEnd) close();
    while (group.some((o) => o.col === b.col && o.end > b.start)) b.col++;
    group.push(b);
    groupEnd = Math.max(group.length === 1 ? -1 : groupEnd, b.end);
  }
  close();
  return blocks;
}

/** 표에 그릴 시간(시)과 요일 수. 비어 있으면 평일 9~18시, 주말은 쓸 때만 */
export function boardRange(routines: Routine[]): { from: number; to: number; days: number } {
  const slots = routines.flatMap((r) => r.slots);
  if (!slots.length) return { from: 9, to: 18, days: 5 };
  const from = Math.min(9, Math.floor(Math.min(...slots.map((s) => s.start)) / 60));
  const to = Math.max(from + 9, Math.ceil(Math.max(...slots.map((s) => s.end)) / 60));
  return { from, to, days: Math.max(5, ...slots.flatMap((s) => s.days.map((d) => d + 1))) };
}

/** 1500 → "01:00" */
export function fmtClock(min: number): string {
  const m = min % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
