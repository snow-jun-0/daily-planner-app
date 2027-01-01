import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { requestPinWidget } from 'react-native-android-widget';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SubHeader } from '@/components/planner/settings-ui';
import { StyleChips, WidgetStage } from '@/components/planner/widget-style-picker';
import { Text } from '@/components/ui/text';
import type { AppTheme } from '@/constants/theme';
import { PlannerRadius, PlannerType, Spacing } from '@/constants/theme';
import { useTheme } from '@/constants/theme-context';
import { loadWidgetData, type WidgetData } from '@/lib/widget-data';
import { setPendingStyle, type WidgetStyle } from '@/lib/widget-style';
import { WIDGET_NAMES, WIDGETS, type WidgetName } from '@/widgets/catalog';

/** 홈 화면 위젯 모음 — 내 기록으로 미리 보고 바로 추가 */
export default function WidgetsScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const { width } = useWindowDimensions();
  const [data, setData] = useState<WidgetData | null>(null);
  const [style, setStyle] = useState<WidgetStyle>('app');

  useFocusEffect(
    useCallback(() => {
      void loadWidgetData().then(setData);
    }, []),
  );

  async function add(name: WidgetName) {
    await setPendingStyle(name, style);
    const ok = await requestPinWidget({ widgetName: name }).catch(() => false);
    if (!ok)
      Alert.alert(
        '홈 화면에서 추가해 주세요',
        '홈 화면 빈 곳을 길게 누르고 위젯 › 데일리 플래너에서 고를 수 있어요.',
      );
  }

  const inner = Math.min(width, 480) - Spacing.three * 2 - 28;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <SubHeader title="홈 화면 위젯" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.hint}>
          스타일을 고르고 추가를 누르면 홈 화면에 놓여요. 놓은 뒤에는 위젯을 길게 눌러 크기와 스타일을
          바꿀 수 있어요.
        </Text>
        <StyleChips value={style} onChange={setStyle} />
        {data
          ? WIDGET_NAMES.map((name) => (
              <View key={name} style={styles.item}>
                <WidgetStage name={name} data={data} style={style} width={inner} />
                <View style={styles.row}>
                  <View style={styles.info}>
                    <Text style={styles.name}>
                      {WIDGETS[name].label} <Text style={styles.size}>{WIDGETS[name].size}</Text>
                    </Text>
                    <Text style={styles.desc}>{WIDGETS[name].desc}</Text>
                  </View>
                  <Pressable
                    style={styles.add}
                    onPress={() => void add(name)}
                    accessibilityLabel={`${WIDGETS[name].label} 위젯 추가`}>
                    <Text style={styles.addText}>추가</Text>
                  </Pressable>
                </View>
              </View>
            ))
          : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (theme: AppTheme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.screen },
    content: { padding: Spacing.three, gap: 20, paddingBottom: 48 },
    hint: { ...PlannerType.label, color: theme.textSecondary },
    item: { gap: 10 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4 },
    info: { flex: 1 },
    name: { ...PlannerType.bodyMedium, fontSize: 15, fontWeight: '700', color: theme.ink },
    size: { ...PlannerType.caption, color: theme.textTertiary },
    desc: { ...PlannerType.caption, color: theme.textSecondary },
    add: {
      paddingVertical: 9,
      paddingHorizontal: 18,
      borderRadius: PlannerRadius.chip,
      backgroundColor: theme.accent,
      ...theme.btnFx,
    },
    addText: { ...PlannerType.labelStrong, color: theme.onAccent },
  });
