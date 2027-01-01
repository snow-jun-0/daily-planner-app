import { LinearGradient } from 'expo-linear-gradient';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { AppTheme } from '@/constants/theme';
import { PlannerRadius, PlannerType, THEME_IDS, THEME_INFO, THEMES } from '@/constants/theme';
import { useTheme } from '@/constants/theme-context';
import type { WidgetData } from '@/lib/widget-data';
import type { WidgetStyle } from '@/lib/widget-style';
import { WIDGETS, type WidgetName } from '@/widgets/catalog';
import { buildScene } from '@/widgets/scene';
import { WidgetPreview } from '@/widgets/widget-preview';

export const STYLE_OPTIONS: { key: WidgetStyle; label: string }[] = [
  { key: 'app', label: '앱 테마대로' },
  ...THEME_IDS.map((id) => ({ key: id, label: THEME_INFO[id].name })),
];

/** 배경화면 느낌의 바탕 위에 위젯 하나 (반투명 스타일이 비쳐 보이게) */
export function WidgetStage({
  name,
  data,
  style,
  width,
}: {
  name: WidgetName;
  data: WidgetData;
  style: WidgetStyle;
  /** 위젯을 그릴 폭 */
  width: number;
}) {
  const w = Math.min(width, WIDGETS[name].w);
  const h = (w * WIDGETS[name].h) / WIDGETS[name].w;
  const scene = buildScene(name, data, style === 'app' ? data.appTheme : style, w, h);
  return (
    <View style={stage.wrap}>
      <LinearGradient colors={THEMES.glass.gradient!} style={StyleSheet.absoluteFill} />
      <WidgetPreview scene={scene} />
    </View>
  );
}
const stage = StyleSheet.create({
  wrap: {
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: PlannerRadius.card,
    overflow: 'hidden',
  },
});

/** 위젯 스타일 고르기 — 고른 모양을 위에 크게 보여준다 */
export function StylePicker({
  name,
  data,
  value,
  onChange,
}: {
  name: WidgetName;
  data: WidgetData;
  value: WidgetStyle;
  onChange: (s: WidgetStyle) => void;
}) {
  return (
    <View style={{ gap: 16 }}>
      <WidgetStage name={name} data={data} style={value} width={300} />
      <StyleChips value={value} onChange={onChange} />
    </View>
  );
}

export function StyleChips({
  value,
  onChange,
}: {
  value: WidgetStyle;
  onChange: (s: WidgetStyle) => void;
}) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  return (
    <View style={styles.chips}>
      {STYLE_OPTIONS.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            style={[styles.chip, on && styles.chipOn]}>
            <Text style={[styles.chipText, on && styles.chipTextOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (theme: AppTheme) =>
  StyleSheet.create({
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
      paddingVertical: 9,
      paddingHorizontal: 14,
      borderRadius: PlannerRadius.chip,
      borderWidth: 1,
      borderColor: theme.line,
      backgroundColor: theme.card,
    },
    chipOn: { backgroundColor: theme.accent, borderColor: theme.accent },
    chipText: { ...PlannerType.labelStrong, color: theme.textSecondary },
    chipTextOn: { color: theme.onAccent },
  });
