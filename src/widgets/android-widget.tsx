'use no memo';

import { FlexWidget, OverlapWidget, SvgWidget, TextWidget } from 'react-native-android-widget';

import { HAND_FONT, TITLE_FONT } from '@/constants/theme';

import type { Scene, SceneAction, SceneText } from './scene';

const FONT: Record<SceneText['font'], string | undefined> = {
  sans: undefined,
  serif: TITLE_FONT,
  hand: HAND_FONT,
};

function click(a: SceneAction) {
  if (a.type === 'open')
    return { clickAction: 'OPEN_URI', clickActionData: { uri: `dailyplannerapp://${a.path}` } };
  if (a.type === 'task')
    return { clickAction: 'TOGGLE_TASK', clickActionData: { dateKey: a.dateKey, id: a.id } };
  return { clickAction: 'STOP_FOCUS', clickActionData: {} };
}

/** 계산된 그림(Scene)을 홈 화면 위젯으로 */
export function AndroidWidget({ scene }: { scene: Scene }) {
  return (
    <OverlapWidget style={{ width: 'match_parent', height: 'match_parent' }}>
      <SvgWidget svg={scene.svg} style={{ width: scene.w, height: scene.h }} />
      {scene.texts.map((t, i) => (
        <FlexWidget
          key={`t${i}`}
          style={{
            width: t.w,
            height: t.h,
            marginLeft: t.x,
            marginTop: t.y,
            flexDirection: 'column',
            justifyContent: t.top ? 'flex-start' : 'center',
          }}>
          <TextWidget
            text={t.text}
            maxLines={t.lines}
            truncate="END"
            allowFontScaling={false}
            style={{
              width: 'match_parent',
              fontSize: t.size,
              color: t.color as `#${string}`,
              textAlign: t.align,
              // 글꼴 파일이 굵기 하나뿐이라 그대로 쓴다
              fontWeight: t.font === 'sans' && t.bold ? '700' : 'normal',
              ...(FONT[t.font] ? { fontFamily: FONT[t.font] } : {}),
              ...(t.top ? { lineHeight: t.size * 1.25 } : {}),
            }}
          />
        </FlexWidget>
      ))}
      {scene.hits.map((h, i) => (
        <FlexWidget
          key={`h${i}`}
          accessibilityLabel={h.label}
          style={{ width: h.w, height: h.h, marginLeft: h.x, marginTop: h.y }}
          {...click(h.action)}
        />
      ))}
    </OverlapWidget>
  );
}
