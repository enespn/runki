import { useMemo } from 'react';
import { ActivityIndicator, Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

import { createStyles } from './Button.styles';
import { Icon, type IconName } from './Icon';

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  fullWidth = true,
  style,
}: ButtonProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const inactive = disabled || loading;

  const labelStyle =
    variant === 'primary'
      ? styles.labelPrimary
      : variant === 'secondary'
        ? styles.labelSecondary
        : variant === 'danger'
          ? styles.labelDanger
          : styles.labelGhost;
  const contentColor =
    variant === 'primary'
      ? theme.colors.onPrimary
      : variant === 'secondary'
        ? theme.colors.text
        : variant === 'danger'
          ? theme.colors.danger
          : theme.colors.primary;
  const pressedStyle =
    variant === 'primary'
      ? styles.primaryPressed
      : variant === 'secondary'
        ? styles.secondaryPressed
        : variant === 'danger'
          ? styles.dangerPressed
          : styles.ghostPressed;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && pressedStyle,
        fullWidth && styles.fullWidth,
        inactive && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={contentColor} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={20} color={contentColor} /> : null}
          <Text style={[styles.label, labelStyle]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}
