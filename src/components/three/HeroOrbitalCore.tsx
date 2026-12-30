import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { ThemeMode } from '../../hooks/useLocalStorage';
import { useCanvasActive } from '../../hooks/useCanvasActive';
import { useMotionCapabilities } from '../../hooks/useMotionCapabilities';

interface HeroOrbitalCoreProps {
  theme: ThemeMode;
}

const _dummy = new THREE.Object3D();

const OrbitalSculpture: React.FC<{
  theme: ThemeMode;
  reducedMotion: boolean;
  isSoftwareGl: boolean;
}> = ({ theme, reducedMotion, isSoftwareGl }) => {
  const groupRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const nodesRef = useRef<THREE.InstancedMesh>(null);

  const nodeCount = 12;

  const nodeAngles = useMemo(
    () =>
      Array.from({ length: nodeCount }, (_, i) => ({
        angle: (i / nodeCount) * Math.PI * 2,
        radius: i % 2 === 0 ? 1.55 : 1.95,
        speed: i % 2 === 0 ? 0.55 : -0.4,
        yOffset: ((i % 3) - 1) * 0.25,
      })),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();

    if (!reducedMotion) {
      if (coreRef.current) {
        coreRef.current.rotation.y += delta * 0.35;
        coreRef.current.rotation.x += delta * 0.18;
      }
      if (ring1Ref.current) {
        ring1Ref.current.rotation.z += delta * 0.42;
      }
      if (ring2Ref.current) {
        ring2Ref.current.rotation.x -= delta * 0.32;
      }
      if (ring3Ref.current) {
        ring3Ref.current.rotation.y += delta * 0.26;
      }
      if (groupRef.current) {
        groupRef.current.rotation.y = THREE.MathUtils.damp(
          groupRef.current.rotation.y,
          state.pointer.x * 0.35,
          3.5,
          delta
        );
        groupRef.current.rotation.x = THREE.MathUtils.damp(
          groupRef.current.rotation.x,
          -state.pointer.y * 0.25,
          3.5,
          delta
        );
      }
    }

    if (nodesRef.current) {
      for (let i = 0; i < nodeCount; i++) {
        const n = nodeAngles[i];
        const theta = n.angle + (reducedMotion ? 0 : t * n.speed);
        _dummy.position.set(
          Math.cos(theta) * n.radius,
          n.yOffset + Math.sin(theta * 2) * 0.16,
          Math.sin(theta) * n.radius
        );
        const s = i % 3 === 0 ? 1.15 : 0.85;
        _dummy.scale.setScalar(s);
        _dummy.updateMatrix();
        nodesRef.current.setMatrixAt(i, _dummy.matrix);
      }
      nodesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const isDark = theme === 'dark';

  return (
    <Float
      speed={reducedMotion ? 0 : 1.6}
      rotationIntensity={reducedMotion ? 0 : 0.25}
      floatIntensity={reducedMotion ? 0 : 0.4}
    >
      <group ref={groupRef}>
        {/* 1. Primary Faceted Core */}
        <mesh ref={coreRef} castShadow={!isSoftwareGl}>
          <icosahedronGeometry args={[0.72, 1]} />
          <meshPhysicalMaterial
            color={isDark ? '#0EA5E9' : '#0284C7'}
            metalness={0.65}
            roughness={0.18}
            clearcoat={0.95}
            clearcoatRoughness={0.1}
            emissive={isDark ? '#0369A1' : '#075985'}
            emissiveIntensity={isDark ? 0.38 : 0.16}
          />
        </mesh>

        {/* 2. Architectural Wireframe Cage */}
        <mesh rotation={[0.3, 0.4, 0]}>
          <octahedronGeometry args={[1.05, 0]} />
          <meshBasicMaterial
            color={isDark ? '#7DD3FC' : '#0284C7'}
            wireframe
            transparent
            opacity={0.42}
          />
        </mesh>

        {/* 3. Inner Gimbal Ring */}
        <mesh ref={ring1Ref} rotation={[Math.PI / 3, 0.2, 0]}>
          <torusGeometry args={[1.32, 0.045, 20, 72]} />
          <meshStandardMaterial
            color={isDark ? '#F1F5F9' : '#0F172A'}
            metalness={0.88}
            roughness={0.22}
          />
        </mesh>

        {/* 4. Mid Orbital Ring (Sky-Azure / Mint-Teal) */}
        <mesh ref={ring2Ref} rotation={[-Math.PI / 4, 0.5, 0]}>
          <torusGeometry args={[1.64, 0.032, 20, 80]} />
          <meshStandardMaterial
            color={isDark ? '#2DD4BF' : '#0EA5E9'}
            metalness={0.78}
            roughness={0.25}
          />
        </mesh>

        {/* 5. Outer Precision Ring (Cool Steel) */}
        <mesh ref={ring3Ref} rotation={[0.15, -Math.PI / 3, 0.3]}>
          <torusGeometry args={[1.98, 0.024, 16, 96]} />
          <meshStandardMaterial
            color={isDark ? '#94A3B8' : '#475569'}
            metalness={0.84}
            roughness={0.3}
          />
        </mesh>

        {/* 6. Instanced Orbital Satellite Nodes */}
        <instancedMesh
          ref={nodesRef}
          args={[undefined, undefined, nodeCount]}
          frustumCulled={false}
        >
          <sphereGeometry args={[0.075, 16, 16]} />
          <meshStandardMaterial
            color={isDark ? '#7DD3FC' : '#38BDF8'}
            metalness={0.5}
            roughness={0.22}
            emissive={isDark ? '#0EA5E9' : '#0284C7'}
            emissiveIntensity={0.48}
          />
        </instancedMesh>
      </group>
    </Float>
  );
};

export const HeroOrbitalCore: React.FC<HeroOrbitalCoreProps> = ({ theme }) => {
  const { isMobile, reducedMotion, isSoftwareGl } = useMotionCapabilities();
  const [contextLost, setContextLost] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const envTexRef = useRef<THREE.Texture | null>(null);
  const isActive = useCanvasActive(containerRef);

  useEffect(() => {
    setContextLost(false);
  }, [theme]);

  useEffect(() => {
    return () => {
      envTexRef.current?.dispose();
      envTexRef.current = null;
    };
  }, []);

  if (contextLost) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-sky-50 p-6 text-center dark:from-[#0C121E] dark:to-[#06090F]">
        <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Interactive 3D Core
        </p>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          WebGL context paused on this device.
        </p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="h-full w-full">
      <Canvas
        frameloop={isActive && !reducedMotion ? 'always' : 'demand'}
        dpr={isSoftwareGl ? 1 : isMobile ? [1, 1.5] : [1, 2]}
        camera={{ position: [0, 0.4, 5.4], fov: 42 }}
        gl={{
          antialias: !isSoftwareGl,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl, scene }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.1;

          const pmremGenerator = new THREE.PMREMGenerator(gl);
          const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
          envTexRef.current?.dispose();
          envTexRef.current = envTex;
          scene.environment = envTex;
          pmremGenerator.dispose();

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
        {/* 3-Point Studio Lighting Rig */}
        <hemisphereLight
          args={[
            theme === 'dark' ? '#E0F2FE' : '#F0F9FF',
            theme === 'dark' ? '#0C121E' : '#E2E8F0',
            0.85,
          ]}
        />
        <directionalLight position={[4, 6, 4]} intensity={1.7} color="#F0F9FF" />
        <directionalLight position={[-4, -3, -4]} intensity={1.1} color="#0EA5E9" />

        <OrbitalSculpture
          theme={theme}
          reducedMotion={reducedMotion}
          isSoftwareGl={isSoftwareGl}
        />

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          enableDamping={!isSoftwareGl}
          dampingFactor={0.05}
          autoRotate={!reducedMotion}
          autoRotateSpeed={0.8}
        />
      </Canvas>
    </div>
  );
};

export default HeroOrbitalCore;
