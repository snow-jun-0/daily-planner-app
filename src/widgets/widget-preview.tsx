import { StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { HAND_FONT, TITLE_FONT } from '@/constants/theme';

import type { Scene, SceneText } from './scene';

const FONT: Record<SceneText['font'], string | undefined> = {
  sans: undefined,
  serif: TITLE_FONT,
  hand: HAND_FONT,
};

/** 홈 화면 위젯과 똑같은 그림을 앱 안에서 보여준다 */
export function WidgetPreview({ scene }: { scene: Scene }) {
  return (
    <View style={{ width: scene.w, height: scene.h }} pointerEvents="none">
      <SvgXml xml={scene.svg} width={scene.w} height={scene.h} />
      {scene.texts.map((t, i) => (
        <View
          key={i}
          style={[
            styles.box,
            { left: t.x, top: t.y, width: t.w, height: t.h },
            !t.top && styles.middle,
          ]}>
          <Text
            numberOfLines={t.lines}
            allowFontScaling={false}
            style={{
              fontSize: t.size,
              lineHeight: t.size * (t.top ? 1.25 : 1.45),
              color: t.color,
              textAlign: t.align,
              fontFamily: FONT[t.font],
              fontWeight: t.font === 'sans' && t.bold ? '700' : 'normal',
            }}>
            {t.text}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute' },
  middle: { justifyContent: 'center' },
});
