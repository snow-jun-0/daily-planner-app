import '@/global.css';

import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

/**
 * Daily planner design tokens — carried over 1:1 from the web (React) version.
 * Light-mode only for now; a dark palette can be added later.
 *
 * Black-and-white minimal base: `accent` (black) drives all UI chrome
 * (active tab, buttons, progress rings, checkmarks, "오늘" chips). Color is
 * reserved for meaning only — priority tags (red/blue/faint) and schedule
 * block types (`green`/`sage`/`highlight`/`blue`/`red`), which stay as-is.
 */
export const Planner = {
  /** screen background — near-white off-white */
  paper: '#FAFAFA',
  /** card surface — pure white, floats on `paper` */
  card: '#FFFFFF',
  /** primary text */
  ink: '#111111',
  /** secondary / muted text */
  faint: '#9B9B9B',
  /** hairline borders */
  line: '#EAEAEA',
  /** the app's single accent color (black) — active tab, buttons, progress
   *  ring, checkmarks, "오늘" chip, toggle ON state */
  accent: '#111111',
  /** soft neutral background for accent-adjacent surfaces, e.g. D-day
   *  badges, "+추가" buttons, connected badges */
  accentSoft: '#F0F0F0',
  /** schedule block colors — kept saturated to distinguish event types on
   *  the timetable / monthly dots, not used as UI chrome */
  green: '#2F6B4F',
  sage: '#9DB8A4',
  highlight: '#F5D547',
  /** soft highlight-tinted background, e.g. the "오늘" badge on memo cards */
  highlightSoft: '#FBF0C7',
  /** priority tag: 높음 (high) */
  red: '#C0392B',
  /** priority tag: 보통 (mid) */
  blue: '#2C5AA0',
  /** text/icons on top of a saturated dark surface (accent buttons, filled
   *  checkmarks, dark schedule blocks) */
  onAccent: '#FFFFFF',
  onAccentFaint: 'rgba(255,255,255,0.72)',
  /** fable 디자인 토큰 — 텍스트 위계 (secondary=보조, tertiary=가장 흐림) */
  textSecondary: '#6B6B6B',
  textTertiary: '#A3A3A3',
  /** 입력창·탭 등 중립 표면 */
  surface: '#F2F2F2',
  /** 의미색 soft 배경 (우선순위/상태 뱃지) */
  redSoft: '#FBEDEB',
  blueSoft: '#EAF0F8',
  amber: '#B07D0E',
  amberSoft: '#FBF4E0',
  /** 시트·팝업 배경 — card가 반투명인 테마에서도 불투명해야 한다 */
  sheet: '#FFFFFF',
  /** 화면 바탕 — 그라데이션 테마는 투명(뒤에 ThemeBackground) */
  screen: '#FAFAFA',
  /** 타이머 다이얼 — 위에 글자가 겹쳐서 red보다 연할 수 있다 */
  dial: '#C0392B',
} as const;

/** 색 토큰 */
export type ThemeColors = Record<keyof typeof Planner, string>;

/** 다크 팔레트 (라. 다크 테마) */
export const PlannerDark: ThemeColors = {
  paper: '#0E0F14',
  card: '#17181F',
  ink: '#FFFFFF',
  faint: '#8B8FA5',
  line: '#2E303D',
  accent: '#208AEF',
  accentSoft: '#282A36',
  green: '#4CD6A0',
  sage: '#7FB79C',
  highlight: '#FFC24B',
  highlightSoft: '#3A3115',
  red: '#FF7A8A',
  blue: '#5AA9FF',
  onAccent: '#FFFFFF',
  onAccentFaint: 'rgba(255,255,255,0.76)',
  textSecondary: '#A4A7BA',
  textTertiary: '#7C8096',
  surface: '#282A36',
  redSoft: '#3A1F26',
  blueSoft: '#182B42',
  amber: '#FFC24B',
  amberSoft: '#3A3115',
  sheet: '#1C1E27',
  screen: '#0E0F14',
  /** 타이머 다이얼 — 위에 글자가 겹쳐서 red보다 연할 수 있다 */
  dial: '#FF7A8A',
};

/** 나. 반투명 — 파스텔 그라데이션 위에 반투명 카드 */
const PlannerGlass: ThemeColors = {
  paper: '#F3EFF8',
  card: 'rgba(255,255,255,0.68)',
  ink: '#2B2A45',
  faint: '#7D7AA0',
  line: 'rgba(93,84,176,0.16)',
  accent: '#5D54B0',
  accentSoft: 'rgba(255,255,255,0.7)',
  green: '#3FA581',
  sage: '#8FBFA9',
  highlight: '#F2D36B',
  highlightSoft: '#FBF0C7',
  red: '#C9475E',
  blue: '#4C6FC0',
  onAccent: '#FFFFFF',
  onAccentFaint: 'rgba(255,255,255,0.8)',
  textSecondary: '#55537A',
  textTertiary: '#77749B',
  surface: 'rgba(255,255,255,0.55)',
  redSoft: '#FBE3E7',
  blueSoft: '#E3E9F8',
  amber: '#9A6B0A',
  amberSoft: '#FBF4E0',
  sheet: '#FAF8FD',
  screen: 'transparent',
  /** 타이머 다이얼 — 위에 글자가 겹쳐서 red보다 연할 수 있다 */
  dial: '#E2687A',
};

/** 다. 다이어리 — 손글씨와 파스텔, 갈색 테두리 */
const PlannerDiary: ThemeColors = {
  paper: '#F8EDD6',
  card: '#FFFBEF',
  ink: '#5A3A2C',
  faint: '#9C7F69',
  line: '#E6D6BC',
  accent: '#F8B8C4',
  accentSoft: '#F3EAD6',
  green: '#7FB98F',
  sage: '#B5DFC0',
  highlight: '#FAD98F',
  highlightSoft: '#FDF0D8',
  red: '#CC566B',
  blue: '#5B82B8',
  onAccent: '#5A3A2C',
  onAccentFaint: 'rgba(90,58,44,0.76)',
  textSecondary: '#84644F',
  textTertiary: '#9C7F69',
  surface: '#F3EAD6',
  redSoft: '#FDE6E8',
  blueSoft: '#E6F0FB',
  amber: '#9A6B1E',
  amberSoft: '#FDF0D8',
  sheet: '#FFFBEF',
  screen: '#F8EDD6',
  /** 타이머 다이얼 — 위에 글자가 겹쳐서 red보다 연할 수 있다 */
  dial: '#F2A3AE',
};

export const PlannerRadius = {
  card: 16,
  block: 10,
  chip: 999,
  sm: 8,
  md: 12,
  lg: 20,
} as const;

/** Soft, uniform card shadow (iOS) + elevation (Android). */
export const PlannerShadow = {
  shadowColor: '#000000',
  shadowOpacity: 0.05,
  shadowRadius: 20,
  shadowOffset: { width: 0, height: 6 },
  elevation: 2,
} as const;

export type AppThemeId = 'clean' | 'glass' | 'diary' | 'dark';
/** serif=제목만 명조, sans=전부 고딕, hand=전부 손글씨 */
export type ThemeFont = 'serif' | 'sans' | 'hand';

/** 색 토큰 + 색만으로 표현할 수 없는 테마별 모양 */
export type AppTheme = ThemeColors & {
  id: AppThemeId;
  isDark: boolean;
  font: ThemeFont;
  /** 과목색이 연해서 글자색으로 쓰면 안 읽히는 테마 */
  pastel: boolean;
  /** 화면 바탕 그라데이션 (위 → 아래) */
  gradient: readonly [string, string, ...string[]] | null;
  /** 카드에 얹는 그림자·테두리 */
  cardFx: ViewStyle;
  /** 강조 버튼에 얹는 테두리 */
  btnFx: ViewStyle;
};

const DIARY_LINE = '#6B4A3A';

export const THEMES: Record<AppThemeId, AppTheme> = {
  clean: {
    ...Planner,
    id: 'clean',
    isDark: false,
    font: 'serif',
    pastel: false,
    gradient: null,
    cardFx: PlannerShadow,
    btnFx: {},
  },
  glass: {
    ...PlannerGlass,
    id: 'glass',
    isDark: false,
    font: 'sans',
    pastel: false,
    gradient: ['#9AA6DB', '#C3B5DC', '#F4D2DA', '#FCE8C4', '#F7DCC0'],
    // 반투명 배경에 elevation을 주면 안쪽에 그림자가 비쳐 보여서 테두리만 쓴다
    cardFx: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' },
    btnFx: {},
  },
  diary: {
    ...PlannerDiary,
    id: 'diary',
    isDark: false,
    font: 'hand',
    pastel: true,
    gradient: null,
    cardFx: { borderWidth: 1.5, borderColor: DIARY_LINE },
    btnFx: { borderWidth: 1.5, borderColor: DIARY_LINE },
  },
  dark: {
    ...PlannerDark,
    id: 'dark',
    isDark: true,
    font: 'sans',
    pastel: false,
    gradient: null,
    cardFx: { borderWidth: 1, borderColor: PlannerDark.line },
    btnFx: {},
  },
};

export const THEME_INFO: Record<AppThemeId, { name: string; desc: string }> = {
  clean: { name: '클린 화이트', desc: '깔끔한 기본' },
  glass: { name: '반투명', desc: '은은한 파스텔 하늘' },
  diary: { name: '다이어리', desc: '손글씨와 파스텔' },
  dark: { name: '다크', desc: '밤에 편한 어두운 화면' },
};
export const THEME_IDS = Object.keys(THEMES) as AppThemeId[];

/** 과목색으로 글자를 쓸 때. 파스텔 테마는 잘 안 보여서 본문색을 쓴다 */
export function subjectText(theme: AppTheme, color: string): string {
  return theme.pastel ? theme.ink : color;
}

/** 손글씨 글꼴 — android assets/fonts/GaeguBold.ttf (app.json expo-font 플러그인) */
export const HAND_FONT = 'GaeguBold';
/** 위젯 제목용 명조 — 위젯은 시스템 명조를 못 쓴다 */
export const TITLE_FONT = 'NotoSerifKRSemi';

/** Serif family for planner headings (system serif until custom fonts land). */
export const PlannerSerif = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'serif',
});

/**
 * 타이포 스케일 (fable 디자인) — 제목은 serif, 본문은 sans.
 * 폰트 패밀리는 serif만 지정하고 본문은 시스템 기본(한글 대응)에 맡긴다.
 * 커스텀 Noto 폰트는 추후 로드 (용량 고려).
 */
export const PlannerType = {
  display: { fontFamily: PlannerSerif, fontSize: 30, lineHeight: 38, fontWeight: '600' },
  titleM: { fontFamily: PlannerSerif, fontSize: 20, lineHeight: 28, fontWeight: '600' },
  titleS: { fontFamily: PlannerSerif, fontSize: 17, lineHeight: 24, fontWeight: '600' },
  labelStrong: { fontSize: 13, lineHeight: 18, fontWeight: '700' },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  body: { fontSize: 14, lineHeight: 21, fontWeight: '400' },
  bodyMedium: { fontSize: 14, lineHeight: 21, fontWeight: '500' },
  caption: { fontSize: 12, lineHeight: 17, fontWeight: '400' },
  overline: { fontSize: 11, lineHeight: 14, fontWeight: '700', letterSpacing: 6 },
  tab: { fontSize: 11, lineHeight: 14, fontWeight: '500' },
} satisfies Record<string, TextStyle>;

/** 글자 스타일을 테마 글꼴에 맞춘다 (components/ui/text에서 모든 글자에 적용) */
export function themedTextStyle(style: TextStyle, font: ThemeFont): TextStyle {
  if (font === 'hand') {
    // 손글씨는 같은 크기에서 작아 보여 키우고, 굵기는 파일 하나뿐이라 고정한다
    const size = style.fontSize ? Math.round(style.fontSize * 1.16 * 10) / 10 : undefined;
    return {
      ...style,
      fontFamily: HAND_FONT,
      fontWeight: 'normal',
      ...(size ? { fontSize: size } : null),
      ...(size && style.lineHeight
        ? { lineHeight: Math.max(style.lineHeight, Math.ceil(size * 1.2)) }
        : null),
    };
  }
  if (font === 'sans' && style.fontFamily === PlannerSerif) {
    return { ...style, fontFamily: undefined, fontWeight: '700' };
  }
  return style;
}
