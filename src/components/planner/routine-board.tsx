import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { withAlpha } from '@/components/planner/mini-grid';
import { THEME_PALETTE } from '@/components/planner/theme-picker';
import { Text } from '@/components/ui/text';
import type { AppTheme } from '@/constants/theme';
import { PlannerType } from '@/constants/theme';
import { useTheme } from '@/constants/theme-context';
import { blocksForDay, boardRange, fmtClock, type Routine } from '@/lib/routine-layout';
import { PALETTES } from '@/lib/timetable';

export const DAY_NAMES = ['월', '화', '수', '목', '금', '토', '일'];
const HOUR_H = 46;

export function routineColors(theme: AppTheme): readonly string[] {
  return PALETTES[THEME_PALETTE[theme.id]].colors;
}
export function routineColor(theme: AppTheme, i: number): string {
  const colors = routineColors(theme);
  return colors[i % colors.length];
}

type Props = {
  routines: Routine[];
  /** 오늘 요일 (월요일=0) */
  today: number;
  /** 지금 (그날 자정 기준 분, 새벽은 1440+) */
  nowMin: number;
  onPressRoutine: (routine: Routine) => void;
  /** 빈 자리 탭 → 그 요일·시각으로 새로 추가 */
  onPressEmpty: (day: number, start: number) => void;
};

/** 주간 시간표 — 매주 반복되는 수업·알바·운동·할 일 (피그마 Widget/1과 같은 모양) */
export function RoutineBoard({ routines, today, nowMin, onPressRoutine, onPressEmpty }: Props) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const range = boardRange(routines);
  const hours = Array.from({ length: range.to - range.from }, (_, i) => range.from + i);
  const y = (min: number) => ((min - range.from * 60) / 60) * HOUR_H;

  return (
    <View>
      <View style={styles.headRow}>
        <View style={styles.axis} />
        {DAY_NAMES.slice(0, range.days).map((d, i) => (
          <View key={d} style={[styles.head, i === today && styles.headToday]}>
            <Text style={[styles.headText, i === today && styles.headTextToday]}>{d}</Text>
          </View>
        ))}
      </View>
      <View style={[styles.body, { height: hours.length * HOUR_H }]}>
        <View style={styles.axis}>
          {hours.map((h) => (
            <Text key={h} style={styles.axisText}>
              {h % 12 || 12}
            </Text>
          ))}
        </View>
        <View style={styles.cols}>
          {DAY_NAMES.slice(0, range.days).map((d, day) => (
            <View key={d} style={[styles.col, day === today && styles.colToday]}>
              {hours.map((h) => (
                <Pressable
                  key={h}
                  style={styles.slot}
                  onPress={() => onPressEmpty(day, h * 60)}
                  accessibilityLabel={`${d}요일 ${fmtClock(h * 60)}에 추가`}
                />
              ))}
              {blocksForDay(routines, day).map((b) => {
                const c = routineColor(theme, b.routine.color);
                const height = y(b.end) - y(b.start) - 2;
                const text = theme.pastel ? theme.ink : theme.isDark ? c : '#FFFFFF';
                const isNow = day === today && nowMin >= b.start && nowMin < b.end;
                // 짧은 블록은 제목 한 줄만, 길면 제목 두 줄 + 장소
                const showPlace = !!b.routine.place && height >= 32;
                return (
                  <Pressable
                    key={b.key}
                    onPress={() => onPressRoutine(b.routine)}
                    accessibilityLabel={`${b.routine.title}, ${d}요일 ${fmtClock(b.start)}부터 ${fmtClock(b.end)}까지`}
                    style={[
                      styles.block,
                      {
                        top: y(b.start) + 1,
                        height,
                        left: `${(b.col / b.cols) * 100}%`,
                        width: `${100 / b.cols}%`,
                      },
                    ]}>
                    <View
                      style={[
                        styles.blockIn,
                        { backgroundColor: theme.isDark ? withAlpha(c, 0.3) : c },
                        isNow && styles.blockNow,
                      ]}>
                      <Text
                        style={[styles.blockTitle, { color: text }]}
                        numberOfLines={height >= (showPlace ? 48 : 32) ? 2 : 1}>
                        {b.routine.title}
                      </Text>
                      {showPlace ? (
                        <Text style={[styles.blockPlace, { color: text }]} numberOfLines={1}>
                          {b.routine.place}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const makeStyles = (theme: AppTheme) =>
  StyleSheet.create({
    headRow: { flexDirection: 'row' },
    axis: { width: 22 },
    axisText: {
      height: HOUR_H,
      ...PlannerType.caption,
      fontSize: 11,
      textAlign: 'right',
      paddingRight: 6,
      color: theme.textTertiary,
    },
    head: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 5,
      borderTopLeftRadius: 8,
      borderTopRightRadius: 8,
    },
    headToday: { backgroundColor: theme.surface },
    headText: { ...PlannerType.caption, color: theme.textSecondary },
    headTextToday: { color: theme.ink, fontWeight: '700' },
    body: { flexDirection: 'row' },
    cols: { flex: 1, flexDirection: 'row' },
    col: { flex: 1, borderBottomLeftRadius: 8, borderBottomRightRadius: 8 },
    colToday: { backgroundColor: theme.surface },
    slot: {
      height: HOUR_H,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.line,
    },
    block: { position: 'absolute', paddingHorizontal: 1 },
    blockIn: { flex: 1, borderRadius: 7, paddingHorizontal: 3, paddingVertical: 3, overflow: 'hidden' },
    blockNow: { borderWidth: 2, borderColor: theme.ink, paddingHorizontal: 1, paddingVertical: 1 },
    blockTitle: { ...PlannerType.caption, fontSize: 10.5, lineHeight: 14, letterSpacing: -0.4, fontWeight: '700' },
    blockPlace: { ...PlannerType.caption, fontSize: 9.5, lineHeight: 13, letterSpacing: -0.3 },
  });
