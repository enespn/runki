import { useMemo } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';

import { Icon, Overline } from '@/components/ui';
import { useTheme } from '@/theme';

import { createStyles } from './LocationSearchField.styles';

type LocationSearchFieldProps = {
  label: string;
  placeholder: string;
  dotColor: string;
  active: boolean;
  /** Text typed while this field is active. */
  query: string;
  /** Resolved name of the current point, shown while the field is not being edited. */
  valueLabel: string | null;
  resolving: boolean;
  onActivate: () => void;
  onChangeQuery: (text: string) => void;
};

export function LocationSearchField({
  label,
  placeholder,
  dotColor,
  active,
  query,
  valueLabel,
  resolving,
  onActivate,
  onChangeQuery,
}: LocationSearchFieldProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={[styles.container, active && styles.containerActive]}>
      <View style={[styles.dot, { backgroundColor: dotColor }]} />
      <View style={styles.body}>
        <Overline style={styles.label}>{label}</Overline>
        <TextInput
          style={styles.input}
          value={active ? query : (valueLabel ?? '')}
          placeholder={active ? (valueLabel ?? placeholder) : placeholder}
          placeholderTextColor={theme.colors.textMuted}
          selectionColor={theme.colors.primary}
          returnKeyType="search"
          autoCorrect={false}
          onFocus={onActivate}
          onChangeText={onChangeQuery}
        />
      </View>
      {resolving ? (
        <ActivityIndicator size="small" color={theme.colors.primary} />
      ) : active && query.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          style={styles.clear}
          hitSlop={8}
          onPress={() => onChangeQuery('')}
        >
          <Icon name="close" size={16} color={theme.colors.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}
