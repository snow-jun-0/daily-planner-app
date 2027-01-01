import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Divider,
  SettingsGroup,
  SettingsRow,
  SubHeader,
} from '@/components/planner/settings-ui';
import { Text } from '@/components/ui/text';
import type { AppTheme } from '@/constants/theme';
import { PlannerRadius, PlannerType, Spacing } from '@/constants/theme';
import { useTheme } from '@/constants/theme-context';
import { backupCounts, exportBackup, getLastBackupAt, pickBackup, restoreBackup } from '@/lib/backup';
import type { BackupData } from '@/lib/backup-file';
import { todayKey } from '@/lib/date';

function fmtWhen(ms: number): string {
  const d = new Date(ms);
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const day = key === todayKey() ? '오늘' : `${d.getMonth() + 1}월 ${d.getDate()}일`;
  const h = d.getHours();
  return `${day} ${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** E7 — 백업·복원 (+ E8 복원 확인) */
export default function BackupScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const [lastAt, setLastAt] = useState<number | null>(null);
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [busy, setBusy] = useState(false);
  /** 고른 백업. 있으면 덮어쓰기 확인 창을 띄운다 */
  const [picked, setPicked] = useState<BackupData | null>(null);

  const reload = useCallback(() => {
    void getLastBackupAt().then(setLastAt);
    void backupCounts().then(setCounts);
  }, []);
  useFocusEffect(reload);

  /** 공유 시트·파일 선택·복원은 한 번에 하나만 */
  const run = async (title: string, job: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await job();
    } catch (e) {
      Alert.alert(title, e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const exportNow = () =>
    run('백업하지 못했어요', async () => {
      await exportBackup();
      reload();
    });

  const pick = () =>
    run('불러오지 못했어요', async () => {
      setPicked(await pickBackup());
    });

  const restore = () =>
    run('복원하지 못했어요', async () => {
      const data = picked;
      setPicked(null);
      if (data) await restoreBackup(data);
    });

  const items = counts
    ? [
        { label: '할 일', value: `${counts.tasks}개` },
        { label: '일정', value: `${counts.events}개` },
        { label: '메모', value: `${counts.memos}개` },
        { label: 'D-Day', value: `${counts.ddays}개` },
        { label: '타임테이블', value: `${counts.timetableDays}일` },
      ]
    : [];

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <SubHeader title="백업 · 복원" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name="save-outline" size={30} color={theme.textSecondary} />
          </View>
          <Text style={styles.heroTitle}>이 기기에만 저장 중</Text>
          <Text style={styles.caption}>
            {lastAt ? `마지막 백업 파일 · ${fmtWhen(lastAt)}` : '아직 백업 파일을 만들지 않았어요'}
          </Text>
          <Pressable style={styles.primaryBtn} onPress={() => void exportNow()} disabled={busy}>
            <Text style={styles.primaryText}>백업 파일 내보내기</Text>
          </Pressable>
        </View>

        <SettingsGroup label="백업 항목">
          {items.map((it, i) => (
            <View key={it.label}>
              {i > 0 ? <Divider /> : null}
              <SettingsRow title={it.label} value={it.value} />
            </View>
          ))}
        </SettingsGroup>

        <SettingsGroup label="복원">
          <SettingsRow
            icon="folder-open-outline"
            title="백업 파일 불러오기"
            subtitle="이 기기의 기록을 백업으로 바꿔요"
            onPress={() => void pick()}
          />
        </SettingsGroup>

        <Text style={[styles.caption, styles.center]}>
          앱을 지우면 기록도 사라져요. 백업 파일을 드라이브 같은 안전한 곳에 저장해 두세요.
        </Text>
      </ScrollView>

      <Modal visible={picked != null} transparent animationType="fade" onRequestClose={() => setPicked(null)}>
        <View style={styles.backdrop}>
          <View style={styles.dialog}>
            <View style={styles.warnIcon}>
              <Ionicons name="warning-outline" size={24} color={theme.red} />
            </View>
            <Text style={styles.dialogTitle}>백업으로 덮어쓸까요?</Text>
            <Text style={[styles.caption, styles.center]}>
              이 기기의 모든 기록과 설정이 백업으로 교체되고 앱이 다시 켜져요. 되돌릴 수 없어요.
            </Text>
            <View style={styles.dialogBtns}>
              <Pressable style={styles.cancelBtn} onPress={() => setPicked(null)}>
                <Text style={styles.cancelText}>취소</Text>
              </Pressable>
              <Pressable style={styles.dangerBtn} onPress={() => void restore()}>
                <Text style={styles.dangerText}>복원</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const makeStyles = (theme: AppTheme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.screen },
    content: { padding: Spacing.three, gap: Spacing.four, paddingBottom: Spacing.six },
    caption: { ...PlannerType.caption, color: theme.textSecondary },
    center: { textAlign: 'center' },
    hero: {
      backgroundColor: theme.card,
      borderRadius: PlannerRadius.card,
      padding: Spacing.four,
      alignItems: 'center',
      gap: 6,
      ...theme.cardFx,
    },
    heroIcon: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: theme.surface,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 6,
    },
    heroTitle: { ...PlannerType.titleM, color: theme.ink },
    primaryBtn: {
      alignSelf: 'stretch',
      marginTop: 14,
      paddingVertical: 15,
      borderRadius: PlannerRadius.md,
      backgroundColor: theme.accent,
      ...theme.btnFx,
      alignItems: 'center',
    },
    primaryText: { ...PlannerType.bodyMedium, fontWeight: '700', color: theme.onAccent },
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.4)',
      justifyContent: 'center',
      padding: Spacing.four,
    },
    dialog: {
      backgroundColor: theme.sheet,
      borderRadius: PlannerRadius.lg,
      padding: Spacing.four,
      alignItems: 'center',
      gap: 8,
    },
    warnIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: theme.redSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8,
    },
    dialogTitle: { ...PlannerType.titleM, color: theme.ink },
    dialogBtns: { flexDirection: 'row', gap: 10, marginTop: 14, alignSelf: 'stretch' },
    cancelBtn: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: PlannerRadius.md,
      backgroundColor: theme.surface,
      alignItems: 'center',
    },
    cancelText: { ...PlannerType.bodyMedium, fontWeight: '700', color: theme.ink },
    dangerBtn: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: PlannerRadius.md,
      backgroundColor: theme.red,
      alignItems: 'center',
    },
    dangerText: { ...PlannerType.bodyMedium, fontWeight: '700', color: theme.onAccent },
  });
