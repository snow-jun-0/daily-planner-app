import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/ui/text';
import type { AppTheme } from '@/constants/theme';
import { PlannerRadius, PlannerType } from '@/constants/theme';
import { useTheme } from '@/constants/theme-context';
import { getCloudState, needsAttention, subscribeCloud } from '@/lib/cloud-backup';

/** 자동 저장이 멈춰서 확인이 필요할 때만 오늘 화면에 뜨는 한 줄 */
export function CloudNotice() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const cloud = useSyncExternalStore(subscribeCloud, getCloudState, getCloudState);
  if (!needsAttention(cloud)) return null;
  return (
    <Pressable style={styles.row} onPress={() => router.push('/backup' as never)}>
      <Ionicons name="cloud-offline-outline" size={18} color={theme.amber} />
      <Text style={styles.text}>
        {cloud.foreign ? '다른 폰에서 저장한 기록이 있어요' : '구글 자동 저장이 멈췄어요'}
      </Text>
      <Text style={styles.action}>확인</Text>
    </Pressable>
  );
}

const makeStyles = (theme: AppTheme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 11,
      paddingHorizontal: 14,
      borderRadius: PlannerRadius.md,
      backgroundColor: theme.amberSoft,
    },
    text: { ...PlannerType.label, flex: 1, color: theme.ink },
    action: { ...PlannerType.labelStrong, color: theme.amber },
  });
