import { Canvas, useFrame } from '@react-three/fiber';
import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import type * as THREE from 'three';
import { MOOD_COLOR, type NumeMood } from './MascotNume2D';

function NumePrism({ mood }: { mood: NumeMood }) {
  const coreRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const color = MOOD_COLOR[mood];

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const speed = mood === 'streak' || mood === 'victory' ? 2.4 : mood === 'happy' ? 1.8 : 1.0;

    if (coreRef.current) {
      coreRef.current.position.y = Math.sin(t * 2.1) * 0.14;
      coreRef.current.rotation.y = Math.sin(t * 0.85 * speed) * 0.32;
      coreRef.current.rotation.z = Math.sin(t * 1.3) * 0.08;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.9 * speed;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= delta * 0.65 * speed;
    }
  });

  return (
    <group>
      <group ref={coreRef}>
        <mesh>
          <octahedronGeometry args={[1.05, 1]} />
          <meshStandardMaterial
            color="#162845"
            emissive={color}
            emissiveIntensity={mood === 'victory' ? 0.55 : 0.28}
            metalness={0.62}
            roughness={0.22}
          />
        </mesh>

        {/* Expressive glowing eyes */}
        <mesh position={[-0.32, 0.12, 0.88]}>
          <sphereGeometry args={[0.13, 14, 14]} />
          <meshStandardMaterial color="#F8FAFC" emissive={color} emissiveIntensity={1.6} />
        </mesh>
        <mesh position={[0.32, 0.12, 0.88]}>
          <sphereGeometry args={[0.13, 14, 14]} />
          <meshStandardMaterial color="#F8FAFC" emissive={color} emissiveIntensity={1.6} />
        </mesh>

        {/* Faceted halo crown when streaking or victorious */}
        {(mood === 'streak' || mood === 'victory') && (
          <mesh position={[0, 1.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.42, 0.07, 10, 24]} />
            <meshStandardMaterial color="#FBBF24" emissive="#FBBF24" emissiveIntensity={1.1} />
          </mesh>
        )}
      </group>

      {/* Orbital neon rings */}
      <mesh ref={ring1Ref} rotation={[1.18, 0.35, 0]}>
        <torusGeometry args={[1.65, 0.04, 12, 64]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} />
      </mesh>
      <mesh ref={ring2Ref} rotation={[1.38, -0.55, 0]}>
        <torusGeometry args={[1.95, 0.028, 12, 64]} />
        <meshStandardMaterial color="#A78BFA" emissive="#A78BFA" emissiveIntensity={0.85} />
      </mesh>
    </group>
  );
}

export default function MascotNumeCanvas({
  size = 160,
  mood = 'idle',
}: {
  size?: number;
  mood?: NumeMood;
}) {
  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.2, 5.1], fov: 44 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      >
        <ambientLight intensity={0.75} />
        <directionalLight position={[4, 5, 5]} intensity={1.8} color="#E0F2FE" />
        <pointLight position={[-4, -2, 3]} intensity={1.4} color={MOOD_COLOR[mood]} />
        <NumePrism mood={mood} />
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
  },
});
