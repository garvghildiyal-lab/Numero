import { Canvas, useFrame } from '@react-three/fiber';
import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import type * as THREE from 'three';

function PulseRings({ color }: { color: string }) {
  const r1 = useRef<THREE.Mesh>(null);
  const r2 = useRef<THREE.Mesh>(null);
  const core = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const p1 = (t * 0.9) % 1;
    const p2 = (t * 0.9 + 0.5) % 1;
    if (r1.current) {
      r1.current.scale.setScalar(0.8 + p1 * 2.2);
      const mat = r1.current.material as THREE.MeshStandardMaterial;
      mat.opacity = 1 - p1;
    }
    if (r2.current) {
      r2.current.scale.setScalar(0.8 + p2 * 2.2);
      const mat = r2.current.material as THREE.MeshStandardMaterial;
      mat.opacity = 1 - p2;
    }
    if (core.current) {
      core.current.rotation.x += delta * 1.4;
      core.current.rotation.y += delta * 1.8;
    }
  });

  return (
    <group>
      <mesh ref={core}>
        <octahedronGeometry args={[0.9, 0]} />
        <meshStandardMaterial
          color="#0D1628"
          emissive={color}
          emissiveIntensity={0.65}
          wireframe
        />
      </mesh>
      <mesh ref={r1}>
        <torusGeometry args={[1.15, 0.055, 10, 48]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5} transparent opacity={0.9} />
      </mesh>
      <mesh ref={r2}>
        <torusGeometry args={[1.15, 0.035, 10, 48]} />
        <meshStandardMaterial color="#A78BFA" emissive="#A78BFA" emissiveIntensity={1.2} transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

export default function Countdown3DCanvas({ color }: { color: string }) {
  return (
    <View style={styles.fill}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 5.2], fov: 45 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      >
        <ambientLight intensity={0.7} />
        <pointLight position={[3, 3, 4]} intensity={1.8} color={color} />
        <PulseRings color={color} />
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFillObject,
  },
});
