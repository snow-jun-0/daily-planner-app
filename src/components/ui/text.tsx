import type { ComponentProps } from 'react';
import { Text as RNText, TextInput as RNTextInput, StyleSheet } from 'react-native';

import { themedTextStyle } from '@/constants/theme';
import { useTheme } from '@/constants/theme-context';

/** 테마 글꼴이 적용되는 글자. 화면에서는 react-native의 Text 대신 항상 이걸 쓴다. */
export function Text({ style, ...props }: ComponentProps<typeof RNText>) {
  const { font } = useTheme();
  return <RNText {...props} style={themedTextStyle(StyleSheet.flatten(style) ?? {}, font)} />;
}

/** 테마 글꼴이 적용되는 입력창 */
export function TextInput({ style, ...props }: ComponentProps<typeof RNTextInput>) {
  const { font } = useTheme();
  return <RNTextInput {...props} style={themedTextStyle(StyleSheet.flatten(style) ?? {}, font)} />;
}
