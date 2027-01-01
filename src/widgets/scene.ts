/**
 * 위젯 그림 — 피그마 "🧩 위젯 시안"의 좌표를 그대로 옮긴 순수 계산.
 * 결과(도형 SVG + 글자 상자 + 누르는 영역)를 홈 화면 위젯과 앱 안 미리보기가 똑같이 그린다.
 */
import { THEMES, type AppThemeId } from '@/constants/theme';
import { blocksForDay, boardRange, fmtClock } from '@/lib/routine-layout';
import {
  CELL_MIN,
  COLS,
  FOCUS_CATEGORY,
  PALETTES,
  recolorCategories,
  ROWS,
  START_HOUR,
  THEME_PALETTE,
  type Cell,
} from '@/lib/timetable';
import type { AgendaItem, WidgetData } from '@/lib/widget-data';

import { WIDGETS, type WidgetName } from './catalog';

export type SceneText = {
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  size: number;
  color: string;
  font: 'sans' | 'serif' | 'hand';
  bold: boolean;
  align: 'left' | 'center' | 'right';
  lines: number;
  /** true면 위쪽에 붙이고, 아니면 상자 가운데에 놓는다 */
  top: boolean;
};
export type SceneAction =
  | { type: 'open'; path: string }
  | { type: 'task'; dateKey: string; id: string }
  | { type: 'stop' };
export type SceneHit = { x: number; y: number; w: number; h: number; label: string; action: SceneAction };
export type Scene = { w: number; h: number; svg: string; texts: SceneText[]; hits: SceneHit[] };

type Paint = readonly [hex: string, opacity: number];
type Look = {
  bg: Paint;
  border: string;
  borderW: number;
  ink: string;
  sub: string;
  line: Paint;
  today: Paint;
  empty: Paint;
  /** 계획만 한 칸의 옅은 정도 */
  plan: number;
  accent: string;
  onAccent: string;
  btnBorder?: string;
  dot: string;
  grass: string;
};

const LOOKS: Record<AppThemeId, Look> = {
  clean: {
    bg: ['#FFFFFF', 1],
    border: '#E9E9E9',
    borderW: 1,
    ink: '#111111',
    sub: '#6B6B6B',
    line: ['#6B6B6B', 0.18],
    today: ['#111111', 0.06],
    empty: ['#F2F2F2', 1],
    plan: 0.16,
    accent: '#111111',
    onAccent: '#FFFFFF',
    dot: '#C0392B',
    grass: '#3A8F68',
  },
  glass: {
    bg: ['#FFFFFF', 0.66],
    border: '#FFFFFF',
    borderW: 1,
    ink: '#2B2A45',
    sub: '#55537A',
    line: ['#55537A', 0.18],
    today: ['#2B2A45', 0.06],
    empty: ['#FFFFFF', 0.6],
    plan: 0.16,
    accent: '#5D54B0',
    onAccent: '#FFFFFF',
    dot: '#E2687A',
    grass: '#7D6BE0',
  },
  diary: {
    bg: ['#FFFBEF', 1],
    border: '#6B4A3A',
    borderW: 2,
    ink: '#5A3A2C',
    sub: '#8A6A58',
    line: ['#8A6A58', 0.18],
    today: ['#5A3A2C', 0.06],
    empty: ['#F3EAD6', 1],
    plan: 0.35,
    accent: '#F8B8C4',
    onAccent: '#5A3A2C',
    btnBorder: '#6B4A3A',
    dot: '#F8B8C4',
    grass: '#7FC796',
  },
  dark: {
    bg: ['#17181F', 1],
    border: '#2E303D',
    borderW: 1,
    ink: '#FFFFFF',
    sub: '#A4A7BA',
    line: ['#A4A7BA', 0.18],
    today: ['#FFFFFF', 0.08],
    empty: ['#282A36', 1],
    plan: 0.16,
    accent: '#208AEF',
    onAccent: '#FFFFFF',
    dot: '#FF7A8A',
    grass: '#4CD6A0',
  },
};

/** 런처가 위젯 모서리를 깎는 둥글기(최대 28dp)보다 작으면 테두리가 잘려 보인다 */
const RADIUS = 26;
const PAD = 16;
const DAY_NAMES = ['월', '화', '수', '목', '금', '토', '일'];

const r1 = (v: number) => Math.round(v * 100) / 100;

/** 글자 폭 어림 (크기 줄이기·아이콘 자리 잡기용) */
function estimate(text: string, size: number, font: SceneText['font']): number {
  const [hangul, ascii, space] =
    font === 'hand' ? [0.79, 0.5, 0.3] : font === 'serif' ? [0.98, 0.6, 0.25] : [0.92, 0.58, 0.24];
  let w = 0;
  for (const ch of text)
    w += ch === ' ' ? space : ch >= 'A' && ch <= 'Z' ? ascii * 1.35 : ch.charCodeAt(0) < 0x250 ? ascii : hangul;
  return w * size;
}

type TextOpts = {
  color?: string;
  bold?: boolean;
  /** 제목 글꼴 — 클린은 명조, 나머지는 굵은 기본 글꼴 */
  title?: boolean;
  align?: SceneText['align'];
  /** 폭에 안 맞으면 글자를 줄인다 */
  fit?: boolean;
  lines?: number;
};

/** 위젯 하나를 그리는 동안의 도화지. 좌표는 시안 크기 기준이고 마지막에 k배 한다 */
class Canvas {
  svg = '';
  texts: SceneText[] = [];
  hits: SceneHit[] = [];
  constructor(
    readonly W: number,
    readonly H: number,
    readonly k: number,
    readonly look: Look,
    readonly style: AppThemeId,
    readonly hand: boolean,
  ) {}

  rect(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: Paint | string,
    stroke?: string,
    sw = 1,
  ) {
    const [c, o] = typeof fill === 'string' ? [fill, 1] : fill;
    // 테두리는 안쪽에 그린다 (피그마 inside stroke)
    const i = stroke ? sw / 2 : 0;
    this.svg +=
      `<rect x="${r1(x + i)}" y="${r1(y + i)}" width="${r1(Math.max(0, w - i * 2))}" height="${r1(Math.max(0, h - i * 2))}" rx="${r1(Math.max(0, r - i))}" fill="${c}" fill-opacity="${o}"` +
      (stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : '') +
      '/>';
  }
  circle(cx: number, cy: number, r: number, fill: string | null, stroke?: string, sw = 1.4) {
    this.svg +=
      `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(stroke ? r - sw / 2 : r)}" fill="${fill ?? 'none'}"` +
      (stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : '') +
      '/>';
  }
  path(d: string, color: string, sw = 0) {
    this.svg += sw
      ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<path d="${d}" fill="${color}"/>`;
  }
  /** 12시에서 시작하는 고리. pct 0~1 */
  ring(cx: number, cy: number, r: number, sw: number, pct: number, color: string) {
    const [ec, eo] = this.look.empty;
    this.svg += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="none" stroke="${ec}" stroke-opacity="${eo}" stroke-width="${sw}"/>`;
    if (pct <= 0) return;
    if (pct >= 1) {
      this.circle(cx, cy, r + sw / 2, null, color, sw);
      return;
    }
    const a = pct * Math.PI * 2;
    this.svg += `<path d="M ${r1(cx)} ${r1(cy - r)} A ${r1(r)} ${r1(r)} 0 ${pct > 0.5 ? 1 : 0} 1 ${r1(cx + r * Math.sin(a))} ${r1(cy - r * Math.cos(a))}" fill="none" stroke="${color}" stroke-width="${sw}"/>`;
  }

  font(o: TextOpts): SceneText['font'] {
    return this.hand ? 'hand' : o.title && this.style === 'clean' ? 'serif' : 'sans';
  }
  width(text: string, size: number, o: TextOpts = {}) {
    return estimate(text, this.hand ? size * 1.2 : size, this.font(o));
  }
  /** cy = 글자 세로 가운데 */
  text(text: string, x: number, cy: number, w: number, size: number, o: TextOpts = {}) {
    let s = this.hand ? size * 1.2 : size;
    if (o.fit) s *= Math.max(0.55, Math.min(1, (w * 0.96) / estimate(text, s, this.font(o))));
    this.push(text, x, cy - s, w, s * 2, s, false, o);
  }
  textTop(text: string, x: number, y: number, w: number, size: number, o: TextOpts = {}) {
    const s = this.hand ? size * 1.15 : size;
    const lines = o.lines ?? 1;
    this.push(text, x, y, w, s * 1.35 * lines + 2, s, true, o);
    return s * 1.25 * lines;
  }
  private push(
    text: string,
    x: number,
    y: number,
    w: number,
    h: number,
    size: number,
    top: boolean,
    o: TextOpts,
  ) {
    this.texts.push({
      x,
      y,
      w,
      h,
      text,
      size,
      top,
      color: o.color ?? this.look.ink,
      font: this.font(o),
      bold: !!(o.bold || o.title),
      align: o.align ?? 'left',
      lines: o.lines ?? 1,
    });
  }
  hit(x: number, y: number, w: number, h: number, label: string, action: SceneAction) {
    this.hits.push({ x, y, w, h, label, action });
  }

  /** 아이콘 + 글자 버튼 */
  button(x: number, y: number, w: number, h: number, kind: 'play' | 'stop', label: string, action: SceneAction) {
    const { accent, onAccent, btnBorder } = this.look;
    this.rect(x, y, w, h, 12, accent, btnBorder, 1.5);
    const tw = this.width(label, 13, { bold: true });
    const left = x + (w - tw - 15) / 2;
    const cy = y + h / 2;
    if (kind === 'play') this.path(`M ${r1(left)} ${r1(cy - 5)} L ${r1(left + 9)} ${r1(cy)} L ${r1(left)} ${r1(cy + 5)} Z`, onAccent);
    else this.rect(left, cy - 4.5, 9, 9, 1.5, onAccent);
    this.text(label, left + 15, cy, w - (left - x) - 15, 13, { bold: true, color: onAccent });
    this.hit(x, y, w, h, label, action);
  }
  /** 가로 막대 */
  bar(y: number, h: number, pct: number, color: string) {
    const w = this.W - PAD * 2;
    this.rect(PAD, y, w, h, h / 2, this.look.empty);
    if (pct > 0) this.rect(PAD, y, Math.max(h, w * Math.min(1, pct)), h, h / 2, color);
  }

  finish(): Scene {
    const { W, H, k } = this;
    const scale = <T extends { x: number; y: number; w: number; h: number }>(b: T): T => ({
      ...b,
      x: r1(b.x * k),
      y: r1(b.y * k),
      w: r1(b.w * k),
      h: r1(b.h * k),
    });
    return {
      w: r1(W * k),
      h: r1(H * k),
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${r1(W * k)}" height="${r1(H * k)}" viewBox="0 0 ${r1(W)} ${r1(H)}">${this.svg}</svg>`,
      texts: this.texts.map((t) => ({ ...scale(t), size: r1(t.size * k) })),
      hits: this.hits.map(scale),
    };
  }
}

// ---------- 데이터 → 표시용 ----------

const hm = (min: number) => `${Math.floor(min / 60)}H ${String(min % 60).padStart(2, '0')}M`;
const hmKo = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h && m ? `${h}시간 ${m}분` : h ? `${h}시간` : `${m}분`;
};
const actualMin = (cells: Cell[]) => cells.filter((c) => c.actual).length * CELL_MIN;
const plannedMin = (cells: Cell[]) => cells.filter((c) => c.planned).length * CELL_MIN;
/** 그날 자정 기준 분 → 칸 번호 */
const cellAt = (min: number) => Math.floor((min - START_HOUR * 60) / CELL_MIN);
const cellStart = (i: number) => START_HOUR * 60 + i * CELL_MIN;

type Ctx = {
  c: Canvas;
  d: WidgetData;
  cat: (id: string) => { name: string; color: string };
  pal: readonly string[];
};

/** 과목이 이어지는 계획 블록들 */
export function planBlocks(cells: Cell[]): { start: number; end: number; subject: string }[] {
  const out: { start: number; end: number; subject: string }[] = [];
  cells.forEach((cell, i) => {
    if (!cell.planned) return;
    const last = out[out.length - 1];
    if (last && last.end === i && last.subject === cell.planned) last.end = i + 1;
    else out.push({ start: i, end: i + 1, subject: cell.planned });
  });
  return out;
}

function agendaColor({ c, pal }: Ctx, a: AgendaItem): string {
  return typeof a.color === 'number' ? pal[a.color % pal.length] : THEMES[c.style][a.color];
}

/** 10분(또는 1시간) 칸 하나: 실제=진하게, 계획=옅게+테두리, 빈칸 */
function drawCell(x: Ctx, px: number, py: number, w: number, h: number, r: number, cell: Cell) {
  const id = cell.actual ?? cell.planned;
  if (!id) return x.c.rect(px, py, w, h, r, x.c.look.empty);
  const color = x.cat(id).color;
  if (cell.actual) return x.c.rect(px, py, w, h, r, color);
  x.c.rect(px, py, w, h, r, [color, x.c.look.plan], color, 1);
}

/** 집중 시작/멈추기 버튼 — 지금 계획이 있으면 그 과목으로 시작 */
function focusButton(x: Ctx, px: number, py: number, w: number, h: number) {
  const { c, d } = x;
  if (d.focus) return c.button(px, py, w, h, 'stop', '멈추기', { type: 'stop' });
  const i = cellAt(d.nowMin);
  const now = planBlocks(d.day).find((b) => b.start <= i && i < b.end);
  const q = now ? `start=${encodeURIComponent(now.subject)}&min=${cellStart(now.end) - d.nowMin}` : `start=${FOCUS_CATEGORY.id}`;
  c.button(px, py, w, h, 'play', '집중 시작', { type: 'open', path: `/timer?${q}` });
}

const openHome: SceneAction = { type: 'open', path: '/' };

// ---------- 위젯 12종 ----------

/** 1. 주간 시간표 */
function timetable(x: Ctx) {
  const { c, d, pal } = x;
  const { W, H, look } = c;
  const count = blocksForDay(d.routines, d.weekday).length;
  c.text(`${d.title} ${DAY_NAMES[d.weekday]}요일`, PAD, 24.5, W - 110, 16, { title: true });
  c.text(`오늘 ${count}개`, W - 96, 24.5, 80, 11, { color: look.sub, align: 'right' });

  const range = boardRange(d.routines);
  const to = Math.max(range.from + 6, d.routines.length ? trimEnd(d) : 16);
  const rows = to - range.from;
  const x0 = 36;
  const y0 = 66;
  const cw = (W - x0 - 14) / range.days;
  const rh = (H - y0 - 12) / rows;
  if (d.weekday < range.days) c.rect(x0 + d.weekday * cw, 42, cw, H - 42 - 12, 8, look.today);
  for (let i = 0; i < range.days; i++)
    c.text(DAY_NAMES[i], x0 + i * cw, 54, cw, 11.5, {
      align: 'center',
      bold: i === d.weekday,
      color: i === d.weekday ? look.ink : look.sub,
    });
  for (let i = 0; i < rows; i++) {
    const y = y0 + i * rh;
    c.rect(x0, y, W - x0 - 14, 1, 0, look.line);
    if (rh >= 14 || i % 2 === 0)
      c.text(String((range.from + i) % 12 || 12), 6, y + 10, 22, 10, { align: 'right', color: look.sub });
  }
  for (let day = 0; day < range.days; day++)
    for (const b of blocksForDay(d.routines, day)) {
      const color = pal[b.routine.color % pal.length];
      const bw = cw / b.cols;
      const bx = x0 + day * cw + b.col * bw + 1.3;
      const by = y0 + (b.start / 60 - range.from) * rh + 1.3;
      const w = bw - 2.6;
      const h = ((b.end - b.start) / 60) * rh - 2.6;
      const isNow = day === d.weekday && b.start <= d.nowMin && d.nowMin < b.end;
      c.rect(bx, by, w, h, 7, [color, c.style === 'dark' ? 0.3 : 1], isNow ? look.ink : undefined, 2);
      const ink = c.style === 'diary' ? look.ink : c.style === 'dark' ? color : '#FFFFFF';
      const room = h - 5;
      if (h < 19) {
        // 30분짜리처럼 낮은 칸은 한 줄을 가운데에
        if (h > 7) c.text(b.routine.title, bx + 4, by + h / 2, w - 6, Math.min(10, h * 0.72), { bold: true, color: ink });
        continue;
      }
      const wraps = c.width(b.routine.title, c.hand ? 9.6 : 10, { bold: true }) > w - 6;
      const lines = wraps && room >= 24 ? 2 : 1;
      const used = c.textTop(b.routine.title, bx + 4, by + 3, w - 6, 10, { bold: true, color: ink, lines });
      if (b.routine.place && room >= used + 11)
        c.textTop(b.routine.place, bx + 4, by + 3 + used, w - 6, 9, { color: ink });
    }
  if (!d.routines.length) {
    c.rect(W / 2 - 92, H / 2 - 4, 184, 32, 10, look.bg[1] < 1 ? '#FFFFFF' : look.bg[0]);
    c.text('눌러서 시간표를 채워 보세요', W / 2 - 92, H / 2 + 12, 184, 12, { align: 'center', color: look.sub });
  }
}
/** 시간표 위젯은 마지막 일정까지만 그려 칸을 크게 쓴다 */
function trimEnd(d: WidgetData): number {
  return Math.ceil(Math.max(...d.routines.flatMap((r) => r.slots.map((s) => s.end))) / 60);
}

/** 2. 이번 주 공부 계획 */
function weekPlan(x: Ctx) {
  const { c, d } = x;
  const { W, H, look } = c;
  c.text('이번 주 공부 계획', PAD, 24.5, W - 110, 16, { title: true });
  c.text(hm(d.week.reduce((n, w) => n + actualMin(w), 0)), W - 116, 24.5, 100, 12, { bold: true, align: 'right' });
  // 09~22시를 기본으로, 그 밖에 쓴 시간이 있으면 늘린다
  const used = Array.from({ length: ROWS }, (_, r) => r).filter((r) =>
    d.week.some((w) => w.slice(r * COLS, r * COLS + COLS).some((v) => v.actual || v.planned)),
  );
  const from = Math.min(9 - START_HOUR, ...used);
  const to = Math.max(22 - START_HOUR, ...used) + 1;
  const pw = (W - 34 - 17 + 3) / 7;
  const ph = (H - 60 - 19 + 3) / (to - from);
  for (let i = 0; i < 7; i++) {
    c.text(DAY_NAMES[i], 34 + i * pw, 48.5, pw - 3, 11, {
      align: 'center',
      bold: i === d.weekday,
      color: i === d.weekday ? look.ink : look.sub,
    });
    for (let r = from; r < to; r++) {
      const hour = d.week[i].slice(r * COLS, r * COLS + COLS);
      drawCell(x, 34 + i * pw, 60 + (r - from) * ph, pw - 3, ph - 3, 4, mainOfHour(hour));
    }
  }
  for (let r = from; r < to; r++)
    if ((r + START_HOUR) % 3 === 0)
      c.text(pad2((r + START_HOUR) % 24), 6, 60 + (r - from) * ph + (ph - 3) / 2, 22, 10, {
        align: 'right',
        color: look.sub,
      });
}
const pad2 = (n: number) => String(n).padStart(2, '0');
/** 한 시간을 대표하는 칸: 실제로 한 과목이 있으면 그것, 없으면 가장 많이 계획한 과목 */
function mainOfHour(cells: Cell[]): Cell {
  const top = (key: 'actual' | 'planned') => {
    const n = new Map<string, number>();
    for (const c of cells) if (c[key]) n.set(c[key]!, (n.get(c[key]!) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  const actual = top('actual');
  return actual ? { actual } : { planned: top('planned') };
}

/** 3. 하루 격자 */
function dayGrid(x: Ctx) {
  const { c, d, cat } = x;
  const { W, H, look } = c;
  const gx = W - 17 - 85;
  const lw = gx - 36 - 17;
  const done = actualMin(d.day);
  const plan = plannedMin(d.day);
  c.text(`${d.title} ${DAY_NAMES[d.weekday]}`, 17, 27, lw, 17, { title: true });
  c.text('TOTAL TIME', 17, 55.5, lw, 10.5, { bold: true, color: look.sub });
  c.text(hm(done), 17, 81, lw, 27, { title: true, fit: true });
  c.text(plan ? `계획 ${hmKo(plan)} · ${d.rate}%` : '아직 계획이 없어요', 17, 108.5, lw, 11.5, { color: look.sub, fit: true });

  const i = cellAt(d.nowMin);
  const blocks = planBlocks(d.day);
  const now = blocks.find((b) => b.start <= i && i < b.end);
  const row = (cy: number, id: string, right: string) => {
    c.circle(21, cy, 4, cat(id).color);
    c.text(cat(id).name, 32, cy, lw - 90, 13, { bold: true });
    c.text(right, 17 + lw - 75, cy, 75, 11.5, { align: 'right', color: look.sub });
  };
  c.text('지금', 17, 142.5, lw, 11.5, { color: look.sub });
  if (d.focus) row(163.5, d.focus.subject, `~${d.focus.end}`);
  else if (now) row(163.5, now.subject, hmKo(cellStart(now.end) - d.nowMin));
  else c.text('쉬는 시간', 17, 163.5, lw, 13, { bold: true });
  const next = blocks.filter((b) => b.start > i).slice(0, Math.max(1, Math.floor((H - 62 - 203) / 25)));
  c.text('다음', 17, 192.5, lw, 11.5, { color: look.sub });
  next.forEach((b, n) => row(215.5 + n * 25, b.subject, fmtClock(cellStart(b.start))));
  if (!next.length) c.text('남은 계획이 없어요', 17, 215.5, lw, 12, { color: look.sub });
  focusButton(x, 17, H - 54, lw, 38);

  const ph = (H - 19 - 15) / ROWS;
  for (let r = 0; r < ROWS; r++) {
    for (let k = 0; k < COLS; k++)
      drawCell(x, gx + k * 14.5, 19 + r * ph, 12.5, ph - 2, 3, d.day[r * COLS + k] ?? {});
    if (r % 3 === 0)
      c.text(pad2((START_HOUR + r) % 24), gx - 34, 19 + r * ph + ph / 2 - 1, 28, 9.5, {
        align: 'right',
        color: look.sub,
      });
  }
}

/** 4. 지금 격자 + 시작 */
function nowGrid(x: Ctx) {
  const { c, d, cat } = x;
  const { W, H, look } = c;
  const plan = plannedMin(d.day);
  c.text('TOTAL TIME', PAD, 22.5, 130, 10.5, { bold: true, color: look.sub });
  c.text(hm(actualMin(d.day)), PAD, 47.5, 136, 26, { title: true, fit: true });
  c.text(plan ? `계획 ${hmKo(plan)}` : '계획 없음', PAD, 75.5, 136, 11.5, { color: look.sub });
  focusButton(x, PAD, H - 52, 118, 36);

  const i = cellAt(d.nowMin);
  const planned = d.day[i]?.planned;
  const label = d.focus
    ? `${cat(d.focus.subject).name} 집중 중`
    : planned
      ? `지금은 ${cat(planned).name}`
      : '지금 이 시간';
  c.circle(167, 27, 3, d.focus ? look.dot : planned ? cat(planned).color : look.sub);
  c.text(label, 176, 27, W - 176 - PAD, 12, { color: look.sub });
  const first = Math.max(0, Math.min(ROWS - 3, Math.floor(i / COLS) - 1));
  const pw = (W - 190 - 17 + 2) / COLS;
  const ph = (H - 46 - 23 + 3) / 3;
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < COLS; k++)
      drawCell(x, 190 + k * pw, 46 + r * ph, pw - 2, ph - 3, 5, d.day[(first + r) * COLS + k] ?? {});
    c.text(pad2((START_HOUR + first + r) % 24), 156, 46 + r * ph + (ph - 3) / 2, 26, 11, {
      align: 'right',
      color: look.sub,
    });
  }
}

/** 5. 집중 시간 */
function focusTime(x: Ctx) {
  const { c, d, pal } = x;
  const { W, H, look } = c;
  const done = actualMin(d.day);
  const pct = d.goalMin ? done / d.goalMin : 0;
  const cy = (H - 28) / 2;
  const r = Math.min(W - 52, H - 52) / 2;
  c.ring(W / 2, cy, r - 5.2, 10.4, pct, pal[3]);
  c.text(hm(done), W / 2 - r + 14, cy - 6.5, r * 2 - 28, 16, { title: true, align: 'center', fit: true });
  c.text('오늘 집중', W / 2 - r + 14, cy + 11, r * 2 - 28, 10, { align: 'center', color: look.sub });
  c.text(d.goalMin ? `목표 ${hmKo(d.goalMin)} · ${Math.round(pct * 100)}%` : '오늘은 쉬는 날', 8, H - 22.5, W - 16, 11.5, {
    align: 'center',
    color: look.sub,
  });
}

/** 6. 지금 일정 */
function nowClass(x: Ctx) {
  const { c, d } = x;
  const { W, H, look } = c;
  const w = W - PAD * 2;
  const now = d.agenda.find((a) => a.start <= d.nowMin && d.nowMin < a.end);
  const a = now ?? d.agenda.find((v) => v.start > d.nowMin);
  c.text(now ? '지금' : a ? '다음' : '오늘', PAD, 22.5, w, 11, { bold: true, color: look.sub });
  if (!a) {
    c.text('일정 끝!', PAD, 47.5, w, 21, { title: true });
    c.text('푹 쉬어요', PAD, 74.5, w, 12, { color: look.sub });
    return;
  }
  c.text(a.title, PAD, 47.5, w, 21, { title: true, fit: true });
  if (a.place) c.text(a.place, PAD, 74.5, w, 12, { color: look.sub });
  c.bar(H - 52, 8, now ? (d.nowMin - a.start) / (a.end - a.start) : 0, agendaColor(x, a));
  c.text(now ? `${fmtClock(a.end)}에 끝나요` : `${fmtClock(a.start)}에 시작해요`, PAD, H - 28, w, 11.5, { bold: true });
}

/** 7. 할 일 — 누르면 바로 체크 */
function todo(x: Ctx) {
  const { c, d, pal } = x;
  const { W, H, look } = c;
  const done = d.tasks.filter((t) => t.done).length;
  c.text('할 일', PAD, 23.5, 90, 15, { title: true });
  if (d.tasks.length) c.text(`${done}/${d.tasks.length}`, W - 76, 25, 60, 12, { align: 'right', color: look.sub });
  const room = Math.max(1, Math.floor((H - 42) / 25));
  // 다 안 들어가면 안 한 것부터 보여준다
  const list =
    d.tasks.length > room ? [...d.tasks].sort((a, b) => Number(a.done) - Number(b.done)).slice(0, room) : d.tasks;
  if (!list.length) c.text('할 일이 없어요', PAD, 54, W - PAD * 2, 12, { color: look.sub });
  list.forEach((t, i) => {
    const cy = 51.5 + i * 25;
    if (t.done) {
      c.circle(23.5, cy, 7.5, pal[3]);
      c.path(
        `M 20.3 ${r1(cy + 0.2)} L 22.7 ${r1(cy + 2.6)} L 26.9 ${r1(cy - 2.4)}`,
        c.style === 'diary' ? look.ink : '#FFFFFF',
        1.6,
      );
    } else c.circle(23.5, cy, 7.5, null, look.sub);
    const w = W - 38 - 12;
    c.text(t.text, 38, cy, w, 12, { color: t.done ? look.sub : look.ink });
    if (t.done) c.rect(38, cy - 0.5, Math.min(w, c.width(t.text, 12)), 1, 0, look.sub);
    c.hit(0, cy - 12.5, W, 25, `${t.text} ${t.done ? '완료 취소' : '완료'}`, { type: 'task', dateKey: d.dateKey, id: t.id });
  });
}

/** 8. D-Day */
function dday(x: Ctx) {
  const { c, d } = x;
  const { W, H, look } = c;
  const w = W - PAD * 2;
  if (!d.dday) {
    c.text('D-Day', PAD, 23.5, w, 13, { bold: true, color: look.sub });
    c.text('다가오는 날을', PAD, 64, w, 15, { title: true });
    c.text('추가해 보세요', PAD, 86, w, 15, { title: true });
    return;
  }
  c.text(d.dday.title, PAD, 23.5, w, 13, { bold: true, color: look.sub });
  c.text(d.dday.count, PAD, 68 + (H - 156) / 3, w, 40, { title: true, fit: true });
  // 시작일을 따로 받지 않아서 마지막 한 달을 막대로 보여준다
  c.bar(H - 50, 6, 1 - Math.min(30, d.dday.left) / 30, look.dot);
  c.text(d.dday.date, PAD, H - 28.5, w, 11.5, { color: look.sub });
}

/** 9. 집중 잔디밭 */
function grass(x: Ctx) {
  const { c, d } = x;
  const { W, H, look } = c;
  c.text('집중 잔디밭', PAD, 22, 160, 15, { title: true });
  c.text(`🔥 ${d.streak}일 연속`, W - 136, 23, 120, 12, { bold: true, align: 'right' });
  const ph = (H - 42 - 16 + 2.3) / 7;
  const s = ph - 2.3;
  const cols = Math.max(1, Math.floor((W - PAD * 2 + 2.2) / (s + 2.2)));
  const pw = (W - PAD * 2 + 2.2) / cols;
  for (let col = 0; col < cols; col++)
    for (let row = 0; row < 7; row++) {
      const back = (cols - 1 - col) * 7 + (d.weekday - row);
      if (back < 0) continue;
      const min = d.history[back] ?? 0;
      const o = min <= 0 ? 0 : min < 60 ? 0.3 : min < 120 ? 0.5 : min < 240 ? 0.75 : 1;
      c.rect(PAD + col * pw, 42 + row * ph, pw - 2.2, s, 3, o ? [look.grass, o] : look.empty);
    }
}

/** 10. 연속 기록 */
function streak(x: Ctx) {
  const { c, d, pal } = x;
  const { W, H, look } = c;
  const w = W - PAD * 2;
  const dy = (H - 156) / 2;
  c.text('🔥', PAD - 2, 31.5 + dy / 2, 48, c.hand ? 25 : 30);
  c.text(`${d.streak}일`, PAD, 72 + dy, w, 28, { title: true, fit: true });
  c.text(d.streak ? '연속 집중 중' : '오늘 시작해 볼까요?', PAD, 101 + dy, w, 12, { color: look.sub, fit: true });
  const pw = (w + 3) / 7;
  for (let i = 0; i < 7; i++)
    c.rect(PAD + i * pw, H - 34, pw - 3, Math.min(pw - 3, 18), 5, (d.history[6 - i] ?? 0) > 0 ? pal[6] : look.empty);
}

/** 11. 집중 타이머 */
function timer(x: Ctx) {
  const { c, d, cat } = x;
  const { W, H, look } = c;
  const w = W - PAD * 2;
  const dy = (H - 156) / 2;
  if (d.focus) {
    c.circle(19.5, 24.5, 3.5, look.dot);
    c.text(`${cat(d.focus.subject).name} 집중 중`, 29, 23, w - 13, 12, { bold: true, color: look.sub });
    c.text(d.focus.end, PAD, 57 + dy, w, 32, { title: true, fit: true });
    c.text('까지 집중해요', PAD, 86.5 + dy, w, 11.5, { color: look.sub });
  } else {
    c.text('집중 타이머', PAD, 23, w, 12, { bold: true, color: look.sub });
    c.text(`${d.focusMinutes}분`, PAD, 57 + dy, w, 32, { title: true, fit: true });
    c.text('집중할 준비 됐나요?', PAD, 86.5 + dy, w, 11.5, { color: look.sub, fit: true });
  }
  focusButton(x, PAD, H - 52, w, 36);
}

/** 12. 다음 일정 */
function nextEvent(x: Ctx) {
  const { c, d, pal } = x;
  const { W, H, look } = c;
  const cy = H / 2;
  const a = d.agenda.find((v) => v.start > d.nowMin);
  c.rect(PAD, cy - 20, 5, 40, 2.5, a ? agendaColor(x, a) : pal[0]);
  c.text('다음 일정', 32, cy - 15, 120, 11, { color: look.sub });
  if (!a) return c.text('오늘 남은 일정이 없어요', 32, cy + 6, W - 48, 16, { title: true, fit: true });
  c.text(a.title, 32, cy + 6, W - 32 - 84, 16, { title: true, fit: true });
  const left = a.start - d.nowMin;
  c.text(fmtClock(a.start), W - 96, cy - 10.5, 80, 16, { title: true, align: 'right' });
  c.text(left >= 60 ? `${Math.round(left / 60)}시간 뒤` : '곧 시작해요', W - 96, cy + 11, 80, 11, { align: 'right', color: look.sub });
}

const DRAW: Record<WidgetName, { draw: (x: Ctx) => void; open: string; label: string }> = {
  Timetable: { draw: timetable, open: '/?view=routine', label: '주간 시간표 열기' },
  WeekPlan: { draw: weekPlan, open: '/?view=week', label: '이번 주 공부 계획 열기' },
  DayGrid: { draw: dayGrid, open: '/', label: '오늘 플래너 열기' },
  NowGrid: { draw: nowGrid, open: '/', label: '오늘 플래너 열기' },
  FocusTime: { draw: focusTime, open: '/', label: '오늘 집중 시간 열기' },
  NowClass: { draw: nowClass, open: '/?view=routine', label: '시간표 열기' },
  Todo: { draw: todo, open: '/', label: '할 일 열기' },
  DDay: { draw: dday, open: '/', label: 'D-Day 열기' },
  Grass: { draw: grass, open: '/stats', label: '통계 열기' },
  Streak: { draw: streak, open: '/stats', label: '통계 열기' },
  Timer: { draw: timer, open: '/timer', label: '타이머 열기' },
  NextEvent: { draw: nextEvent, open: '/', label: '다음 일정 열기' },
};

/** 위젯 하나의 그림을 만든다. width·height는 홈 화면에서의 실제 크기(dp) */
export function buildScene(
  name: WidgetName,
  d: WidgetData,
  style: AppThemeId,
  width: number,
  height: number,
): Scene {
  const base = WIDGETS[name];
  const k = Math.max(0.5, Math.min(1.8, Math.min(width / base.w, height / base.h)));
  const look = LOOKS[style];
  const hand = d.fontPref === 'hand' || (d.fontPref === 'theme' && style === 'diary');
  const c = new Canvas(width / k, height / k, k, look, style, hand);
  c.rect(0, 0, c.W, c.H, RADIUS / k, look.bg, look.border, look.borderW);

  // 앱 테마와 다른 스타일의 위젯은 과목 색도 그 스타일의 같은 자리 색으로
  const cats = style === d.appTheme ? d.cats : recolorCategories(d.cats, THEME_PALETTE[style]);
  const byId = new Map(cats.map((v) => [v.id, v]));
  const info = DRAW[name];
  c.hit(0, 0, c.W, c.H, info.label, info.open === '/' ? openHome : { type: 'open', path: info.open });
  info.draw({
    c,
    d,
    cat: (id) => byId.get(id) ?? FOCUS_CATEGORY,
    pal: PALETTES[THEME_PALETTE[style]].colors,
  });
  return c.finish();
}
