import { Children, useMemo, type ReactNode } from 'react';
import { Text, type TextProps } from 'react-native';

import { useTheme } from '@/theme';

import { createStyles } from './Overline.styles';

/** Small caps-style label. Upper-cases string children locale-independently (no textTransform). */
export function Overline({ children, style, ...rest }: TextProps & { children?: ReactNode }) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const content = Children.map(children, (child) =>
    typeof child === 'string' ? child.toUpperCase() : child,
  );
  return (
    <Text {...rest} style={[styles.text, style]}>
      {content}
    </Text>
  );
}
