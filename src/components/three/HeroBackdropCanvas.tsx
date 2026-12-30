import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ThemeMode } from '../../hooks/useLocalStorage';
import { useCanvasActive } from '../../hooks/useCanvasActive';
import { useMotionCapabilities } from '../../hooks/useMotionCapabilities';

interface HeroBackdropCanvasProps {
  theme: ThemeMode;
}

const ParticleConstellation: React.FC<{
  count: number;
  theme: ThemeMode;
  reducedMotion: boolean;
}> = ({ count, theme, reducedMotion }) => {
  const pointsRef = useRef<THREE.Points>(null);
  const shapesRef = useRef<THREE.Group>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 18;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 10;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;
    }
    return arr;
  }, [count]);

  useFrame((state, delta) => {
    if (reducedMotion) return;

    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.03;
      pointsRef.current.rotation.x = THREE.MathUtils.damp(
        pointsRef.current.rotation.x,
        state.pointer.y * 0.14,
        3,
        delta
      );
      pointsRef.current.rotation.z = THREE.MathUtils.damp(
        pointsRef.current.rotation.z,
        -state.pointer.x * 0.1,
        3,
        delta
      );
    }

    if (shapesRef.current) {
      shapesRef.current.position.x = THREE.MathUtils.damp(
        shapesRef.current.position.x,
        state.pointer.x * 0.45,
        2.5,
        delta
      );
      shapesRef.current.position.y = THREE.MathUtils.damp(
        shapesRef.current.position.y,
        state.pointer.y * 0.3,
        2.5,
        delta
      );
      shapesRef.current.rotation.y += delta * 0.08;
    }
  });

  const particleColor = theme === 'dark' ? '#38BDF8' : '#0284C7';
  const wireColor = theme === 'dark' ? '#2DD4BF' : '#0369A1';

  return (
    <>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[positions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          color={particleColor}
          size={theme === 'dark' ? 0.055 : 0.04}
          transparent
          opacity={theme === 'dark' ? 0.72 : 0.42}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      <group ref={shapesRef}>
        <mesh position={[-5.2, 2.1, -3.5]} rotation={[0.4, 0.2, 0]}>
          <octahedronGeometry args={[0.7, 0]} />
          <meshBasicMaterial
            color={wireColor}
            wireframe
            transparent
            opacity={theme === 'dark' ? 0.24 : 0.14}
          />
        </mesh>

        <mesh position={[4.8, -2.2, -4]} rotation={[0.2, 0.8, 0.3]}>
          <icosahedronGeometry args={[0.85, 0]} />
          <meshBasicMaterial
            color={wireColor}
            wireframe
            transparent
            opacity={theme === 'dark' ? 0.2 : 0.12}
          />
        </mesh>

        <mesh position={[-3.4, -2.5, -4.5]} rotation={[1.1, 0.3, 0]}>
          <torusGeometry args={[0.55, 0.14, 10, 24]} />
          <meshBasicMaterial
            color={particleColor}
            wireframe
            transparent
            opacity={theme === 'dark' ? 0.22 : 0.12}
          />
        </mesh>
      </group>
    </>
  );
};

export const HeroBackdropCanvas: React.FC<HeroBackdropCanvasProps> = ({
  theme,
}) => {
  const { isMobile, reducedMotion, isSoftwareGl } = useMotionCapabilities();
  const [contextLost, setContextLost] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isActive = useCanvasActive(containerRef);

  useEffect(() => {
    setContextLost(false);
  }, [theme]);

  if (contextLost || reducedMotion || isSoftwareGl) {
    return null;
  }

  const particleCount = isMobile ? 75 : 170;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden opacity-85"
    >
      <Canvas
        frameloop={isActive ? 'always' : 'demand'}
        dpr={isMobile ? [1, 1.5] : [1, 1.75]}
        camera={{ position: [0, 0, 6], fov: 50 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
          canvas.addEventListener('webglcontextrestored', () => {
            setContextLost(false);
          });
        }}
      >
        <ParticleConstellation
          count={particleCount}
          theme={theme}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  );
};

export default HeroBackdropCanvas;
