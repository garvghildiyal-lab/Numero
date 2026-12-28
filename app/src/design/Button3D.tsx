import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSettingsStore } from '../store/settings';
import { triggerTapFeedback } from './haptics';
import { COLORS, RADII } from './tokens';

export type Button3DVariant = 'cyan' | 'amber' | 'violet' | 'emerald' | 'rose' | 'slate';

const VARIANT_PALETTE: Record<
  Button3DVariant,
  { face: string; faceHighlight: string; bevel: string; text: string; glow: string }
> = {
  cyan: {
    face: COLORS.cyan,
    faceHighlight: '#67E8F9',
    bevel: COLORS.cyanBevel,
    text: '#05202A',
    glow: 'rgba(34, 211, 238, 0.35)',
  },
  amber: {
    face: COLORS.amber,
    faceHighlight: '#FDE68A',
    bevel: COLORS.amberBevel,
    text: '#2B1602',
    glow: 'rgba(251, 191, 36, 0.32)',
  },
  violet: {
    face: COLORS.violet,
    faceHighlight: '#C4B5FD',
    bevel: COLORS.violetBevel,
    text: '#1B0D3B',
    glow: 'rgba(167, 139, 250, 0.32)',
  },
  emerald: {
    face: COLORS.emerald,
    faceHighlight: '#6EE7B7',
    bevel: COLORS.emeraldBevel,
    text: '#04261B',
    glow: 'rgba(52, 211, 153, 0.3)',
  },
  rose: {
    face: COLORS.rose,
    faceHighlight: '#FDA4AF',
    bevel: COLORS.roseBevel,
    text: '#FFFFFF',
    glow: 'rgba(251, 113, 133, 0.32)',
  },
  slate: {
    face: COLORS.slateTop,
    faceHighlight: '#2C3D5E',
    bevel: COLORS.slateBevel,
    text: COLORS.textPrimary,
    glow: 'rgba(34, 211, 238, 0.14)',
  },
};

export interface Button3DProps {
  label: string;
  onPress: () => void;
  variant?: Button3DVariant;
  size?: 'sm' | 'md' | 'lg';
  depth?: number;
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  sublabel?: string;
  style?: ViewStyle;
  testID?: string;
  accessibilityLabel?: string;
}

/**
 * Raised 3D tactile button that physically presses into its extruded bevel socket.
 */
export function Button3D({
  label,
  onPress,
  variant = 'cyan',
  size = 'md',
  depth = 5,
  disabled = false,
  loading = false,
  icon,
  sublabel,
  style,
  testID,
  accessibilityLabel,
}: Button3DProps) {
  const pressed = useSharedValue(0);
  const lowGraphics = useSettingsStore((s) => s.lowGraphics);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);

  const palette = VARIANT_PALETTE[variant];
  const isDisabled = disabled || loading;

  const faceStyle = useAnimatedStyle(() => {
    const travel = pressed.value * (depth - 1);
    return {
      transform: [{ translateY: travel }],
    };
  });

  const handlePressIn = () => {
    if (isDisabled) return;
    pressed.value = lowGraphics
      ? 1
      : withSpring(1, { damping: 18, stiffness: 460, mass: 0.6 });
  };

  const handlePressOut = () => {
    pressed.value = lowGraphics
      ? 0
      : withSpring(0, { damping: 14, stiffness: 360, mass: 0.7 });
  };

  const handlePress = () => {
    if (isDisabled) return;
    triggerTapFeedback(hapticsEnabled, soundEnabled);
    onPress();
  };

  const padV = size === 'lg' ? 15 : size === 'sm' ? 9 : 12;
  const padH = size === 'lg' ? 24 : size === 'sm' ? 14 : 18;
  const fontSize = size === 'lg' ? 17 : size === 'sm' ? 13 : 15;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={[
        styles.wrapper,
        {
          paddingBottom: depth,
          opacity: isDisabled ? 0.52 : 1,
        },
        !lowGraphics && {
          shadowColor: palette.face,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: variant === 'slate' ? 0.16 : 0.34,
          shadowRadius: 16,
        },
        style,
      ]}
    >
      {/* Extruded 3D bottom slab */}
      <View
        style={[
          styles.bevel,
          {
            top: depth,
            backgroundColor: palette.bevel,
          },
        ]}
      />
      {/* Top interactive keycap face */}
      <Animated.View
        style={[
          styles.face,
          {
            backgroundColor: palette.face,
            borderTopColor: palette.faceHighlight,
            borderColor: variant === 'slate' ? COLORS.surfaceBorderBright : palette.faceHighlight,
            paddingVertical: padV,
            paddingHorizontal: padH,
          },
          faceStyle,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={palette.text} />
        ) : (
          <View style={styles.contentRow}>
            {icon ? <View style={styles.iconWrap}>{icon}</View> : null}
            <View style={styles.textWrap}>
              <Text style={[styles.label, { color: palette.text, fontSize }]}>{label}</Text>
              {sublabel ? (
                <Text style={[styles.sublabel, { color: palette.text }]}>{sublabel}</Text>
              ) : null}
            </View>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    borderRadius: RADII.md,
  },
  bevel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: RADII.md,
  },
  face: {
    borderRadius: RADII.md,
    borderWidth: 1,
    borderTopWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    alignItems: 'center',
  },
  label: {
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  sublabel: {
    fontSize: 11,
    fontWeight: '600',
    opacity: 0.8,
    marginTop: 1,
  },
});
