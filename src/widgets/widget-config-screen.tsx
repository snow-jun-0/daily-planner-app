import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { WidgetConfigurationScreenProps } from 'react-native-android-widget';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { StylePicker } from '@/components/planner/widget-style-picker';
import { Text } from '@/components/ui/text';
import { ThemeBackground } from '@/components/ui/theme-background';
import type { AppTheme } from '@/constants/theme';
import { PlannerRadius, PlannerType } from '@/constants/theme';
import { PlannerThemeProvider, useTheme } from '@/constants/theme-context';
import { loadWidgetData, type WidgetData } from '@/lib/widget-data';
import { getWidgetStyle, setWidgetStyle, type WidgetStyle } from '@/lib/widget-style';
import { renderWidget } from '@/lib/widget-sync';
import { WIDGETS, type WidgetName } from '@/widgets/catalog';

/** 홈 화면에서 위젯을 길게 눌러 여는 설정 — 이 위젯만의 스타일 고르기 */
export function WidgetConfigScreen(props: WidgetConfigurationScreenProps) {
  return (
    <SafeAreaProvider>
      <PlannerThemeProvider>
        <ThemeBackground>
          <Body {...props} />
        </ThemeBackground>
      </PlannerThemeProvider>
    </SafeAreaProvider>
  );
}

function Body({ widgetInfo, renderWidget: render, setResult }: WidgetConfigurationScreenProps) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const [data, setData] = useState<WidgetData | null>(null);
  const [style, setStyle] = useState<WidgetStyle>('app');
  const name = widgetInfo.widgetName as WidgetName;

  useEffect(() => {
    void loadWidgetData().then(setData);
    void getWidgetStyle(widgetInfo.widgetId).then(setStyle);
  }, [widgetInfo.widgetId]);

  async function done() {
    await setWidgetStyle(widgetInfo.widgetId, style);
    render(await renderWidget(widgetInfo, data ?? (await loadWidgetData())));
    setResult('ok');
  }

  return (
    <SafeAreaView style={styles.root}>
      <Text style={styles.title}>{WIDGETS[name]?.label ?? '위젯'} 스타일</Text>
      <ScrollView contentContainerStyle={styles.content}>
        {data ? <StylePicker name={name} data={data} value={style} onChange={setStyle} /> : null}
      </ScrollView>
      <View style={styles.footer}>
        <Pressable style={styles.cancel} onPress={() => setResult('cancel')}>
          <Text style={styles.cancelText}>취소</Text>
        </Pressable>
        <Pressable style={styles.ok} onPress={() => void done()}>
          <Text style={styles.okText}>이 스타일로</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (theme: AppTheme) =>
  StyleSheet.create({
    root: { flex: 1 },
    title: { ...PlannerType.titleM, color: theme.ink, padding: 20, paddingBottom: 8 },
    content: { padding: 20, paddingTop: 8 },
    footer: { flexDirection: 'row', gap: 10, padding: 20, paddingTop: 10 },
    cancel: {
      paddingHorizontal: 22,
      justifyContent: 'center',
      borderRadius: PlannerRadius.md,
      backgroundColor: theme.surface,
    },
    cancelText: { ...PlannerType.bodyMedium, color: theme.ink },
    ok: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 15,
      borderRadius: PlannerRadius.md,
      backgroundColor: theme.accent,
      ...theme.btnFx,
    },
    okText: { ...PlannerType.bodyMedium, fontWeight: '700', color: theme.onAccent },
  });
