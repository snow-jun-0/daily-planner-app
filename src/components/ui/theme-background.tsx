import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/constants/theme-context';

/** 모든 화면 뒤에 깔리는 바탕. 그라데이션 테마면 그라데이션을 그린다. */
export function ThemeBackground({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.fill, { backgroundColor: theme.paper }]}>
      {theme.gradient ? (
        <LinearGradient colors={theme.gradient} style={StyleSheet.absoluteFill} />
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
