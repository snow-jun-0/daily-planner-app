import { LinearGradient } from 'expo-linear-gradient';
import { useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';

import { withAlpha } from '@/components/planner/mini-grid';
import { useTheme } from '@/constants/theme-context';
import { PALETTES } from '@/lib/timetable';

/** 기울어진 하루 격자. 숫자=팔레트 자리, .=빈칸 */
const ROWS = [
  '..222..1',
  '000..333',
  '0000.33.',
  '.0055511',
  '666..511',
  '66.44477',
  '.3344.77',
  '333.0000',
  '11..2200',
  '1116.22.',
  '..66.555',
];
const COLS = ROWS[0].length;
const GAP = 7;
const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

/** 첫 화면 배경 — 하루 격자가 한 칸씩 색칠된다. 아래쪽은 글자가 읽히게 단색으로 잠긴다. */
export function LoginBackdrop() {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const still = useReducedMotion();
  const look = useMemo(
    () =>
      theme.isDark
        ? {
            sky: ['#1A1D3A', '#171A2B', '#0E0F14'] as const,
            base: '#0E0F14',
            empty: 'rgba(255,255,255,0.06)',
            colors: PALETTES.neon.colors,
          }
        : {
            sky: ['#AFC4F5', '#D9CDF3', '#FBE3E4'] as const,
            base: '#FFFFFF',
            empty: 'rgba(255,255,255,0.5)',
            colors: PALETTES.glass.colors,
          },
    [theme.isDark],
  );
  const size = (width * 1.3) / COLS;

  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: look.base, overflow: 'hidden' }]}
      pointerEvents="none">
      <LinearGradient colors={look.sky} style={[styles.top, { height: height * 0.7 }]} />
      <View style={[styles.grid, { left: -width * 0.15, top: -size * 0.9, width: width * 1.3 }]}>
        {ROWS.map((row, r) =>
          [...row].map((ch, c) => (
            <View key={`${r}-${c}`} style={{ width: size, height: size, padding: GAP / 2 }}>
              <View style={[styles.cell, { backgroundColor: look.empty }]}>
                {ch === '.' ? null : (
                  <Animated.View
                    style={[
                      styles.fill,
                      { backgroundColor: look.colors[Number(ch)] },
                      still
                        ? null
                        : {
                            // 왼쪽 위에서 오른쪽 아래로 번지듯 칠해진다
                            animationName: {
                              from: { opacity: 0, transform: [{ scale: 0.4 }] },
                              to: { opacity: 1, transform: [{ scale: 1 }] },
                            },
                            animationDuration: 520,
                            animationDelay: 200 + (r * 1.4 + c) * 75,
                            animationFillMode: 'backwards',
                            animationTimingFunction: EASE_OUT,
                          },
                    ]}
                  />
                )}
              </View>
            </View>
          )),
        )}
      </View>
      <LinearGradient
        colors={[withAlpha(look.base, 0), withAlpha(look.base, 0.86), look.base]}
        locations={[0, 0.62, 1]}
        style={[styles.fade, { top: height * 0.24, height: height * 0.3 }]}
      />
      <View style={[styles.fade, { top: height * 0.54 - 1, bottom: 0, backgroundColor: look.base }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 0, right: 0, top: 0 },
  grid: {
    position: 'absolute',
    flexDirection: 'row',
    flexWrap: 'wrap',
    transform: [{ rotate: '-10deg' }],
  },
  cell: { flex: 1, borderRadius: 13, overflow: 'hidden' },
  fill: { flex: 1, borderRadius: 13 },
  fade: { position: 'absolute', left: 0, right: 0 },
});
