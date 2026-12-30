import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { ThemeMode } from '../../hooks/useLocalStorage';

interface SkillStar3DCanvasProps {
  theme: ThemeMode;
  reducedMotion: boolean;
  className?: string;
}

function createFourPointStarShape(outer = 1.0, inner = 0.28): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(0, outer);
  shape.quadraticCurveTo(inner * 0.65, inner * 0.65, outer, 0);
  shape.quadraticCurveTo(inner * 0.65, -inner * 0.65, 0, -outer);
  shape.quadraticCurveTo(-inner * 0.65, -inner * 0.65, -outer, 0);
  shape.quadraticCurveTo(-inner * 0.65, inner * 0.65, 0, outer);
  return shape;
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const SkillStar3DCanvas: React.FC<SkillStar3DCanvasProps> = ({
  theme,
  reducedMotion,
  className = 'h-16 w-16 sm:h-[72px] sm:w-[72px]',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const themeRef = useRef<ThemeMode>(theme);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const materialRefs = useRef<{
    star?: THREE.MeshPhysicalMaterial;
    ring?: THREE.MeshStandardMaterial;
    node?: THREE.MeshStandardMaterial;
  }>({});
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    themeRef.current = theme;
    const isDark = theme === 'dark';
    const { star, ring, node } = materialRefs.current;
    if (star) {
      star.color.set(isDark ? '#F1F5F9' : '#0B0F17');
      star.emissive.set(isDark ? '#0EA5E9' : '#000000');
      star.emissiveIntensity = isDark ? 0.14 : 0;
      star.needsUpdate = true;
    }
    if (ring) {
      ring.color.set(isDark ? '#7DD3FC' : '#334155');
      ring.needsUpdate = true;
    }
    if (node) {
      node.color.set(isDark ? '#38BDF8' : '#0284C7');
      node.emissive.set(isDark ? '#38BDF8' : '#0284C7');
      node.needsUpdate = true;
    }
  }, [theme]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    const isSoftwareGl = detectSoftwareGl();

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return;
    }

    const width = Math.max(container.clientWidth, 64);
    const height = Math.max(container.clientHeight, 64);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 30);
    camera.position.set(0, 0, 4.1);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const isDark = themeRef.current === 'dark';

    // Warm/cool 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight('#F0F9FF', '#334155', 1.1);
    const keyLight = new THREE.DirectionalLight('#FFF7ED', 2.2);
    keyLight.position.set(3.5, 4.2, 4);
    const rimLight = new THREE.DirectionalLight('#38BDF8', 1.45);
    rimLight.position.set(-4, -2.5, -2.5);
    scene.add(hemiLight, keyLight, rimLight);

    // Composite 3-part 3D sculpture: beveled star prism + brushed orbital ring + accent satellites
    const root = new THREE.Group();
    scene.add(root);

    const starShape = createFourPointStarShape(0.95, 0.25);
    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.09,
      bevelSegments: 4,
      curveSegments: 16,
    });
    starGeo.center();

    const starMat = new THREE.MeshPhysicalMaterial({
      color: isDark ? '#F1F5F9' : '#0B0F17',
      metalness: 0.92,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      emissive: isDark ? '#0EA5E9' : '#000000',
      emissiveIntensity: isDark ? 0.14 : 0,
    });
    const starMesh = new THREE.Mesh(starGeo, starMat);
    root.add(starMesh);

    const ringGroup = new THREE.Group();
    ringGroup.rotation.set(Math.PI * 0.34, -Math.PI * 0.15, 0.22);
    const ringGeo = new THREE.TorusGeometry(1.18, 0.032, 14, 64);
    const ringMat = new THREE.MeshStandardMaterial({
      color: isDark ? '#7DD3FC' : '#334155',
      metalness: 0.88,
      roughness: 0.44,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringGroup.add(ringMesh);

    const nodeGeo = new THREE.SphereGeometry(0.085, 16, 16);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: isDark ? '#38BDF8' : '#0284C7',
      metalness: 0.35,
      roughness: 0.2,
      emissive: isDark ? '#38BDF8' : '#0284C7',
      emissiveIntensity: 0.55,
    });
    const satA = new THREE.Mesh(nodeGeo, nodeMat);
    satA.position.set(1.18, 0, 0);
    const satB = new THREE.Mesh(nodeGeo, nodeMat);
    satB.position.set(-1.18, 0, 0);
    ringGroup.add(satA, satB);
    root.add(ringGroup);

    materialRefs.current = { star: starMat, ring: ringMat, node: nodeMat };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onPointerMove = (e: PointerEvent) => {
      const xNorm = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      const yNorm = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
      pointerRef.current.x = xNorm;
      pointerRef.current.y = yNorm;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 90);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 85);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!reducedMotionRef.current) {
        starMesh.rotation.y += dt * 0.72;
        starMesh.rotation.x = THREE.MathUtils.damp(
          starMesh.rotation.x,
          pointerRef.current.y * 0.35 + Math.sin(now * 0.0012) * 0.14,
          4.5,
          dt
        );
        ringGroup.rotation.z += dt * 0.55;
        ringGroup.rotation.y = THREE.MathUtils.damp(
          ringGroup.rotation.y,
          -Math.PI * 0.15 + pointerRef.current.x * 0.35,
          4.0,
          dt
        );
        root.rotation.y = THREE.MathUtils.damp(
          root.rotation.y,
          pointerRef.current.x * 0.42,
          4.0,
          dt
        );
      }

      renderer.render(scene, camera);

      if (reducedMotionRef.current) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    const resizeObserver = new ResizeObserver(() => {
      if (disposed) return;
      const w = Math.max(container.clientWidth, 48);
      const h = Math.max(container.clientHeight, 48);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (reducedMotionRef.current) {
        renderer.render(scene, camera);
      }
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      starGeo.dispose();
      starMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      envTex.dispose();
      renderer.dispose();
      materialRefs.current = {};
    };
  }, []);

  if (fallback) {
    return (
      <div
        className={`flex items-center justify-center ${className}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 48 48" className="h-10 w-10 text-neutral-950 dark:text-white">
          <path
            d="M24 2C25.8 14.5 33.5 22.2 46 24C33.5 25.8 25.8 33.5 24 46C22.2 33.5 14.5 25.8 2 24C14.5 22.2 22.2 14.5 24 2Z"
            fill="currentColor"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
};

export default SkillStar3DCanvas;
