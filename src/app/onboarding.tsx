import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text, TextInput } from '@/components/ui/text';
import { MiniGrid, withAlpha } from '@/components/planner/mini-grid';
import { ThemePicker } from '@/components/planner/theme-picker';
import { TimeTimerDial } from '@/components/planner/time-timer-dial';
import type { AppTheme } from '@/constants/theme';
import { PlannerRadius, PlannerSerif, PlannerType, Spacing, subjectText } from '@/constants/theme';
import { useTheme, useThemeControl } from '@/constants/theme-context';
import { setOnboarded } from '@/lib/settings';
import {
  CELL_COUNT,
  COLS,
  createCategory,
  FOCUS_CATEGORY,
  PALETTES,
  THEME_PALETTE,
  saveCategories,
  type Category,
  type Cell,
  type DayTimetable,
  type SubjectId,
} from '@/lib/timetable';

const SLIDES = [
  { title: '하루를 10분 칸으로 색칠', body: '칸을 손가락으로 쓱 드래그하면\n그 시간이 계획으로 칠해져요.' },
  { title: '집중하면 칸이 차오릅니다', body: '타이머를 켜고 집중하는 동안\n지금 시각의 칸이 실시간으로 채워져요.' },
  { title: '일정과 공부를 한 화면에', body: '오늘만의 일정은 왼쪽 레인에, 공부는 색칠 칸에.\n빈 시간이 바로 보여요.' },
  { title: 'TOTAL TIME이 쌓여요', body: '실제로 채운 칸만 합산해요.\n과목별 시간과 달성률도 한눈에.' },
];

/** 소개 → 테마 고르기 → 과목 고르기 → 시작 */
const THEME_STEP = SLIDES.length;
const PICK_STEP = THEME_STEP + 1;
const START_STEP = PICK_STEP + 1;

const PICKS = ['수학', '영어', '전공', '코딩', '독서', '운동', '자격증', '기타'];

/** 예시 하루 — 행(06시=0)별로 [과목 인덱스, 계획/실제] 칸을 채운 가짜 타임테이블 */
function sampleDay(rows: Record<number, ('a' | 'p' | null)[]>, subjects: SubjectId[]): DayTimetable {
  const cells: Cell[] = Array.from({ length: CELL_COUNT }, () => ({}));
  Object.entries(rows).forEach(([r, marks], ri) =>
    marks.forEach((m, c) => {
      const sub = subjects[ri % subjects.length];
      if (m) cells[Number(r) * COLS + c] = m === 'a' ? { actual: sub, planned: sub } : { planned: sub };
    }),
  );
  return { cells, events: [], overflowMin: 0 };
}

/** C2~C7 — 첫 실행 온보딩 */
export default function OnboardingScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const { appTheme } = useThemeControl();
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string[]>(['수학', '영어', '전공']);
  const [custom, setCustom] = useState<string[]>([]);
  const [draft, setDraft] = useState('');

  const names = [...PICKS, ...custom];
  const palette = PALETTES[THEME_PALETTE[appTheme]].colors;
  const colorOf = (name: string) => palette[names.indexOf(name) % palette.length];
  // 예시 칠하기용 가짜 카테고리 (선택 과목 → 없으면 기본 팔레트)
  const demoCats: Category[] = (picked.length ? picked : PICKS.slice(0, 3)).map((n) => ({
    id: n,
    name: n,
    color: colorOf(n),
  }));
  const demoMap = Object.fromEntries(demoCats.map((c) => [c.id, c]));
  const demoIds = demoCats.map((c) => c.id);

  async function finish() {
    const cats = picked.map((n) => createCategory(n, colorOf(n)));
    await saveCategories([FOCUS_CATEGORY, ...cats]);
    await setOnboarded();
    router.replace('/');
  }

  const skip = () => setStep(THEME_STEP);

  // ── C7: 시작 ──
  if (step === START_STEP) {
    return (
      <SafeAreaView style={[styles.root, styles.dark]}>
        <View style={styles.center}>
          <View style={styles.appIcon}>
            <Ionicons name="grid" size={34} color={theme.onAccent} />
          </View>
          <Text style={[styles.title, { color: theme.paper }]}>준비 끝!{'\n'}첫 칸을 채워 볼까요?</Text>
          <Text style={[styles.body, { color: theme.paper, opacity: 0.7 }]}>
            계정 없이 바로 쓸 수 있어요.{'\n'}기록은 이 기기에 저장돼요.
          </Text>
        </View>
        <View style={styles.bottom}>
          <Pressable style={[styles.primary, { backgroundColor: theme.paper }]} onPress={() => void finish()}>
            <Text style={[styles.primaryText, { color: theme.ink }]}>바로 시작하기</Text>
          </Pressable>
          <Pressable
            style={styles.restore}
            onPress={() => router.push('/backup' as never)}
            accessibilityRole="button">
            <Text style={[styles.body, { color: theme.paper }]}>전에 쓰던 기록 가져오기</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ── C6: 과목 고르기 ──
  if (step === PICK_STEP) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.topBar}>
          <Pressable onPress={() => setStep(START_STEP)} hitSlop={10}>
            <Text style={styles.caption}>건너뛰기</Text>
          </Pressable>
        </View>
        <View style={styles.pickWrap}>
          <Text style={[styles.title, styles.left]}>무엇으로{'\n'}하루를 칠할까요?</Text>
          <Text style={styles.caption}>자주 하는 것을 골라 주세요. 색과 이름은 언제든 바꿀 수 있어요.</Text>
          <View style={styles.chips}>
            {names.map((n) => {
              const on = picked.includes(n);
              const c = colorOf(n);
              return (
                <Pressable
                  key={n}
                  onPress={() => setPicked((p) => (on ? p.filter((x) => x !== n) : [...p, n]))}
                  style={[styles.chip, on && { borderColor: c, backgroundColor: withAlpha(c, 0.12) }]}>
                  <View style={[styles.dot, { backgroundColor: c }]} />
                  <Text style={[styles.label, on && { color: subjectText(theme, c) }]}>{n}</Text>
                  {on ? <Ionicons name="checkmark" size={14} color={subjectText(theme, c)} /> : null}
                </Pressable>
              );
            })}
            <View style={[styles.chip, styles.addChip]}>
              <Ionicons name="add" size={14} color={theme.textSecondary} />
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="직접 추가"
                placeholderTextColor={theme.textSecondary}
                style={styles.addInput}
                onSubmitEditing={() => {
                  const n = draft.trim();
                  if (n && !names.includes(n)) {
                    setCustom((x) => [...x, n]);
                    setPicked((p) => [...p, n]);
                  }
                  setDraft('');
                }}
              />
            </View>
          </View>
          <View style={styles.previewCard}>
            <Text style={styles.label}>이렇게 칠해져요</Text>
            <MiniGrid
              day={sampleDay(
                {
                  3: ['a', 'a', 'a', 'a', 'p', 'p'],
                  4: ['p', 'p', 'p', 'p', 'p', 'p'],
                  5: ['p', 'p', 'p', null, 'p', 'p'],
                },
                demoIds,
              )}
              catMap={demoMap}
              rows={[3, 4, 5]}
              showColHeader={false}
            />
          </View>
        </View>
        <View style={styles.bottom}>
          <Text style={[styles.caption, styles.centerText]}>{picked.length}개 선택됨</Text>
          <Pressable style={styles.primary} onPress={() => setStep(START_STEP)}>
            <Text style={styles.primaryText}>다음</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ── 테마 고르기 ──
  if (step === THEME_STEP) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.topBar} />
        <ScrollView style={styles.themeScroll} contentContainerStyle={styles.themeWrap}>
          <Text style={[styles.title, styles.left]}>어떤 분위기로{'\n'}채워 볼까요?</Text>
          <Text style={styles.caption}>글씨체와 색이 함께 바뀌어요. 설정에서 언제든 바꿀 수 있어요.</Text>
          <ThemePicker />
        </ScrollView>
        <View style={styles.bottom}>
          <Pressable style={styles.primary} onPress={() => setStep(PICK_STEP)}>
            <Text style={styles.primaryText}>다음</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ── C2~C5: 소개 슬라이드 ──
  const slide = SLIDES[step];
  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.topBar}>
        <Pressable onPress={skip} hitSlop={10}>
          <Text style={styles.caption}>건너뛰기</Text>
        </Pressable>
      </View>
      <View style={styles.center}>
        <View style={styles.halo}>
          <View style={styles.illo}>
            {step === 0 ? (
              <MiniGrid
                day={sampleDay(
                  { 3: ['p', 'p', 'p', 'p', 'p', 'p'], 4: ['p', 'p', 'p', 'p', 'p', 'p'], 5: [null, null, null, 'p', 'p', 'p'] },
                  demoIds,
                )}
                catMap={demoMap}
                rows={[3, 4, 5, 6]}
                showColHeader={false}
              />
            ) : step === 1 ? (
              <View style={{ alignItems: 'center', gap: 10 }}>
                <TimeTimerDial size={130} minutes={25} remainingRatio={0.7} editable={false} pieColor={theme.dial} />
                <MiniGrid
                  day={sampleDay({ 8: ['a', 'a', 'p', 'p', 'p', 'p'] }, demoIds)}
                  catMap={demoMap}
                  rows={[8]}
                  nowIdx={8 * COLS + 1}
                  showColHeader={false}
                />
              </View>
            ) : step === 2 ? (
              <MiniGrid
                day={sampleDay(
                  { 3: ['a', 'a', 'a', 'a', 'p', 'p'], 5: [null, null, null, 'a', 'a', 'a'], 7: ['p', 'p', 'p', 'p', 'p', 'p'] },
                  demoIds,
                )}
                catMap={demoMap}
                rows={[3, 4, 5, 6, 7]}
                showColHeader={false}
              />
            ) : (
              <View style={{ gap: 8 }}>
                <Text style={styles.overline}>TOTAL TIME</Text>
                <Text style={styles.total}>10H 05M</Text>
                <View style={styles.stripe}>
                  {demoCats.map((c, i) => (
                    <View key={c.id} style={{ flex: 3 - (i % 3), backgroundColor: c.color }} />
                  ))}
                </View>
                <Text style={styles.caption}>계획 10시간 30분 · 96% 달성</Text>
              </View>
            )}
          </View>
        </View>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.body}>{slide.body}</Text>
      </View>
      <View style={styles.bottom}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View key={i} style={[styles.pageDot, i === step && styles.pageDotOn]} />
          ))}
        </View>
        <Pressable style={styles.primary} onPress={() => setStep(step + 1)}>
          <Text style={styles.primaryText}>{step === SLIDES.length - 1 ? '시작하기' : '다음'}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (theme: AppTheme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.screen, paddingHorizontal: Spacing.four },
    dark: { backgroundColor: theme.ink },
    restore: { paddingVertical: 12, alignItems: 'center' },
    topBar: { alignItems: 'flex-end', paddingVertical: Spacing.three },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
    centerText: { textAlign: 'center' },
    left: { textAlign: 'left' },
    halo: {
      width: 260,
      height: 260,
      borderRadius: 130,
      backgroundColor: theme.surface,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 24,
    },
    illo: {
      width: 240,
      padding: 14,
      borderRadius: PlannerRadius.card,
      backgroundColor: theme.card,
      ...theme.cardFx,
    },
    title: {
      fontFamily: PlannerSerif,
      fontSize: 26,
      lineHeight: 36,
      fontWeight: '600',
      color: theme.ink,
      textAlign: 'center',
    },
    body: { ...PlannerType.body, color: theme.textSecondary, textAlign: 'center' },
    caption: { ...PlannerType.caption, color: theme.textSecondary },
    label: { ...PlannerType.labelStrong, color: theme.ink },
    overline: { ...PlannerType.overline, letterSpacing: 2, color: theme.textTertiary },
    total: { ...PlannerType.display, color: theme.ink },
    stripe: { flexDirection: 'row', gap: 3, height: 8 },
    bottom: { gap: 14, paddingBottom: Spacing.three },
    dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
    pageDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.line },
    pageDotOn: { width: 18, backgroundColor: theme.ink },
    primary: {
      paddingVertical: 16,
      borderRadius: PlannerRadius.md,
      backgroundColor: theme.accent,
      ...theme.btnFx,
      alignItems: 'center',
    },
    primaryText: { ...PlannerType.bodyMedium, fontWeight: '700', color: theme.onAccent },
    pickWrap: { flex: 1, gap: 12 },
    themeScroll: { flex: 1 },
    themeWrap: { gap: 12, paddingBottom: Spacing.three },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: PlannerRadius.chip,
      borderWidth: 1,
      borderColor: theme.line,
    },
    addChip: { borderStyle: 'dashed' },
    addInput: { ...PlannerType.labelStrong, color: theme.ink, minWidth: 60, padding: 0 },
    dot: { width: 8, height: 8, borderRadius: 4 },
    previewCard: {
      marginTop: 12,
      padding: Spacing.three,
      gap: 10,
      borderRadius: PlannerRadius.card,
      backgroundColor: theme.card,
      ...theme.cardFx,
    },
    appIcon: {
      width: 72,
      height: 72,
      borderRadius: 18,
      backgroundColor: theme.blue,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
  });
