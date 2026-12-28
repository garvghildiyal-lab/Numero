import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Polygon } from 'react-native-svg';
import { COLORS } from '../design/tokens';

export type NumeMood = 'idle' | 'happy' | 'streak' | 'sad' | 'victory';

export const MOOD_COLOR: Record<NumeMood, string> = {
  idle: COLORS.cyan,
  happy: COLORS.emerald,
  streak: COLORS.amber,
  sad: COLORS.rose,
  victory: COLORS.amber,
};

export function MascotNume2D({ size = 140, mood = 'idle' }: { size?: number; mood?: NumeMood }) {
  const accent = MOOD_COLOR[mood];
  return (
    <View
      accessibilityLabel={`Nume mascot (${mood}) in low-graphics mode`}
      style={[styles.wrap, { width: size, height: size }]}
    >
      <Svg width={size} height={size} viewBox="0 0 140 140">
        <Circle cx="70" cy="70" r="56" fill={accent} fillOpacity="0.1" />
        <Ellipse
          cx="70"
          cy="70"
          rx="58"
          ry="20"
          stroke={accent}
          strokeWidth="2"
          strokeOpacity="0.65"
          fill="none"
          rotation="-20"
          origin="70,70"
        />
        <Ellipse
          cx="70"
          cy="70"
          rx="50"
          ry="16"
          stroke={COLORS.violet}
          strokeWidth="1.5"
          strokeOpacity="0.55"
          fill="none"
          rotation="24"
          origin="70,70"
        />
        <Polygon
          points="70,22 104,48 94,94 70,114 46,94 36,48"
          fill="#13223C"
          stroke={accent}
          strokeWidth="2.5"
        />
        <Polygon points="70,22 104,48 70,68 36,48" fill={accent} fillOpacity="0.22" />
        <Circle cx="58" cy="64" r={mood === 'sad' ? 4 : 5} fill="#F8FAFC" />
        <Circle cx="82" cy="64" r={mood === 'sad' ? 4 : 5} fill="#F8FAFC" />
        <Circle cx="58" cy="64" r="2.2" fill={accent} />
        <Circle cx="82" cy="64" r="2.2" fill={accent} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
