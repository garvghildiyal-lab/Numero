import React, { Suspense, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../design/tokens';
import { useSettingsStore } from '../store/settings';
import { ThreeErrorBoundary, canUseWebGL } from './ThreeBoundary';

const LazyCountdownCanvas = React.lazy(() => import('./Countdown3DCanvas'));

export function Countdown3D({
  value,
  title = 'NUMERA ARENA',
}: {
  value: number;
  title?: string;
}) {
  const lowGraphics = useSettingsStore((s) => s.lowGraphics);
  const webglOk = useMemo(() => canUseWebGL(), []);
  const label = value <= 0 ? 'GO!' : String(value);
  const accent = value <= 0 ? COLORS.emerald : value === 1 ? COLORS.amber : COLORS.cyan;

  return (
    <View style={styles.stage} accessibilityLiveRegion="polite">
      {!lowGraphics && webglOk ? (
        <ThreeErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <LazyCountdownCanvas color={accent} />
          </Suspense>
        </ThreeErrorBoundary>
      ) : (
        <View style={[styles.ring2D, { borderColor: accent }]} />
      )}
      <View style={styles.center}>
        <Text style={[styles.number, { color: accent }]}>{label}</Text>
        <Text style={styles.subtitle}>{title.toUpperCase()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: '100%',
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ring2D: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 3,
    opacity: 0.45,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  number: {
    fontSize: 88,
    fontWeight: '900',
    letterSpacing: -2,
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 6 },
    textShadowRadius: 16,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 3,
    marginTop: 6,
  },
});
