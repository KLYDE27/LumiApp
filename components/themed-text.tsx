import { Text, type TextProps, StyleSheet } from 'react-native';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Fonts, FontSize } from '@/constants/theme';

export type ThemedTextProps = TextProps & {
  lightColor?: string;
  darkColor?: string;
  type?:
    | 'display'      // 32px MontserratAlternates-Bold  — page titles
    | 'sectionHeader'// 24px Montserrat-Bold             — section labels
    | 'body'         // 16px Montserrat-Regular          — body copy
    | 'caption'      // 12px Montserrat-Regular          — timestamps, labels
    | 'defaultSemiBold' // 16px Montserrat-Bold          — emphasized body
    | 'default'      // 16px Montserrat-Regular          — alias for body
    | 'title'        // 32px Montserrat-Bold             — legacy alias
    | 'subtitle'     // 20px Montserrat-Bold             — legacy alias
    | 'link';        // 16px Montserrat-Regular + link color
};

export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'default',
  ...rest
}: ThemedTextProps) {
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');

  return (
    <Text
      style={[
        { color },
        styles[type] ?? styles.default,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  // Brand-canonical types
  display: {
    fontSize: FontSize.display,
    fontFamily: Fonts.display,
    lineHeight: 40,
  },
  sectionHeader: {
    fontSize: FontSize.sectionHeader,
    fontFamily: Fonts.heading,
    lineHeight: 32,
  },
  body: {
    fontSize: FontSize.body,
    fontFamily: Fonts.body,
    lineHeight: 24,
  },
  caption: {
    fontSize: FontSize.caption,
    fontFamily: Fonts.caption,
    lineHeight: 16,
  },
  defaultSemiBold: {
    fontSize: FontSize.body,
    fontFamily: Fonts.heading,
    lineHeight: 24,
  },

  // Aliases / legacy
  default: {
    fontSize: FontSize.body,
    fontFamily: Fonts.body,
    lineHeight: 24,
  },
  title: {
    fontSize: FontSize.display,
    fontFamily: Fonts.heading,
    lineHeight: 40,
  },
  subtitle: {
    fontSize: 20,
    fontFamily: Fonts.heading,
    lineHeight: 28,
  },
  link: {
    fontSize: FontSize.body,
    fontFamily: Fonts.body,
    color: '#F4916D',
    lineHeight: 24,
  },
});
