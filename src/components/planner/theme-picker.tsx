import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text as RNText, View } from 'react-native';

import { withAlpha } from './mini-grid';

import { Text } from '@/components/ui/text';
import type { AppTheme, AppThemeId } from '@/constants/theme';
import { PlannerRadius, PlannerType, THEME_IDS, THEME_INFO, THEMES, themedTextStyle } from '@/constants/theme';
import { useTheme, useThemeControl } from '@/constants/theme-context';
import { setPrefs } from '@/lib/settings';
import { FOCUS_CATEGORY, loadCategories, PALETTES, recolorCategories, saveCategories, type PaletteId } from '@/lib/timetable';

/** 앱 테마와 짝이 되는 과목 색 팔레트 */
export const THEME_PALETTE: Record<AppThemeId, PaletteId> = {
  clean: 'base',
  glass: 'glass',
  diary: 'diary',
  dark: 'neon',
};

/** 미리보기 칸: a=실제, p=계획, .=빈칸 (뒤 숫자는 팔레트 순서) */
const PREVIEW = ['a0', 'a0', 'a0', 'p0', '.', '.', '.', 'a3', 'a3', 'a3', 'p3', 'p3', 'p1', 'p1', 'p1', '.', '.', '.'];

/** 앱 테마 고르기 — 고르면 앱 색·글씨체·카드 모양과 과목 색이 함께 바뀐다 */
export function ThemePicker({ onPicked }: { onPicked?: (palette: PaletteId) => void }) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const { appTheme, setAppTheme } = useThemeControl();

  async function choose(id: AppThemeId) {
    if (id === appTheme) return;
    setAppTheme(id);
    const palette = THEME_PALETTE[id];
    await setPrefs({ palette });
    const cats = await loadCategories();
    // 온보딩 중엔 아직 과목이 없다 — 저장하면 온보딩을 마친 것으로 처리된다
    if (cats.some((c) => c.id !== FOCUS_CATEGORY.id))
      await saveCategories(recolorCategories(cats, palette));
    onPicked?.(palette);
  }

  return (
    <View style={styles.grid}>
      {THEME_IDS.map((id) => {
        const on = id === appTheme;
        return (
          <Pressable
            key={id}
            onPress={() => void choose(id)}
            style={[styles.item, on && styles.itemOn]}
            accessibilityRole="radio"
            accessibilityLabel={`${THEME_INFO[id].name} 테마, ${THEME_INFO[id].desc}`}
            accessibilityState={{ selected: on }}>
            <Preview t={THEMES[id]} colors={PALETTES[THEME_PALETTE[id]].colors} />
            <View style={styles.foot}>
              <View style={styles.footText}>
                <Text style={styles.name}>{THEME_INFO[id].name}</Text>
                <Text style={styles.desc}>{THEME_INFO[id].desc}</Text>
              </View>
              {on ? <Ionicons name="checkmark-circle" size={20} color={theme.ink} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** 지금 테마와 상관없이 그 테마의 색과 글씨체로 그린 작은 화면 */
function Preview({ t, colors }: { t: AppTheme; colors: readonly string[] }) {
  const text = (size: number, color: string) =>
    themedTextStyle({ ...PlannerType.titleM, fontSize: size, lineHeight: Math.round(size * 1.4), color }, t.font);
  return (
    <View style={[previewStyles.screen, { backgroundColor: t.paper }]}>
      {t.gradient ? <LinearGradient colors={t.gradient} style={StyleSheet.absoluteFill} /> : null}
      <View style={[previewStyles.card, { backgroundColor: t.card }, t.cardFx]}>
        <RNText style={text(16, t.ink)}>3H 04M</RNText>
        <View style={previewStyles.cells}>
          {PREVIEW.map((c, i) => {
            const color = colors[Number(c[1] ?? 0)];
            return (
              <View
                key={i}
                style={[
                  previewStyles.cell,
                  c[0] === 'a'
                    ? { backgroundColor: color }
                    : c[0] === 'p'
                      ? { backgroundColor: withAlpha(color, 0.28), borderColor: color, borderWidth: 1 }
                      : { backgroundColor: t.surface },
                ]}
              />
            );
          })}
        </View>
        <View style={[previewStyles.button, { backgroundColor: t.accent }, t.btnFx]}>
          <RNText style={[text(10, t.onAccent)]}>집중 시작</RNText>
        </View>
      </View>
    </View>
  );
}

const previewStyles = StyleSheet.create({
  screen: { padding: 12, overflow: 'hidden', borderRadius: PlannerRadius.md },
  card: { padding: 10, gap: 6, borderRadius: PlannerRadius.md },
  cells: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
  cell: { width: '15%', flexGrow: 1, height: 11, borderRadius: 3 },
  button: { alignItems: 'center', justifyContent: 'center', height: 22, borderRadius: 7 },
});

const makeStyles = (theme: AppTheme) =>
  StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    item: {
      width: '47%',
      flexGrow: 1,
      padding: 6,
      gap: 8,
      borderRadius: PlannerRadius.lg,
      borderWidth: 2,
      borderColor: 'transparent',
      backgroundColor: theme.card,
    },
    itemOn: { borderColor: theme.ink },
    foot: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingBottom: 4 },
    footText: { flex: 1 },
    name: { ...PlannerType.labelStrong, color: theme.ink },
    desc: { ...PlannerType.caption, color: theme.textSecondary },
  });
