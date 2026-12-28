import React from 'react';
import { Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSettingsStore } from '../store/settings';
import { COLORS, RADII } from './tokens';

export interface TiltCardProps {
  children: React.ReactNode;
  accent?: string;
  onPress?: () => void;
  style?: ViewStyle;
  testID?: string;
  accessibilityLabel?: string;
}

/**
 * Interactive tilting 3D arena card with pointer tracking on web and spring reset.
 * Automatically flattens cleanly when Low-Graphics / Reduced-Motion mode is enabled.
 */
export function TiltCard({
  children,
  accent = COLORS.cyan,
  onPress,
  style,
  testID,
  accessibilityLabel,
}: TiltCardProps) {
  const lowGraphics = useSettingsStore((s) => s.lowGraphics);
  const rotX = useSharedValue(0);
  const rotY = useSharedValue(0);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    if (lowGraphics) {
      return { transform: [{ scale: scale.value }] };
    }
    return {
      transform: [
        { perspective: 900 },
        { rotateX: `${rotX.value}deg` },
        { rotateY: `${rotY.value}deg` },
        { scale: scale.value },
      ],
    };
  });

  const resetTilt = () => {
    rotX.value = withSpring(0, { damping: 16, stiffness: 220 });
    rotY.value = withSpring(0, { damping: 16, stiffness: 220 });
    scale.value = withSpring(1, { damping: 16, stiffness: 260 });
  };

  const webPointerProps =
    Platform.OS === 'web'
      ? {
          onMouseMove: (e: { currentTarget: HTMLElement; clientX: number; clientY: number }) => {
            if (lowGraphics) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
            const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
            rotY.value = withSpring(px * 10, { damping: 18, stiffness: 280 });
            rotX.value = withSpring(-py * 10, { damping: 18, stiffness: 280 });
            scale.value = withSpring(1.015, { damping: 18, stiffness: 280 });
          },
          onMouseLeave: resetTilt,
        }
      : {};

  const inner = (
    <Animated.View
      style={[
        styles.card,
        { borderColor: COLORS.surfaceBorder },
        !lowGraphics && {
          shadowColor: accent,
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.16,
          shadowRadius: 20,
        },
        animatedStyle,
        style,
      ]}
    >
      <View style={[styles.topRim, { backgroundColor: accent }]} />
      {children}
    </Animated.View>
  );

  if (onPress) {
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPressIn={() => {
          scale.value = withSpring(0.985, { damping: 18, stiffness: 400 });
        }}
        onPressOut={resetTilt}
        onPress={onPress}
        {...(webPointerProps as Record<string, unknown>)}
      >
        {inner}
      </Pressable>
    );
  }

  return (
    <View testID={testID} {...(webPointerProps as Record<string, unknown>)}>
      {inner}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  topRim: {
    height: 3,
    width: '100%',
    opacity: 0.9,
  },
});
