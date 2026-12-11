import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icon } from '@/components/ui';
import { useTheme } from '@/theme';

import { HOLD_TO_FINISH_MS } from '../constants';
import { createStyles } from './HoldToFinishButton.styles';

type HoldToFinishButtonProps = {
  onFinish: () => void;
};

/** Must be held down to finish, so a run cannot be ended by accident. */
export function HoldToFinishButton({ onFinish }: HoldToFinishButtonProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const progress = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fillStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    cancelAnimation(progress);
    progress.value = withTiming(0, { duration: 150 });
  };

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const handlePressIn = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    progress.value = withTiming(1, { duration: HOLD_TO_FINISH_MS, easing: Easing.linear });
    timer.current = setTimeout(() => {
      timer.current = null;
      onFinish();
    }, HOLD_TO_FINISH_MS);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Hold to finish run"
      onPressIn={handlePressIn}
      onPressOut={clear}
      style={styles.button}
    >
      <Animated.View style={[styles.fill, fillStyle]} />
      <View style={styles.content}>
        <Icon name="stop" size={18} color={theme.colors.onPrimary} />
        <Text style={styles.label}>Hold to finish</Text>
      </View>
    </Pressable>
  );
}
