import React, { Suspense, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Trophy } from 'lucide-react-native';
import { COLORS } from '../design/tokens';
import { useSettingsStore } from '../store/settings';
import { ThreeErrorBoundary, canUseWebGL } from './ThreeBoundary';

const LazyVictoryCanvas = React.lazy(() => import('./VictoryCanvas'));

function Victory2DFallback({ won }: { won: boolean }) {
  const accent = won ? COLORS.amber : COLORS.cyan;
  return (
    <View style={styles.fallbackWrap}>
      <View style={[styles.badgeCircle, { borderColor: accent, backgroundColor: `${accent}22` }]}>
        <Trophy size={54} color={accent} strokeWidth={2.2} />
      </View>
    </View>
  );
}

export function VictoryScene({ won }: { won: boolean }) {
  const lowGraphics = useSettingsStore((s) => s.lowGraphics);
  const webglOk = useMemo(() => canUseWebGL(), []);

  if (lowGraphics || !webglOk) {
    return <Victory2DFallback won={won} />;
  }

  const fallback = <Victory2DFallback won={won} />;
  return (
    <ThreeErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <LazyVictoryCanvas won={won} />
      </Suspense>
    </ThreeErrorBoundary>
  );
}

const styles = StyleSheet.create({
  fallbackWrap: {
    width: '100%',
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCircle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
