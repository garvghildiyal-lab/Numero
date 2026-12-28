import React, { Suspense, useMemo } from 'react';
import { useSettingsStore } from '../store/settings';
import { MascotNume2D, type NumeMood } from './MascotNume2D';
import { ThreeErrorBoundary, canUseWebGL } from './ThreeBoundary';

const LazyMascotCanvas = React.lazy(() => import('./MascotNumeCanvas'));

export function MascotNume({ size = 156, mood = 'idle' }: { size?: number; mood?: NumeMood }) {
  const lowGraphics = useSettingsStore((s) => s.lowGraphics);
  const webglOk = useMemo(() => canUseWebGL(), []);

  if (lowGraphics || !webglOk) {
    return <MascotNume2D size={size} mood={mood} />;
  }

  const fallback = <MascotNume2D size={size} mood={mood} />;
  return (
    <ThreeErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <LazyMascotCanvas size={size} mood={mood} />
      </Suspense>
    </ThreeErrorBoundary>
  );
}

export type { NumeMood };
