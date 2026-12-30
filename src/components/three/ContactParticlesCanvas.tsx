import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ThemeMode } from '../../hooks/useLocalStorage';
import { useCanvasActive } from '../../hooks/useCanvasActive';
import { useMotionCapabilities } from '../../hooks/useMotionCapabilities';

interface ContactParticlesCanvasProps {
  theme: ThemeMode;
}

const AmbientField: React.FC<{ theme: ThemeMode; count: number }> = ({
  theme,
  count,
}) => {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 14;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 7;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 5;
    }
    return arr;
  }, [count]);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y += delta * 0.025;
    pointsRef.current.rotation.x = THREE.MathUtils.damp(
      pointsRef.current.rotation.x,
      state.pointer.y * 0.08,
      2,
      delta
    );
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color={theme === 'dark' ? '#38BDF8' : '#0284C7'}
        size={0.05}
        transparent
        opacity={theme === 'dark' ? 0.55 : 0.3}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
};

export const ContactParticlesCanvas: React.FC<ContactParticlesCanvasProps> = ({
  theme,
}) => {
  const { isMobile, reducedMotion, isSoftwareGl } = useMotionCapabilities();
  const [contextLost, setContextLost] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isActive = useCanvasActive(containerRef);

  if (isMobile || reducedMotion || contextLost || isSoftwareGl) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden opacity-75"
    >
      <Canvas
        frameloop={isActive ? 'always' : 'demand'}
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 5], fov: 48 }}
        gl={{
          antialias: false,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
        }}
      >
        <AmbientField theme={theme} count={100} />
      </Canvas>
    </div>
  );
};

export default ContactParticlesCanvas;
