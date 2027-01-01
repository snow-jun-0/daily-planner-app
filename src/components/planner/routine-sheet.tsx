import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles as sheetStyles } from '@/components/planner/plan-sheet';
import { DAY_NAMES, routineColors } from '@/components/planner/routine-board';
import { Text, TextInput } from '@/components/ui/text';
import type { AppTheme } from '@/constants/theme';
import { PlannerRadius, PlannerType } from '@/constants/theme';
import { useTheme } from '@/constants/theme-context';
import { DAY_END, DAY_START, fmtClock, type Routine, type RoutineSlot } from '@/lib/routine-layout';
import { routineId } from '@/lib/routines';

const STEP = 5;

type Props = {
  /** 편집할 항목. 없으면 새로 추가 */
  routine?: Routine;
  /** 새로 추가할 때의 기본 요일·시간·색 */
  defaultSlot: RoutineSlot;
  defaultColor: number;
  onClose: () => void;
  onSave: (routine: Routine) => void;
  onDelete: () => void;
};

/** 매주 반복되는 것 추가·수정 시트. 열려 있는 동안만 마운트한다. */
export function RoutineSheet({ routine, defaultSlot, defaultColor, onClose, onSave, onDelete }: Props) {
  const theme = useTheme();
  const styles = useMemo(() => sheetStyles(theme), [theme]);
  const extra = useMemo(() => makeExtra(theme), [theme]);
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState(routine?.title ?? '');
  const [place, setPlace] = useState(routine?.place ?? '');
  const [color, setColor] = useState(routine?.color ?? defaultColor);
  const [slots, setSlots] = useState<RoutineSlot[]>(routine?.slots ?? [defaultSlot]);
  const ready = !!title.trim() && slots.some((s) => s.days.length);

  const patch = (i: number, next: RoutineSlot) =>
    setSlots((list) => list.map((s, k) => (k === i ? next : s)));

  const toggleDay = (i: number, d: number) => {
    const s = slots[i];
    patch(i, {
      ...s,
      days: s.days.includes(d) ? s.days.filter((x) => x !== d) : [...s.days, d].sort(),
    });
  };
  /** 시작을 옮기면 길이는 그대로 따라간다 */
  const moveStart = (i: number, min: number) => {
    const s = slots[i];
    const len = s.end - s.start;
    const start = Math.max(DAY_START, Math.min(DAY_END - len, s.start + min));
    patch(i, { ...s, start, end: start + len });
  };
  const moveEnd = (i: number, min: number) => {
    const s = slots[i];
    patch(i, { ...s, end: Math.max(s.start + STEP * 2, Math.min(DAY_END, s.end + min)) });
  };

  function save() {
    if (!ready) return;
    onSave({
      id: routine?.id ?? routineId(),
      title: title.trim(),
      place: place.trim() || undefined,
      color,
      slots: slots.filter((s) => s.days.length),
    });
  }

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="닫기" />
          <View style={[styles.sheet, extra.sheet, { paddingBottom: 20 + insets.bottom }]}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text style={styles.title}>{routine ? '시간표 수정' : '시간표에 추가'}</Text>
              <Pressable
                style={styles.closeBtn}
                onPress={onClose}
                hitSlop={8}
                accessibilityLabel="닫기">
                <Ionicons name="close" size={18} color={theme.ink} />
              </Pressable>
            </View>

            <ScrollView
              style={extra.scroll}
              contentContainerStyle={extra.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="예: 운영체제, 카페 알바, 헬스, 영단어 외우기"
                placeholderTextColor={theme.textTertiary}
                style={extra.input}
              />
              <TextInput
                value={place}
                onChangeText={setPlace}
                placeholder="장소나 메모 (선택)"
                placeholderTextColor={theme.textTertiary}
                style={extra.input}
              />

              {slots.map((s, i) => (
                <View key={i} style={extra.slot}>
                  <View style={extra.days}>
                    {DAY_NAMES.map((name, d) => {
                      const on = s.days.includes(d);
                      return (
                        <Pressable
                          key={name}
                          onPress={() => toggleDay(i, d)}
                          accessibilityRole="checkbox"
                          accessibilityLabel={`${name}요일`}
                          accessibilityState={{ checked: on }}
                          style={[extra.day, on && extra.dayOn]}>
                          <Text style={[extra.dayText, on && extra.dayTextOn]}>{name}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <TimeRow label="시작" min={s.start} onMove={(m) => moveStart(i, m)} extra={extra} />
                  <TimeRow label="끝" min={s.end} onMove={(m) => moveEnd(i, m)} extra={extra} />
                  {slots.length > 1 ? (
                    <Pressable
                      onPress={() => setSlots((list) => list.filter((_, k) => k !== i))}
                      hitSlop={6}
                      style={extra.removeSlot}>
                      <Text style={extra.removeText}>이 시간 빼기</Text>
                    </Pressable>
                  ) : null}
                </View>
              ))}
              <Pressable
                style={extra.addSlot}
                onPress={() => setSlots((list) => [...list, { ...list[list.length - 1], days: [] }])}>
                <Text style={extra.addSlotText}>+ 요일마다 시간이 다르면 추가</Text>
              </Pressable>

              <View style={extra.swatches}>
                {routineColors(theme).map((c, i) => (
                  <Pressable
                    key={c}
                    onPress={() => setColor(i)}
                    accessibilityRole="radio"
                    accessibilityLabel={`색 ${i + 1}`}
                    accessibilityState={{ selected: i === color }}
                    style={[extra.swatch, { backgroundColor: c }, i === color && { borderColor: theme.ink }]}
                  />
                ))}
              </View>
            </ScrollView>

            <View style={styles.footer}>
              {routine ? (
                <Pressable
                  style={styles.deleteBtn}
                  onPress={onDelete}
                  accessibilityLabel="시간표에서 삭제">
                  <Ionicons name="trash-outline" size={20} color={theme.red} />
                </Pressable>
              ) : null}
              <Pressable
                style={[styles.saveBtn, !ready && { opacity: 0.4 }]}
                onPress={save}
                disabled={!ready}>
                <Text style={styles.saveText}>저장</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function TimeRow({
  label,
  min,
  onMove,
  extra,
}: {
  label: string;
  min: number;
  onMove: (min: number) => void;
  extra: ReturnType<typeof makeExtra>;
}) {
  const btn = (text: string, m: number) => (
    <Pressable
      style={extra.step}
      onPress={() => onMove(m)}
      accessibilityLabel={`${label} ${text}`}>
      <Text style={extra.stepText}>{text}</Text>
    </Pressable>
  );
  return (
    <View style={extra.timeRow}>
      <Text style={extra.timeLabel}>{label}</Text>
      {btn('−1시간', -60)}
      {btn('−5분', -STEP)}
      <Text style={extra.time}>{fmtClock(min)}</Text>
      {btn('+5분', STEP)}
      {btn('+1시간', 60)}
    </View>
  );
}

const makeExtra = (theme: AppTheme) =>
  StyleSheet.create({
    sheet: { maxHeight: '92%' },
    scroll: { flexShrink: 1, flexGrow: 0 },
    content: { gap: 12 },
    input: {
      borderWidth: 1,
      borderColor: theme.line,
      borderRadius: PlannerRadius.md,
      paddingHorizontal: 16,
      paddingVertical: 12,
      color: theme.ink,
      ...PlannerType.body,
    },
    slot: { gap: 8, padding: 12, borderRadius: PlannerRadius.md, backgroundColor: theme.surface },
    days: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 },
    day: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: theme.line,
    },
    dayOn: { backgroundColor: theme.accent, borderColor: theme.accent },
    dayText: { ...PlannerType.labelStrong, color: theme.textSecondary },
    dayTextOn: { color: theme.onAccent },
    timeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    timeLabel: { width: 30, ...PlannerType.label, color: theme.textSecondary },
    time: {
      flex: 1,
      textAlign: 'center',
      ...PlannerType.bodyMedium,
      fontSize: 16,
      color: theme.ink,
    },
    step: {
      minHeight: 36,
      justifyContent: 'center',
      paddingHorizontal: 8,
      borderRadius: PlannerRadius.sm,
      borderWidth: 1,
      borderColor: theme.line,
    },
    stepText: { ...PlannerType.caption, color: theme.ink },
    removeSlot: { alignSelf: 'flex-end' },
    removeText: { ...PlannerType.caption, color: theme.red },
    addSlot: { alignSelf: 'flex-start', paddingVertical: 4 },
    addSlotText: { ...PlannerType.label, color: theme.textSecondary },
    swatches: { flexDirection: 'row', justifyContent: 'space-between' },
    swatch: { width: 32, height: 32, borderRadius: 16, borderWidth: 3, borderColor: 'transparent' },
  });
