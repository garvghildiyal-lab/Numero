import { Canvas, useFrame } from '@react-three/fiber';
import React, { useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import * as THREE from 'three';

function TrophyAndShards({ won }: { won: boolean }) {
  const trophyRef = useRef<THREE.Group>(null);
  const instRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = won ? '#FBBF24' : '#22D3EE';

  const shards = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        angle: (i / 28) * Math.PI * 2,
        radius: 1.45 + (i % 4) * 0.32,
        speed: 0.6 + (i % 5) * 0.18,
        yOffset: (i % 6) * 0.35 - 0.8,
        scale: 0.08 + (i % 3) * 0.035,
      })),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (trophyRef.current) {
      trophyRef.current.rotation.y += delta * 0.9;
      trophyRef.current.position.y = Math.sin(t * 2) * 0.1;
    }
    if (instRef.current) {
      shards.forEach((s, i) => {
        const a = s.angle + t * s.speed * 0.6;
        const y = s.yOffset + Math.sin(t * 1.8 + i) * 0.28;
        dummy.position.set(Math.cos(a) * s.radius, y, Math.sin(a) * s.radius);
        dummy.rotation.set(t * s.speed, t * 0.7, i);
        dummy.scale.setScalar(s.scale);
        dummy.updateMatrix();
        instRef.current!.setMatrixAt(i, dummy.matrix);
      });
      instRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <group ref={trophyRef}>
        {/* Pedestal */}
        <mesh position={[0, -0.95, 0]}>
          <cylinderGeometry args={[0.78, 0.92, 0.32, 8]} />
          <meshStandardMaterial color="#1B2840" metalness={0.7} roughness={0.25} />
        </mesh>
        {/* Stem */}
        <mesh position={[0, -0.52, 0]}>
          <cylinderGeometry args={[0.16, 0.28, 0.56, 8]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} metalness={0.85} roughness={0.18} />
        </mesh>
        {/* Faceted Cup Crystal */}
        <mesh position={[0, 0.22, 0]}>
          <dodecahedronGeometry args={[0.72, 0]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.62} metalness={0.78} roughness={0.15} />
        </mesh>
      </group>

      <instancedMesh ref={instRef} args={[undefined, undefined, shards.length]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color={won ? '#34D399' : '#A78BFA'}
          emissive={won ? '#FBBF24' : '#22D3EE'}
          emissiveIntensity={1.1}
        />
      </instancedMesh>
    </group>
  );
}

export default function VictoryCanvas({ won }: { won: boolean }) {
  return (
    <View style={styles.wrap}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.3, 4.9], fov: 44 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      >
        <ambientLight intensity={0.75} />
        <directionalLight position={[4, 6, 5]} intensity={2.0} color="#FFFBEB" />
        <pointLight position={[-3, 1, 3]} intensity={1.6} color={won ? '#FBBF24' : '#22D3EE'} />
        <TrophyAndShards won={won} />
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    height: 190,
  },
});
