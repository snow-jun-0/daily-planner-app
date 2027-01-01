/** 위젯 목록. 이름은 app.json의 widgets[].name과 같아야 한다. w·h는 시안 크기(dp) */
export const WIDGETS = {
  Timetable: { label: '주간 시간표', desc: '매주 반복되는 수업·알바·할 일', size: '4×4', w: 328, h: 396 },
  WeekPlan: { label: '주간 공부 계획', desc: '이번 주에 언제 무엇을 했는지', size: '4×4', w: 328, h: 328 },
  DayGrid: { label: '하루 격자', desc: '오늘 전체와 지금·다음 계획', size: '4×4', w: 328, h: 328 },
  NowGrid: { label: '지금 격자', desc: '지금 시간대와 집중 시작 버튼', size: '4×2', w: 328, h: 156 },
  Grass: { label: '집중 잔디밭', desc: '집중한 날일수록 진하게', size: '4×2', w: 328, h: 156 },
  NextEvent: { label: '다음 일정', desc: '바로 다음 일정 한 줄', size: '4×1', w: 328, h: 72 },
  FocusTime: { label: '집중 시간', desc: '오늘 목표까지 얼마나 왔는지', size: '2×2', w: 156, h: 156 },
  NowClass: { label: '지금 일정', desc: '지금 하는 것과 끝나는 시각', size: '2×2', w: 156, h: 156 },
  Todo: { label: '할 일', desc: '눌러서 바로 체크', size: '2×2', w: 156, h: 156 },
  DDay: { label: 'D-Day', desc: '가장 가까운 D-Day', size: '2×2', w: 156, h: 156 },
  Streak: { label: '연속 기록', desc: '며칠째 이어 가는 중인지', size: '2×2', w: 156, h: 156 },
  Timer: { label: '집중 타이머', desc: '바로 집중 시작·멈추기', size: '2×2', w: 156, h: 156 },
} as const;

export type WidgetName = keyof typeof WIDGETS;
export const WIDGET_NAMES = Object.keys(WIDGETS) as WidgetName[];
