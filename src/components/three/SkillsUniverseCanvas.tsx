import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { ThemeMode } from '../../hooks/useLocalStorage';
import { useCanvasActive } from '../../hooks/useCanvasActive';
import { useMotionCapabilities } from '../../hooks/useMotionCapabilities';
import type { CmsSkillCategory } from '../../types/cms';

export interface SelectedUniverseNode {
  name: string;
  category: string;
  detail: string;
  type: 'category' | 'skill';
}

interface SkillsUniverseCanvasProps {
  categories: CmsSkillCategory[];
  theme: ThemeMode;
  selectedNode: SelectedUniverseNode | null;
  onSelectNode: (node: SelectedUniverseNode) => void;
  variant?: 'preview' | 'full';
}

const CLUSTER_COLORS = [
  '#0EA5E9',
  '#14B8A6',
  '#38BDF8',
  '#0284C7',
  '#2DD4BF',
  '#0369A1',
  '#06B6D4',
];

const ANCHOR_ANGLES = [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2];

/**
 * Multi-part procedural gimbal core combining clearcoat crystalline core,
 * brushed metallic outer ring, anodized secondary gimbal, and anchor collars.
 */
const SkillCoreAssembly: React.FC<{
  isDark: boolean;
  reducedMotion: boolean;
  scale?: number;
  onClickCore?: () => void;
}> = ({ isDark, reducedMotion, scale = 1, onClickCore }) => {
  const outerRingRef = useRef<THREE.Group>(null);
  const innerRingRef = useRef<THREE.Group>(null);
  const crystalRef = useRef<THREE.Mesh>(null);
  const cageRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += delta * 0.24;
      outerRingRef.current.rotation.y += delta * 0.08;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.x -= delta * 0.32;
      innerRingRef.current.rotation.z += delta * 0.14;
    }
    if (crystalRef.current) {
      crystalRef.current.rotation.y += delta * 0.45;
      crystalRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.9) * 0.22;
    }
    if (cageRef.current) {
      cageRef.current.rotation.y -= delta * 0.18;
    }
  });

  return (
    <group
      scale={scale}
      onClick={(e) => {
        if (!onClickCore) return;
        e.stopPropagation();
        onClickCore();
      }}
      onPointerOver={() => {
        if (onClickCore) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        if (onClickCore) document.body.style.cursor = 'auto';
      }}
    >
      {/* 1. Glossy clearcoat crystalline inner core */}
      <mesh ref={crystalRef}>
        <octahedronGeometry args={[0.42, 0]} />
        <meshPhysicalMaterial
          color={isDark ? '#38BDF8' : '#0284C7'}
          metalness={0.35}
          roughness={0.14}
          clearcoat={1}
          clearcoatRoughness={0.12}
          emissive={isDark ? '#0284C7' : '#0369A1'}
          emissiveIntensity={isDark ? 0.65 : 0.35}
        />
      </mesh>

      {/* 2. Geodesic wireframe containment lattice */}
      <mesh ref={cageRef}>
        <icosahedronGeometry args={[0.66, 0]} />
        <meshStandardMaterial
          color={isDark ? '#2DD4BF' : '#0D9488'}
          wireframe
          metalness={0.55}
          roughness={0.45}
          transparent
          opacity={isDark ? 0.72 : 0.58}
        />
      </mesh>

      {/* 3. Primary brushed metallic gimbal ring with 4 machined anchor collars */}
      <group ref={outerRingRef} rotation={[Math.PI * 0.18, 0, 0]}>
        <mesh>
          <torusGeometry args={[1.02, 0.048, 16, 64]} />
          <meshStandardMaterial
            color={isDark ? '#CBD5E1' : '#475569'}
            metalness={0.88}
            roughness={0.28}
          />
        </mesh>

        {ANCHOR_ANGLES.map((angle) => {
          const x = Math.cos(angle) * 1.02;
          const y = Math.sin(angle) * 1.02;
          return (
            <group key={angle} position={[x, y, 0]} rotation={[0, 0, angle]}>
              {/* Machined collar sleeve */}
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.075, 0.075, 0.16, 12]} />
                <meshStandardMaterial
                  color={isDark ? '#0F172A' : '#1E293B'}
                  metalness={0.75}
                  roughness={0.42}
                />
              </mesh>
              {/* Glowing beacon cap */}
              <mesh position={[0.08, 0, 0]}>
                <sphereGeometry args={[0.048, 12, 12]} />
                <meshStandardMaterial
                  color="#38BDF8"
                  emissive="#0EA5E9"
                  emissiveIntensity={isDark ? 1.1 : 0.55}
                  roughness={0.22}
                  metalness={0.2}
                />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* 4. Secondary counter-rotating anodized Sky-Azure ring */}
      <group ref={innerRingRef} rotation={[Math.PI * 0.48, Math.PI * 0.2, 0]}>
        <mesh>
          <torusGeometry args={[0.84, 0.032, 14, 56]} />
          <meshStandardMaterial
            color={isDark ? '#0EA5E9' : '#0284C7'}
            metalness={0.76}
            roughness={0.34}
            emissive="#0284C7"
            emissiveIntensity={isDark ? 0.35 : 0.18}
          />
        </mesh>
      </group>

      {/* 5. Matte teal outer reference track */}
      <mesh rotation={[Math.PI / 2.25, 0.22, 0]}>
        <torusGeometry args={[1.28, 0.016, 10, 72]} />
        <meshStandardMaterial
          color={isDark ? '#14B8A6' : '#0F766E'}
          metalness={0.25}
          roughness={0.72}
          transparent
          opacity={isDark ? 0.55 : 0.42}
        />
      </mesh>
    </group>
  );
};

const UniverseParticles: React.FC<{
  isDark: boolean;
  reducedMotion: boolean;
  count?: number;
  baseRadius?: number;
}> = ({ isDark, reducedMotion, count = 180, baseRadius = 4.6 }) => {
  const pointsRef = useRef<THREE.Points>(null);

  const particleGeo = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Deterministic golden-angle spherical distribution so re-renders never flicker
      const t = (i + 0.5) / count;
      const phi = Math.acos(1 - 2 * t);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const radius = baseRadius + (i % 7) * (baseRadius > 3 ? 0.6 : 0.28);
      positions[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
      positions[i * 3 + 1] = Math.cos(phi) * radius * 0.62;
      positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [count, baseRadius]);

  useEffect(() => {
    return () => {
      particleGeo.dispose();
    };
  }, [particleGeo]);

  useFrame((_state, delta) => {
    if (!reducedMotion && pointsRef.current) {
      pointsRef.current.rotation.y -= delta * 0.032;
    }
  });

  return (
    <points ref={pointsRef} geometry={particleGeo}>
      <pointsMaterial
        size={baseRadius > 3 ? 0.055 : 0.045}
        color={isDark ? '#7DD3FC' : '#0284C7'}
        transparent
        opacity={isDark ? 0.55 : 0.36}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
};

/**
 * Compact preview orbital stage embedded directly in the Skills section header.
 * Zero HTML labels and lower geometry cost for smooth instant engagement on scroll.
 */
const PreviewOrbitScene: React.FC<{
  categories: CmsSkillCategory[];
  isDark: boolean;
  reducedMotion: boolean;
}> = ({ categories, isDark, reducedMotion }) => {
  const orbitRef = useRef<THREE.Group>(null);
  const floatRef = useRef<THREE.Group>(null);

  const beacons = useMemo(() => {
    const total = Math.max(1, categories.length);
    return categories.map((cat, idx) => {
      const angle = (idx / total) * Math.PI * 2;
      const radius = 2.05;
      return {
        id: cat.id,
        color: CLUSTER_COLORS[idx % CLUSTER_COLORS.length],
        pos: [
          Math.cos(angle) * radius,
          Math.sin(idx * 1.65) * 0.55,
          Math.sin(angle) * radius,
        ] as [number, number, number],
      };
    });
  }, [categories]);

  const spokesGeo = useMemo(() => {
    const coords: number[] = [];
    beacons.forEach((b) => {
      coords.push(0, 0, 0, b.pos[0], b.pos[1], b.pos[2]);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
    return geo;
  }, [beacons]);

  useEffect(() => {
    return () => {
      spokesGeo.dispose();
    };
  }, [spokesGeo]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    if (orbitRef.current) {
      orbitRef.current.rotation.y += delta * 0.16;
      const targetX = state.pointer.y * 0.16;
      const targetZ = -state.pointer.x * 0.1;
      orbitRef.current.rotation.x = THREE.MathUtils.damp(
        orbitRef.current.rotation.x,
        targetX,
        3,
        delta
      );
      orbitRef.current.rotation.z = THREE.MathUtils.damp(
        orbitRef.current.rotation.z,
        targetZ,
        3,
        delta
      );
    }
    if (floatRef.current) {
      floatRef.current.position.y = Math.sin(state.clock.elapsedTime * 1.15) * 0.08;
    }
  });

  return (
    <>
      <UniverseParticles isDark={isDark} reducedMotion={reducedMotion} count={90} baseRadius={2.5} />

      <group ref={orbitRef}>
        <group ref={floatRef}>
          <SkillCoreAssembly isDark={isDark} reducedMotion={reducedMotion} scale={0.92} />

          <lineSegments geometry={spokesGeo}>
            <lineBasicMaterial
              color={isDark ? '#38BDF8' : '#0284C7'}
              transparent
              opacity={isDark ? 0.25 : 0.18}
            />
          </lineSegments>

          <mesh rotation={[Math.PI / 2.2, 0, 0]}>
            <torusGeometry args={[2.05, 0.012, 10, 64]} />
            <meshBasicMaterial color={isDark ? '#38BDF8' : '#0284C7'} transparent opacity={0.22} />
          </mesh>

          {beacons.map((b, idx) => (
            <mesh key={b.id} position={b.pos}>
              {idx % 2 === 0 ? (
                <octahedronGeometry args={[0.14, 0]} />
              ) : (
                <dodecahedronGeometry args={[0.125, 0]} />
              )}
              <meshStandardMaterial
                color={b.color}
                metalness={0.58}
                roughness={0.28}
                emissive={b.color}
                emissiveIntensity={isDark ? 0.48 : 0.22}
              />
            </mesh>
          ))}
        </group>
      </group>
    </>
  );
};

const UniverseCluster: React.FC<{
  categories: CmsSkillCategory[];
  theme: ThemeMode;
  reducedMotion: boolean;
  selectedNode: SelectedUniverseNode | null;
  onSelectNode: (node: SelectedUniverseNode) => void;
}> = ({ categories, theme, reducedMotion, selectedNode, onSelectNode }) => {
  const isDark = theme === 'dark';
  const groupRef = useRef<THREE.Group>(null);
  const floatGroupRef = useRef<THREE.Group>(null);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const nodes = useMemo(() => {
    const hubs: Array<{
      id: string;
      title: string;
      summary: string;
      pos: [number, number, number];
      color: string;
      skills: Array<{
        name: string;
        detail: string;
        pos: [number, number, number];
      }>;
    }> = [];

    const totalCats = Math.max(1, categories.length);
    categories.forEach((cat, catIdx) => {
      const angle = (catIdx / totalCats) * Math.PI * 2;
      const radius = 3.25;
      const yHub = Math.sin(catIdx * 1.4) * 0.72;
      const hx = Math.cos(angle) * radius;
      const hz = Math.sin(angle) * radius;
      const cleanCat = cat.title.replace(/^\d+\.\s*/, '');
      const color = CLUSTER_COLORS[catIdx % CLUSTER_COLORS.length];

      const catSkills = cat.items.slice(0, 6).map((skill, sIdx, arr) => {
        const sAngle = angle + ((sIdx / Math.max(1, arr.length)) * Math.PI * 1.4 - 0.7);
        const sRadius = 1.05 + (sIdx % 2) * 0.34;
        return {
          name: skill.name,
          detail: skill.detail,
          pos: [
            hx + Math.cos(sAngle) * sRadius,
            yHub + Math.sin(sIdx * 1.7) * 0.55,
            hz + Math.sin(sAngle) * sRadius,
          ] as [number, number, number],
        };
      });

      hubs.push({
        id: cat.id,
        title: cleanCat,
        summary: cat.summary,
        pos: [hx, yHub, hz],
        color,
        skills: catSkills,
      });
    });

    return hubs;
  }, [categories]);

  const constellationLinesGeo = useMemo(() => {
    const coords: number[] = [];
    nodes.forEach((hub) => {
      coords.push(0, 0, 0, hub.pos[0], hub.pos[1], hub.pos[2]);
      hub.skills.forEach((skill) => {
        coords.push(
          hub.pos[0],
          hub.pos[1],
          hub.pos[2],
          skill.pos[0],
          skill.pos[1],
          skill.pos[2]
        );
      });
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
    return geo;
  }, [nodes]);

  useEffect(() => {
    return () => {
      constellationLinesGeo.dispose();
      document.body.style.cursor = 'auto';
    };
  }, [constellationLinesGeo]);

  useFrame((state, delta) => {
    if (reducedMotion || !groupRef.current) return;

    groupRef.current.rotation.y += delta * 0.075;
    const targetRotX = state.pointer.y * 0.14;
    const targetRotZ = -state.pointer.x * 0.08;
    groupRef.current.rotation.x = THREE.MathUtils.damp(
      groupRef.current.rotation.x,
      targetRotX,
      3.5,
      delta
    );
    groupRef.current.rotation.z = THREE.MathUtils.damp(
      groupRef.current.rotation.z,
      targetRotZ,
      3.5,
      delta
    );

    if (floatGroupRef.current) {
      floatGroupRef.current.position.y = Math.sin(state.clock.elapsedTime * 1.1) * 0.09;
    }
  });

  return (
    <>
      <UniverseParticles isDark={isDark} reducedMotion={reducedMotion} />

      <group ref={groupRef}>
        <group ref={floatGroupRef}>
          {/* Constellation connecting filaments */}
          <lineSegments geometry={constellationLinesGeo}>
            <lineBasicMaterial
              color={isDark ? '#38BDF8' : '#0284C7'}
              transparent
              opacity={isDark ? 0.24 : 0.16}
            />
          </lineSegments>

          {/* Multi-part Procedural Core Assembly */}
          <SkillCoreAssembly
            isDark={isDark}
            reducedMotion={reducedMotion}
            scale={0.85}
            onClickCore={() =>
              onSelectNode({
                name: 'Mahnoor · Tech Constellation',
                category: 'Core Profile',
                detail: `${categories.length} engineering, 3D creative, Python data, and AI domains connected in real time.`,
                type: 'category',
              })
            }
          />

          <mesh rotation={[Math.PI / 2.2, 0, 0]}>
            <torusGeometry args={[3.25, 0.015, 12, 96]} />
            <meshBasicMaterial color="#0EA5E9" transparent opacity={0.22} />
          </mesh>

          <mesh rotation={[Math.PI / 2.6, 0.35, 0]}>
            <torusGeometry args={[4.15, 0.01, 10, 96]} />
            <meshBasicMaterial color="#14B8A6" transparent opacity={0.16} />
          </mesh>

          {nodes.map((hub) => {
            const isHubHovered = hoveredKey === `hub-${hub.id}`;
            const isHubSelected =
              selectedNode?.type === 'category' && selectedNode.name === hub.title;
            return (
              <group key={hub.id}>
                <mesh
                  position={hub.pos}
                  scale={isHubHovered || isHubSelected ? 1.28 : 1}
                  onPointerOver={(e) => {
                    e.stopPropagation();
                    setHoveredKey(`hub-${hub.id}`);
                    document.body.style.cursor = 'pointer';
                  }}
                  onPointerOut={() => {
                    setHoveredKey(null);
                    document.body.style.cursor = 'auto';
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectNode({
                      name: hub.title,
                      category: 'Skill Category',
                      detail: hub.summary,
                      type: 'category',
                    });
                  }}
                >
                  <dodecahedronGeometry args={[0.29, 0]} />
                  <meshStandardMaterial
                    color={hub.color}
                    metalness={0.58}
                    roughness={0.28}
                    emissive={hub.color}
                    emissiveIntensity={isHubHovered || isHubSelected ? 0.72 : 0.25}
                  />
                  <Html
                    position={[0, 0.45, 0]}
                    center
                    distanceFactor={9}
                    style={{ pointerEvents: 'none' }}
                  >
                    <span
                      className={`whitespace-nowrap rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        isHubSelected
                          ? 'border-sky-400 bg-[#0284C7] text-white'
                          : isDark
                          ? 'border-sky-500/35 bg-[#090F1A]/90 text-white'
                          : 'border-slate-200 bg-white/95 text-[#0F172A] shadow-xs'
                      }`}
                    >
                      {hub.title}
                    </span>
                  </Html>
                </mesh>

                {hub.skills.map((skill) => {
                  const sKey = `skill-${hub.id}-${skill.name}`;
                  const isSkillHovered = hoveredKey === sKey;
                  const isSkillSelected =
                    selectedNode?.type === 'skill' && selectedNode.name === skill.name;
                  return (
                    <mesh
                      key={sKey}
                      position={skill.pos}
                      scale={isSkillHovered || isSkillSelected ? 1.48 : 1}
                      onPointerOver={(e) => {
                        e.stopPropagation();
                        setHoveredKey(sKey);
                        document.body.style.cursor = 'pointer';
                        onSelectNode({
                          name: skill.name,
                          category: hub.title,
                          detail: skill.detail,
                          type: 'skill',
                        });
                      }}
                      onPointerOut={() => {
                        setHoveredKey(null);
                        document.body.style.cursor = 'auto';
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectNode({
                          name: skill.name,
                          category: hub.title,
                          detail: skill.detail,
                          type: 'skill',
                        });
                      }}
                    >
                      <sphereGeometry args={[0.14, 16, 16]} />
                      <meshStandardMaterial
                        color={
                          isSkillHovered || isSkillSelected
                            ? isDark
                              ? '#FFFFFF'
                              : '#0F172A'
                            : isDark
                            ? '#7DD3FC'
                            : '#0284C7'
                        }
                        metalness={0.42}
                        roughness={0.25}
                        emissive={hub.color}
                        emissiveIntensity={
                          isSkillHovered || isSkillSelected ? 0.85 : isDark ? 0.3 : 0.14
                        }
                      />
                    </mesh>
                  );
                })}
              </group>
            );
          })}
        </group>
      </group>
    </>
  );
};

export const SkillsUniverseCanvas: React.FC<SkillsUniverseCanvasProps> = ({
  categories,
  theme,
  selectedNode,
  onSelectNode,
  variant = 'full',
}) => {
  const { isMobile, reducedMotion, isSoftwareGl } = useMotionCapabilities();
  const [contextLost, setContextLost] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const envTexRef = useRef<THREE.Texture | null>(null);
  const isActive = useCanvasActive(containerRef);
  const isPreview = variant === 'preview';

  useEffect(() => {
    return () => {
      envTexRef.current?.dispose();
      envTexRef.current = null;
    };
  }, []);

  if (contextLost) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 p-6 text-center dark:border-sky-500/20 dark:bg-[#0C121E] ${
          isPreview ? 'h-[260px] sm:h-[290px]' : 'h-[430px]'
        }`}
      >
        <p className="font-display text-base font-semibold text-[#0F172A] dark:text-white">
          3D Skill Core Paused
        </p>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          Explore every technology in the Skills Grid or Domain Chart.
        </p>
      </div>
    );
  }

  return (
    <div className={isPreview ? '' : 'space-y-4'}>
      <div
        ref={containerRef}
        className={`relative w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F8FAFC] via-[#EFF6FF] to-sky-50/90 dark:border-sky-500/25 dark:from-[#070D17] dark:via-[#0B1628] dark:to-[#06090F] ${
          isPreview ? 'h-[250px] sm:h-[290px] lg:h-[310px]' : 'h-[440px] sm:h-[480px]'
        }`}
      >
        <Canvas
          frameloop={isActive ? 'always' : 'demand'}
          dpr={isSoftwareGl ? 1 : isMobile ? [1, 1.5] : [1, 2]}
          camera={{
            position: isPreview ? [0, 1.15, 4.9] : [0, 2.2, 6.9],
            fov: isPreview ? 42 : 46,
          }}
          gl={{
            antialias: !isSoftwareGl,
            alpha: true,
            powerPreference: 'high-performance',
          }}
          onCreated={({ gl, scene }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            const pmrem = new THREE.PMREMGenerator(gl);
            const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
            envTexRef.current?.dispose();
            envTexRef.current = envTex;
            scene.environment = envTex;
            pmrem.dispose();

            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <hemisphereLight
            args={[
              theme === 'dark' ? '#E0F2FE' : '#FFFFFF',
              theme === 'dark' ? '#0C121E' : '#CBD5E1',
              theme === 'dark' ? 0.85 : 1.1,
            ]}
          />
          <directionalLight position={[5, 6, 4]} intensity={1.65} color="#FFF8EE" />
          <directionalLight position={[-5, -2, -4]} intensity={1.05} color="#0EA5E9" />

          {isPreview ? (
            <PreviewOrbitScene
              categories={categories}
              isDark={theme === 'dark'}
              reducedMotion={reducedMotion}
            />
          ) : (
            <UniverseCluster
              categories={categories}
              theme={theme}
              reducedMotion={reducedMotion}
              selectedNode={selectedNode}
              onSelectNode={onSelectNode}
            />
          )}

          <OrbitControls
            enableZoom={false}
            enablePan={false}
            enableDamping={!isSoftwareGl}
            dampingFactor={0.05}
            autoRotate={!reducedMotion}
            autoRotateSpeed={isPreview ? 0.55 : 0.35}
          />
        </Canvas>
      </div>

      {/* Inspector Strip kept strictly outside WebGL surface (zero backdrop-filter over canvas) */}
      {!isPreview && (
        <div className="studio-card flex flex-col justify-between gap-3 rounded-xl p-4 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#0369A1] dark:text-[#38BDF8]">
              {selectedNode?.category || '3D Skill Universe · Interactive Orbit'}
            </p>
            <h3 className="mt-0.5 font-display text-base font-bold text-[#0F172A] dark:text-white">
              {selectedNode?.name || 'Drag to orbit or click any glowing node to inspect'}
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {selectedNode?.detail ||
                `Each hub maps one of Mahnoor's ${categories.length} engineering domains across Frontend, AI, Three.js 3D, Python Data, Backend, Languages, and Tools.`}
            </p>
          </div>
          <span className="shrink-0 font-mono text-[11px] text-slate-600 dark:text-slate-400">
            Drag to rotate · Click node
          </span>
        </div>
      )}
    </div>
  );
};

export default SkillsUniverseCanvas;
