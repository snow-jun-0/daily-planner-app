import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { SubHeader } from '@/components/planner/settings-ui';
import type { AppTheme } from '@/constants/theme';
import { PlannerType, Spacing } from '@/constants/theme';
import { useTheme } from '@/constants/theme-context';
import { CONTACT_EMAIL, LEGAL_EFFECTIVE_DATE, OPERATOR_NAME } from '@/lib/contact';

// ※ 초안. 출시 전 법적 검토 필요.
type Doc = { title: string; intro: string; sections: [string, string][] };

const contact = CONTACT_EMAIL || '[문의 이메일]';

const PRIVACY: Doc = {
  title: '개인정보처리방침',
  intro: `${OPERATOR_NAME}(이하 '운영자')는 데일리 플래너(이하 '앱') 이용자의 개인정보를 소중히 다루며, 「개인정보 보호법」 등 관련 법령을 지킵니다. 앱은 회원가입 없이 쓸 수 있고, 학습 기록은 이용자의 기기에 저장됩니다. 이용자가 구글 자동 백업을 켠 경우에만 이용자 본인의 Google Drive에도 저장되며, 어느 경우에도 운영자에게 전송되지 않습니다.`,
  sections: [
    [
      '1. 수집하는 개인정보',
      `· 학습 데이터(타임테이블, 시간표, 과목, 할 일, 일정, 메모, D-Day, 앱 설정)는 이용자의 기기에 저장되며 운영자가 수집하지 않습니다.
· 구글 자동 백업을 켠 경우: 어느 계정에 연결했는지 보여주기 위해 구글 계정 이메일 주소를 기기에만 저장합니다. 운영자는 이 주소를 수집하지 않습니다.
· 문의 시: 이용자가 보낸 이메일 주소와 문의 내용, 앱 버전·기기 모델`,
    ],
    [
      '2. 이용 목적',
      '이용자가 보낸 문의에 답하는 데에만 이용합니다.',
    ],
    [
      '3. 보유 및 이용 기간',
      '문의 내용은 응대를 마칠 때까지 보유한 뒤 지체 없이 삭제합니다. 다만 관계 법령에 따라 보존이 필요한 정보는 해당 기간 동안 보관합니다.',
    ],
    ['4. 제3자 제공', '운영자는 이용자의 개인정보를 제3자에게 제공하지 않습니다. 법령에 근거가 있는 경우는 예외로 합니다.'],
    [
      '5. 처리 위탁 및 국외 이전',
      '운영자는 학습 데이터의 처리를 외부 업체에 맡기지 않습니다. 이용자가 구글 자동 백업을 켜면 학습 데이터가 이용자 본인의 Google Drive 안 앱 전용 공간에 저장됩니다(보관 주체: Google LLC, 국외 서버에 저장될 수 있음). 앱은 자신이 만든 백업 파일에만 접근할 수 있고, 이용자의 다른 드라이브 파일은 볼 수 없습니다. 구글에서 받은 정보는 백업과 복원에만 쓰며, Google API 서비스 사용자 데이터 정책(제한적 사용 요건 포함)을 지킵니다. 또한 기기에서 Android 백업을 켜 두었다면 Android가 앱 데이터를 이용자의 구글 계정에 백업할 수 있습니다. 이용자가 보낸 문의 메일은 Google LLC의 Gmail로 받아 보관하며, 국외 서버에 저장될 수 있습니다.',
    ],
    [
      '6. 이용자의 권리',
      `이용자는 언제든지 자신의 개인정보를 열람·수정·삭제하거나 처리 정지를 요구할 수 있습니다.
· 기기 데이터 내보내기: 설정 › 백업 · 복원
· 기기 데이터 삭제: 설정 › 데이터 초기화 또는 앱 삭제
· 구글 백업 삭제: 설정 › 백업 · 복원 › 연결 끊기 › 백업도 지우고 끊기
· 그 밖의 요청: ${contact}`,
    ],
    [
      '7. 파기 절차 및 방법',
      '보유 기간이 끝나거나 처리 목적을 달성한 개인정보는 지체 없이 파기합니다. 전자적 파일은 복구할 수 없는 방법으로 삭제합니다.',
    ],
    [
      '8. 안전성 확보 조치',
      '학습 데이터는 기기의 앱 전용 저장 공간에 보관하며, 운영자의 서버로 보내지 않습니다. 구글 자동 백업은 암호화된 통신(HTTPS)으로 전송합니다. 이용자가 내보낸 백업 파일은 암호화되지 않으므로 안전한 곳에 보관해 주세요.',
    ],
    ['9. 광고 및 행태 정보', '앱에는 광고가 없으며, 광고 목적의 행태 정보를 수집하지 않습니다. 별도의 분석 도구도 사용하지 않습니다.'],
    [
      '10. 개인정보 보호책임자',
      `· 책임자: ${OPERATOR_NAME}
· 연락처: ${contact}
개인정보 침해에 대한 상담은 개인정보침해신고센터(국번 없이 118), 개인정보분쟁조정위원회(1833-6972) 등에 문의할 수 있습니다.`,
    ],
    ['11. 고지의 의무', `이 방침은 ${LEGAL_EFFECTIVE_DATE}부터 시행합니다. 내용이 바뀌면 앱 내 공지 또는 업데이트를 통해 알립니다.`],
  ],
};

const TERMS: Doc = {
  title: '이용약관',
  intro: `이 약관은 ${OPERATOR_NAME}(이하 '운영자')가 제공하는 데일리 플래너(이하 '앱')의 이용 조건과 절차를 정합니다.`,
  sections: [
    [
      '제1조 (서비스 내용)',
      '앱은 하루를 10분 단위 격자로 계획·기록하는 타임테이블, 집중 타이머, 할 일·일정·메모·D-Day 관리, 통계 기능을 제공합니다. 앱은 로그인 없이도 쓸 수 있으며, 모든 기능을 무료로 이용할 수 있습니다.',
    ],
    [
      '제2조 (백업)',
      '이용자는 설정 › 백업 · 복원에서 구글 계정을 연결해 기록을 본인의 Google Drive에 자동으로 저장하거나, 파일로 내보내고 불러올 수 있습니다. 백업은 이용자의 계정과 저장 공간에 보관되며 이용자가 직접 관리합니다.',
    ],
    [
      '제3조 (데이터 보관)',
      '학습 데이터는 이용자의 기기에 저장됩니다. 백업 없이 앱을 삭제하거나 기기를 잃어버리면 데이터를 되살릴 수 없습니다.',
    ],
    [
      '제4조 (이용 요금)',
      '앱은 무료이며 광고와 유료 결제가 없습니다. 유료 기능을 추가할 때는 약관을 바꾸고 미리 알립니다.',
    ],
    [
      '제5조 (이용자의 의무)',
      '이용자는 앱을 역설계·변조하거나, 앱의 정상적인 운영을 방해해서는 안 됩니다.',
    ],
    [
      '제6조 (서비스 변경·중단)',
      '운영자는 기능을 개선하거나 바꿀 수 있으며, 서비스를 중단해야 할 경우 앱을 통해 미리 알립니다.',
    ],
    [
      '제7조 (책임의 제한)',
      '운영자는 천재지변, 이용자의 기기·네트워크 문제, 이용자의 과실로 생긴 손해에 대해서는 책임을 지지 않습니다. 다만 운영자의 고의 또는 중대한 과실로 생긴 손해는 예외로 합니다.',
    ],
    [
      '제8조 (약관 변경)',
      '약관을 바꿀 때는 시행일 7일 전(이용자에게 불리한 변경은 30일 전)부터 앱에 알립니다. 변경 후에도 앱을 계속 이용하면 바뀐 약관에 동의한 것으로 봅니다.',
    ],
    ['제9조 (문의 및 분쟁)', `문의는 ${contact} 로 받습니다. 분쟁은 대한민국 법을 따르며, 관할 법원은 민사소송법에 따릅니다.`],
    ['부칙', `이 약관은 ${LEGAL_EFFECTIVE_DATE}부터 시행합니다.`],
  ],
};

/** 설정 › 개인정보처리방침 / 이용약관 (doc=privacy | terms) */
export default function LegalScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const { doc } = useLocalSearchParams<{ doc?: string }>();
  const d = doc === 'terms' ? TERMS : PRIVACY;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <SubHeader title={d.title} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.body}>{d.intro}</Text>
        {d.sections.map(([h, body]) => (
          <Text key={h} style={styles.body}>
            <Text style={styles.heading}>{h}</Text>
            {`\n${body}`}
          </Text>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (theme: AppTheme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.screen },
    content: { padding: Spacing.three, gap: Spacing.three, paddingBottom: Spacing.six },
    heading: { ...PlannerType.labelStrong, fontSize: 15, color: theme.ink },
    body: { ...PlannerType.body, fontSize: 14, lineHeight: 22, color: theme.textSecondary },
  });
