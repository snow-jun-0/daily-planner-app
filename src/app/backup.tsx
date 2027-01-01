import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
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
import {
  connectCloud,
  disconnectCloud,
  getCloudState,
  keepThisDevice,
  listCloudBackups,
  restoreCloud,
  saveNow,
  subscribeCloud,
} from '@/lib/cloud-backup';
import type { CloudFile } from '@/lib/cloud-rules';
import { todayKey } from '@/lib/date';

function fmtWhen(ms: number): string {
  const d = new Date(ms);
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const day = key === todayKey() ? '오늘' : `${d.getMonth() + 1}월 ${d.getDate()}일`;
  const h = d.getHours();
  return `${day} ${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** E7 — 백업·복원: 구글 자동 저장 + 파일 (+ E8 복원 확인) */
export default function BackupScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const cloud = useSyncExternalStore(subscribeCloud, getCloudState, getCloudState);
  const [fileAt, setFileAt] = useState<number | null>(null);
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [busy, setBusy] = useState(false);
  /** 복원 확인 창 — 확인하면 실행할 일 */
  const [confirm, setConfirm] = useState<{ from: string; run: () => Promise<void> } | null>(null);
  /** 되돌리기 목록 */
  const [history, setHistory] = useState<CloudFile[] | null>(null);

  const reload = useCallback(() => {
    void getLastBackupAt().then(setFileAt);
    void backupCounts().then(setCounts);
  }, []);
  useFocusEffect(reload);

  /** 연결·저장·복원은 한 번에 하나만 */
  const run = async (title: string, job: () => Promise<unknown>) => {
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

  const connect = () => run('연결하지 못했어요', connectCloud);

  const askRestore = (file: CloudFile) => {
    setHistory(null);
    setConfirm({
      from: `${fmtWhen(Date.parse(file.modifiedTime))}에 저장한 기록으로`,
      run: () => restoreCloud(file),
    });
  };

  const disconnect = () =>
    Alert.alert('구글 연결을 끊을까요?', '이 폰의 기록은 그대로 남고, 자동 저장만 멈춰요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '백업도 지우고 끊기',
        style: 'destructive',
        onPress: () => void run('끊지 못했어요', () => disconnectCloud(true)),
      },
      { text: '연결만 끊기', onPress: () => void run('끊지 못했어요', () => disconnectCloud(false)) },
    ]);

  const pick = () =>
    run('불러오지 못했어요', async () => {
      const data = await pickBackup();
      if (data) setConfirm({ from: '고른 백업 파일로', run: () => restoreBackup(data) });
    });

  const exportNow = () =>
    run('백업하지 못했어요', async () => {
      await exportBackup();
      reload();
    });

  const restore = () => {
    const job = confirm?.run;
    setConfirm(null);
    if (job) void run('복원하지 못했어요', job);
  };

  const items = counts
    ? [
        { label: '할 일', value: `${counts.tasks}개` },
        { label: '일정', value: `${counts.events}개` },
        { label: '메모', value: `${counts.memos}개` },
        { label: 'D-Day', value: `${counts.ddays}개` },
        { label: '타임테이블', value: `${counts.timetableDays}일` },
      ]
    : [];
  const { saved, foreign } = cloud;
  const working = busy || cloud.busy;
  const needConnect = !saved || /다시 연결/.test(cloud.error ?? '');

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <SubHeader title="백업 · 복원" />
      <ScrollView contentContainerStyle={styles.content}>
        {foreign ? (
          <View style={styles.hero}>
            <View style={styles.heroIcon}>
              <Ionicons name="phone-portrait-outline" size={28} color={theme.textSecondary} />
            </View>
            <Text style={styles.heroTitle}>전에 저장한 기록이 있어요</Text>
            <Text style={[styles.caption, styles.center]}>
              {fmtWhen(Date.parse(foreign.modifiedTime))}에 다른 폰이나 예전에 설치한 앱에서 저장했어요.
              어떤 기록으로 이어 갈까요?
            </Text>
            <Pressable style={styles.primaryBtn} onPress={() => askRestore(foreign)} disabled={working}>
              <Text style={styles.primaryText}>그 기록 가져오기</Text>
            </Pressable>
            <Pressable
              style={styles.ghostBtn}
              onPress={() => void run('저장하지 못했어요', keepThisDevice)}
              disabled={working}>
              <Text style={styles.ghostText}>지금 이 폰 기록으로 계속하기</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.hero}>
            <View style={styles.heroIcon}>
              <Ionicons
                name={saved ? (cloud.error ? 'cloud-offline-outline' : 'cloud-done-outline') : 'cloud-upload-outline'}
                size={30}
                color={theme.textSecondary}
              />
            </View>
            <Text style={styles.heroTitle}>
              {!saved ? '구글에 자동 저장' : cloud.error ? '저장하지 못했어요' : '자동 저장 중'}
            </Text>
            {saved ? (
              <>
                <Text style={styles.caption}>{saved.email}</Text>
                <Text style={[styles.caption, styles.center, cloud.error ? { color: theme.red } : null]}>
                  {cloud.busy
                    ? '저장하는 중…'
                    : (cloud.error ??
                      (saved.lastAt ? `마지막 저장 · ${fmtWhen(saved.lastAt)}` : '아직 저장할 기록이 없어요'))}
                </Text>
              </>
            ) : (
              <Text style={[styles.caption, styles.center]}>
                한 번만 연결하면 기록이 바뀔 때마다 내 구글 드라이브에 알아서 저장돼요. 폰을 바꿔도 그대로
                이어서 쓸 수 있어요.
              </Text>
            )}
            <Pressable
              style={[styles.primaryBtn, working && styles.dim]}
              onPress={() => void (needConnect ? connect() : run('저장하지 못했어요', saveNow))}
              disabled={working}>
              <Text style={styles.primaryText}>
                {!saved ? '구글 계정 연결하기' : needConnect ? '다시 연결하기' : '지금 저장'}
              </Text>
            </Pressable>
          </View>
        )}

        {saved ? (
          <SettingsGroup label="구글 백업">
            <SettingsRow
              icon="time-outline"
              title="이전 기록으로 되돌리기"
              subtitle="최근 7일 치를 날마다 하나씩 남겨 둬요"
              onPress={() => void run('불러오지 못했어요', async () => setHistory(await listCloudBackups()))}
            />
            <Divider />
            <SettingsRow icon="log-out-outline" title="연결 끊기" onPress={disconnect} />
          </SettingsGroup>
        ) : null}

        <SettingsGroup label="저장되는 기록">
          {items.map((it, i) => (
            <View key={it.label}>
              {i > 0 ? <Divider /> : null}
              <SettingsRow title={it.label} value={it.value} />
            </View>
          ))}
        </SettingsGroup>

        <SettingsGroup label="파일로 백업">
          <SettingsRow
            icon="share-outline"
            title="백업 파일 내보내기"
            subtitle={fileAt ? `마지막으로 만든 파일 · ${fmtWhen(fileAt)}` : '구글 계정 없이 직접 보관할 때'}
            onPress={() => void exportNow()}
          />
          <Divider />
          <SettingsRow
            icon="folder-open-outline"
            title="백업 파일 불러오기"
            subtitle="이 폰의 기록을 백업으로 바꿔요"
            onPress={() => void pick()}
          />
        </SettingsGroup>

        {!saved ? (
          <Text style={[styles.caption, styles.center]}>
            백업하지 않고 앱을 지우면 기록도 사라져요.
          </Text>
        ) : null}
      </ScrollView>

      <Modal visible={history != null} transparent animationType="fade" onRequestClose={() => setHistory(null)}>
        <View style={styles.backdrop}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>어느 때로 되돌릴까요?</Text>
            <View style={styles.list}>
              {history?.length ? (
                history.map((f, i) => (
                  <View key={f.id}>
                    {i > 0 ? <Divider /> : null}
                    <SettingsRow title={fmtWhen(Date.parse(f.modifiedTime))} onPress={() => askRestore(f)} />
                  </View>
                ))
              ) : (
                <Text style={[styles.caption, styles.center]}>아직 저장된 백업이 없어요.</Text>
              )}
            </View>
            <View style={styles.dialogBtns}>
              <Pressable style={styles.cancelBtn} onPress={() => setHistory(null)}>
                <Text style={styles.cancelText}>닫기</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={confirm != null} transparent animationType="fade" onRequestClose={() => setConfirm(null)}>
        <View style={styles.backdrop}>
          <View style={styles.dialog}>
            <View style={styles.warnIcon}>
              <Ionicons name="warning-outline" size={24} color={theme.red} />
            </View>
            <Text style={styles.dialogTitle}>백업으로 덮어쓸까요?</Text>
            <Text style={[styles.caption, styles.center]}>
              이 폰의 기록과 설정이 모두 {confirm?.from} 바뀌고 앱이 다시 켜져요. 되돌릴 수 없어요.
            </Text>
            <View style={styles.dialogBtns}>
              <Pressable style={styles.cancelBtn} onPress={() => setConfirm(null)}>
                <Text style={styles.cancelText}>취소</Text>
              </Pressable>
              <Pressable style={styles.dangerBtn} onPress={restore}>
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
    dim: { opacity: 0.5 },
    ghostBtn: { alignSelf: 'stretch', paddingVertical: 12, alignItems: 'center' },
    ghostText: { ...PlannerType.bodyMedium, color: theme.textSecondary },
    list: { alignSelf: 'stretch' },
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
