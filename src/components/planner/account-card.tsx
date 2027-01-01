import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { AppTheme } from '@/constants/theme';
import { PlannerRadius, PlannerType, Spacing } from '@/constants/theme';
import { useTheme } from '@/constants/theme-context';
import { connectCloud, getCloudState, needsAttention, subscribeCloud } from '@/lib/cloud-backup';
import { formatWhen } from '@/lib/date';

/** 설정 맨 위 계정 — 로그인 전엔 눌러서 바로 로그인, 로그인한 뒤엔 자동 저장 상태 */
export function AccountCard() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const cloud = useSyncExternalStore(subscribeCloud, getCloudState, getCloudState);
  const [busy, setBusy] = useState(false);
  const { saved } = cloud;
  const attention = needsAttention(cloud);

  async function press() {
    if (saved) return router.push('/backup' as never);
    if (busy) return;
    setBusy(true);
    try {
      // 전에 저장한 기록이 있으면 어떻게 이어 갈지 고르러 간다
      if ((await connectCloud()) && getCloudState().foreign) router.push('/backup' as never);
    } catch (e) {
      Alert.alert('로그인하지 못했어요', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const status = !saved
    ? busy
      ? '로그인하는 중…'
      : '기록이 자동으로 저장되고, 폰을 바꿔도 이어 쓸 수 있어요'
    : cloud.busy
      ? '저장하는 중…'
      : cloud.foreign
        ? '다른 폰에서 저장한 기록이 있어요'
        : (cloud.error ?? (saved.lastAt ? `자동 저장 중 · ${formatWhen(saved.lastAt)}` : '자동 저장 켜짐'));

  return (
    <Pressable style={styles.card} onPress={() => void press()} accessibilityRole="button">
      <View style={styles.avatar}>
        {saved ? (
          <Text style={styles.initial}>{saved.email.slice(0, 1).toUpperCase()}</Text>
        ) : (
          <Ionicons name="logo-google" size={20} color={theme.ink} />
        )}
      </View>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {saved ? saved.email : 'Google 계정으로 로그인'}
        </Text>
        <Text style={[styles.status, attention && { color: theme.red }]}>{status}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={theme.textTertiary} />
    </Pressable>
  );
}

const makeStyles = (theme: AppTheme) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      padding: Spacing.three,
      borderRadius: PlannerRadius.card,
      backgroundColor: theme.card,
      ...theme.cardFx,
    },
    avatar: {
      width: 46,
      height: 46,
      borderRadius: 23,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.surface,
    },
    initial: { ...PlannerType.bodyMedium, fontSize: 19, lineHeight: 26, fontWeight: '700', color: theme.ink },
    info: { flex: 1, gap: 2 },
    name: { ...PlannerType.bodyMedium, fontSize: 15, fontWeight: '700', color: theme.ink },
    status: { ...PlannerType.caption, color: theme.textSecondary },
  });
