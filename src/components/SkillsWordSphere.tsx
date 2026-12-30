import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ThemeMode } from '../hooks/useLocalStorage';
import {
  SKILL_DOMAINS,
  type NormalizedSkill,
  type SkillFilterId,
} from './skills/skillsData';

interface SkillsWordSphereProps {
  skills: NormalizedSkill[];
  theme: ThemeMode;
  reducedMotion: boolean;
  activeFilter: SkillFilterId;
  selectedUid?: string | null;
  highlightedUid?: string | null;
  focusRequest?: { uid: string; nonce: number } | null;
  onSelectSkill: (uid: string) => void;
  onHoverSkill: (uid: string | null) => void;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

type Mat3 = [
  number, number, number,
  number, number, number,
  number, number, number
];

const IDENTITY_MAT3: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

function axisAngleToMat3(ax: number, ay: number, az: number, angle: number): Mat3 {
  const len = Math.hypot(ax, ay, az);
  if (len < 1e-8 || Math.abs(angle) < 1e-8) return [...IDENTITY_MAT3] as Mat3;
  const x = ax / len;
  const y = ay / len;
  const z = az / len;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;

  return [
    t * x * x + c,     t * x * y - s * z, t * x * z + s * y,
    t * x * y + s * z, t * y * y + c,     t * y * z - s * x,
    t * x * z - s * y, t * y * z + s * x, t * z * z + c,
  ];
}

function mulMat3(a: Mat3, b: Mat3): Mat3 {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],

    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],

    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

function transformVec3(m: Mat3, v: Vec3, out: Vec3): void {
  out.x = m[0] * v.x + m[1] * v.y + m[2] * v.z;
  out.y = m[3] * v.x + m[4] * v.y + m[5] * v.z;
  out.z = m[6] * v.x + m[7] * v.y + m[8] * v.z;
}

function orthonormalizeMat3(m: Mat3): void {
  let x0 = m[0], x1 = m[3], x2 = m[6];
  const lx = Math.hypot(x0, x1, x2) || 1;
  x0 /= lx; x1 /= lx; x2 /= lx;

  let y0 = m[1], y1 = m[4], y2 = m[7];
  const dot = x0 * y0 + x1 * y1 + x2 * y2;
  y0 -= dot * x0; y1 -= dot * x1; y2 -= dot * x2;
  const ly = Math.hypot(y0, y1, y2) || 1;
  y0 /= ly; y1 /= ly; y2 /= ly;

  const z0 = x1 * y2 - x2 * y1;
  const z1 = x2 * y0 - x0 * y2;
  const z2 = x0 * y1 - x1 * y0;

  m[0] = x0; m[1] = y0; m[2] = z0;
  m[3] = x1; m[4] = y1; m[5] = z1;
  m[6] = x2; m[7] = y2; m[8] = z2;
}

/**
 * Collision-free Fibonacci sphere + width-weighted iterative angular repulsion
 * so wide labels (e.g. "ML & Deep Learning", "Prompt Eng.") keep clean breathing room.
 */
function buildCollisionFreeSphere(skills: NormalizedSkill[]): Vec3[] {
  const count = skills.length;
  if (count === 0) return [];
  if (count === 1) return [{ x: 0, y: 0, z: 1 }];

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const pts: Vec3[] = [];
  const radii: number[] = [];

  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    pts.push({
      x: Math.cos(theta) * r,
      y,
      z: Math.sin(theta) * r,
    });
    const tierBoost =
      skills[i].tier === 'hero' ? 1.2 : skills[i].tier === 'secondary' ? 1.06 : 0.94;
    const charWeight = Math.min(1.38, 0.85 + skills[i].sphereLabel.length * 0.03);
    radii.push(0.42 * tierBoost * charWeight);
  }

  // Iterative spherical repulsion pass
  const iterations = 64;
  for (let iter = 0; iter < iterations; iter++) {
    const forces: Vec3[] = pts.map(() => ({ x: 0, y: 0, z: 0 }));

    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const dx = pts[i].x - pts[j].x;
        const dy = (pts[i].y - pts[j].y) * 1.15; // Slightly prefer vertical separation for wide text
        const dz = pts[i].z - pts[j].z;
        const distSq = dx * dx + dy * dy + dz * dz;
        const minDist = (radii[i] + radii[j]) * 0.82;

        if (distSq < minDist * minDist) {
          const dist = Math.max(Math.sqrt(distSq), 0.001);
          const overlap = (minDist - dist) / minDist;
          const strength = overlap * 0.09;
          const fx = (dx / dist) * strength;
          const fy = (dy / dist) * strength;
          const fz = (dz / dist) * strength;

          forces[i].x += fx;
          forces[i].y += fy;
          forces[i].z += fz;
          forces[j].x -= fx;
          forces[j].y -= fy;
          forces[j].z -= fz;
        }
      }
    }

    for (let i = 0; i < count; i++) {
      pts[i].x += forces[i].x;
      pts[i].y += forces[i].y;
      pts[i].z += forces[i].z;
      const len = Math.hypot(pts[i].x, pts[i].y, pts[i].z) || 1;
      pts[i].x /= len;
      pts[i].y /= len;
      pts[i].z /= len;
    }
  }

  return pts;
}

function buildOrbitalDust(count: number): Vec3[] {
  const pts: Vec3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const t = golden * i * 1.97;
    const rad = 0.94 + ((i * 13) % 19) * 0.011;
    pts.push({
      x: Math.cos(t) * r * rad,
      y: y * rad,
      z: Math.sin(t) * r * rad,
    });
  }
  return pts;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export const SkillsWordSphere: React.FC<SkillsWordSphereProps> = ({
  skills,
  theme,
  reducedMotion,
  activeFilter,
  selectedUid,
  highlightedUid,
  focusRequest,
  onSelectSkill,
  onHoverSkill,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [dragging, setDragging] = useState(false);

  const isDark = theme === 'dark';
  const isDarkRef = useRef(isDark);
  const activeFilterRef = useRef<SkillFilterId>(activeFilter);
  const selectedUidRef = useRef<string | null>(selectedUid ?? null);
  const highlightedUidRef = useRef<string | null>(highlightedUid ?? null);
  const isVisibleRef = useRef(true);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    activeFilterRef.current = activeFilter;
  }, [activeFilter]);

  useEffect(() => {
    selectedUidRef.current = selectedUid ?? null;
  }, [selectedUid]);

  useEffect(() => {
    highlightedUidRef.current = highlightedUid ?? null;
  }, [highlightedUid]);

  const basePoints = useMemo(() => buildCollisionFreeSphere(skills), [skills]);
  const dustPoints = useMemo(() => buildOrbitalDust(34), []);

  const stateRef = useRef({
    mat: mulMat3(
      axisAngleToMat3(1, 0, 0, -0.14),
      axisAngleToMat3(0, 1, 0, 0.32)
    ),
    velX: 0.032,
    velY: 0.19,
    smoothDragVx: 0,
    smoothDragVy: 0,
    isDragging: false,
    hoveredIndex: -1,
    isContainerHovered: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    lastMoveTime: 0,
    focusIndex: -1,
    introProgress: reducedMotion ? 1 : 0,
    introStarted: reducedMotion,
    pointerNx: 0,
    pointerNy: 0,
    smoothPx: 0,
    smoothPy: 0,
    radius: 220,
    width: 680,
    height: 500,
    frameCount: 0,
  });

  // Pause animation loop when offscreen + trigger intro stagger on first sight
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      isVisibleRef.current = true;
      stateRef.current.introStarted = true;
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        isVisibleRef.current = visible;
        if (visible) {
          stateRef.current.introStarted = true;
        }
      },
      { threshold: 0.06, rootMargin: '80px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      stateRef.current.introProgress = 1;
      stateRef.current.introStarted = true;
    }
  }, [reducedMotion]);

  // Size synced wireframe orbital canvas & responsive sphere radius
  useEffect(() => {
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    const updateSize = () => {
      const w = Math.max(280, el.clientWidth || 320);
      const h = Math.max(320, el.clientHeight || 360);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      stateRef.current.width = w;
      stateRef.current.height = h;
      const isCompact = w < 520;
      stateRef.current.radius = isCompact
        ? Math.max(104, Math.min(156, w * 0.34))
        : Math.max(168, Math.min(238, Math.min(w, h) * 0.43));

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Rotate smoothly to face clicked/selected skill
  useEffect(() => {
    if (!focusRequest) return;
    const idx = skills.findIndex((s) => s.uid === focusRequest.uid);
    if (idx < 0) return;
    stateRef.current.focusIndex = idx;
    stateRef.current.velX = 0;
    stateRef.current.velY = 0;
  }, [focusRequest, skills]);

  // Main 60fps imperative RAF loop (pauses updates cleanly when offscreen)
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;
    const scratch: Vec3 = { x: 0, y: 0, z: 0 };
    const scratchRing: Vec3 = { x: 0, y: 0, z: 0 };
    let rafId = 0;
    let lastTime = performance.now();

    const drawWireframeOrb = (
      st: typeof stateRef.current,
      timeSec: number,
      introEase: number
    ) => {
      if (!ctx || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = st.width;
      const h = st.height;
      const cx = w * 0.5 + st.smoothPx * 0.25;
      const cy = h * 0.5 + st.smoothPy * 0.25;
      const r = st.radius * (0.8 + introEase * 0.2);
      const dark = isDarkRef.current;
      const spreadX = w < 520 ? 1.12 : 1.28;
      const spreadY = 0.92;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Clean, subtle neutral-white / slate radial backlight (NO muddy peach blob)
      const coreGlow = ctx.createRadialGradient(
        cx,
        cy,
        r * 0.04,
        cx,
        cy,
        r * 1.15
      );
      if (dark) {
        coreGlow.addColorStop(0, 'rgba(148, 163, 184, 0.09)');
        coreGlow.addColorStop(0.55, 'rgba(30, 41, 59, 0.04)');
        coreGlow.addColorStop(1, 'rgba(11, 17, 32, 0)');
      } else {
        coreGlow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        coreGlow.addColorStop(0.5, 'rgba(241, 245, 249, 0.45)');
        coreGlow.addColorStop(1, 'rgba(241, 245, 249, 0)');
      }
      ctx.fillStyle = coreGlow;
      ctx.fillRect(0, 0, w, h);

      // Faint crisp orbital wireframe rings behind the labels
      const drawRing = (
        axis: [number, number, number],
        angle: number,
        strokeColor: string,
        dashed = false
      ) => {
        const rm = mulMat3(st.mat, axisAngleToMat3(axis[0], axis[1], axis[2], angle));
        ctx.save();
        if (dashed) ctx.setLineDash([4, 6]);
        ctx.beginPath();
        const steps = 84;
        for (let i = 0; i <= steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          transformVec3(rm, { x: Math.cos(a), y: Math.sin(a), z: 0 }, scratchRing);
          const persp = 740 / (740 - scratchRing.z * r * 0.65);
          const px = cx + scratchRing.x * r * spreadX * 0.94 * persp;
          const py = cy + scratchRing.y * r * spreadY * 0.94 * persp;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      };

      drawRing(
        [1, 0.25, 0],
        Math.PI * 0.46 + timeSec * 0.03,
        dark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(148, 163, 184, 0.22)'
      );
      drawRing(
        [0.2, 1, 0.15],
        -Math.PI * 0.24 - timeSec * 0.025,
        dark ? 'rgba(45, 212, 191, 0.13)' : 'rgba(13, 148, 136, 0.16)',
        true
      );
      drawRing(
        [0.65, 0.4, 0.3],
        Math.PI * 0.12 + timeSec * 0.02,
        dark ? 'rgba(148, 163, 184, 0.09)' : 'rgba(71, 85, 105, 0.11)'
      );

      // Minimal crisp orbital micro-nodes
      for (let i = 0; i < dustPoints.length; i++) {
        transformVec3(st.mat, dustPoints[i], scratchRing);
        const depth = (scratchRing.z + 1) * 0.5;
        const persp = 740 / (740 - scratchRing.z * r * 0.65);
        const px = cx + scratchRing.x * r * spreadX * persp;
        const py = cy + scratchRing.y * r * spreadY * persp;
        const alpha = (0.08 + depth * 0.2) * introEase;
        ctx.beginPath();
        ctx.arc(px, py, 0.8 + depth * 1.15, 0, Math.PI * 2);
        ctx.fillStyle = dark
          ? `rgba(148, 163, 184, ${alpha.toFixed(3)})`
          : `rgba(100, 116, 139, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
    };

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (!isVisibleRef.current) {
        lastTime = now;
        return;
      }

      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
      lastTime = now;
      const timeSec = now * 0.001;
      const st = stateRef.current;

      if (st.introStarted && st.introProgress < 1) {
        st.introProgress = Math.min(1, st.introProgress + dt * 1.05);
      }
      const introEase = easeOutCubic(st.introProgress);

      const targetPx = st.isContainerHovered ? st.pointerNx * 10 : 0;
      const targetPy = st.isContainerHovered ? st.pointerNy * 8 : 0;
      st.smoothPx += (targetPx - st.smoothPx) * Math.min(1, dt * 5);
      st.smoothPy += (targetPy - st.smoothPy) * Math.min(1, dt * 5);

      const highlighted = highlightedUidRef.current;
      const activeIdx =
        st.hoveredIndex >= 0
          ? st.hoveredIndex
          : highlighted
          ? skills.findIndex((s) => s.uid === highlighted)
          : -1;

      if (!st.isDragging) {
        if (st.focusIndex >= 0 && basePoints[st.focusIndex]) {
          transformVec3(st.mat, basePoints[st.focusIndex], scratch);
          const angle = Math.acos(Math.max(-1, Math.min(1, scratch.z)));
          const ax = scratch.y;
          const ay = -scratch.x;
          const axisLen = Math.hypot(ax, ay);
          if (angle < 0.012 || axisLen < 1e-4) {
            st.focusIndex = -1;
          } else {
            const step = angle * Math.min(1, dt * 7);
            st.mat = mulMat3(axisAngleToMat3(ax, ay, 0, step), st.mat);
          }
        } else if (!reducedMotion) {
          // Pause smoothly on hovered/highlighted node, slow gently inside sphere
          const speedScale = activeIdx >= 0 ? 0.08 : st.isContainerHovered ? 0.35 : 1;
          const baseVy = 0.2;
          const baseVx = 0.032 + Math.sin(timeSec * 0.4) * 0.018;
          const blend = 1 - Math.exp(-2.4 * dt);
          st.velY += (baseVy - st.velY) * blend;
          st.velX += (baseVx - st.velX) * blend;

          st.mat = mulMat3(
            axisAngleToMat3(0, 1, 0, st.velY * speedScale * dt),
            mulMat3(axisAngleToMat3(1, 0, 0, st.velX * speedScale * dt), st.mat)
          );
        } else {
          const damp = Math.exp(-6.5 * dt);
          st.velY *= damp;
          st.velX *= damp;
          if (Math.abs(st.velY) > 0.002 || Math.abs(st.velX) > 0.002) {
            st.mat = mulMat3(
              axisAngleToMat3(0, 1, 0, st.velY * dt),
              mulMat3(axisAngleToMat3(1, 0, 0, st.velX * dt), st.mat)
            );
          }
        }
      }

      st.frameCount += 1;
      if (st.frameCount % 60 === 0) orthonormalizeMat3(st.mat);

      const r = st.radius * (reducedMotion ? 1 : 1 + Math.sin(timeSec * 0.85) * 0.018);
      const spreadX = st.width < 520 ? 1.1 : 1.28;
      const spreadY = 0.92;
      const perspective = 740;
      const dark = isDarkRef.current;
      const filter = activeFilterRef.current;
      const selected = selectedUidRef.current;

      drawWireframeOrb(st, timeSec, introEase);

      for (let i = 0; i < basePoints.length; i++) {
        const el = itemRefs.current[i];
        const skill = skills[i];
        if (!el || !skill) continue;

        transformVec3(st.mat, basePoints[i], scratch);
        const t = (scratch.z + 1) * 0.5; // 0 = back, 1 = front

        const staggerStart = (i / Math.max(1, basePoints.length)) * 0.3;
        const localIntro = Math.max(
          0,
          Math.min(1, (st.introProgress - staggerStart) / 0.7)
        );
        const localEase = easeOutCubic(localIntro);

        const matchesFilter = filter === 'all' || skill.domain === filter;
        const isFocused = i === activeIdx || skill.uid === selected;

        // Clear depth tiers: front (sharp, 1.0), mid (0.65, 0.5px blur), back (0.25, 1.5px blur)
        let depthOpacity: number;
        let depthBlur: string;
        let depthScale: number;

        if (t > 0.66) {
          depthOpacity = 0.84 + ((t - 0.66) / 0.34) * 0.16; // -> 1.0
          depthBlur = 'none';
          depthScale = 0.92 + ((t - 0.66) / 0.34) * 0.12; // -> 1.04
        } else if (t > 0.36) {
          depthOpacity = 0.52 + ((t - 0.36) / 0.3) * 0.24; // ~0.65 mid
          depthBlur = 'blur(0.5px)';
          depthScale = 0.78 + ((t - 0.36) / 0.3) * 0.12;
        } else {
          depthOpacity = 0.22 + (t / 0.36) * 0.12; // ~0.25 back
          depthBlur = 'blur(1.5px)';
          depthScale = 0.64 + (t / 0.36) * 0.12;
        }

        let finalOpacity = depthOpacity * localEase;
        let finalScale = depthScale * (0.55 + localEase * 0.45);
        let finalBlur = depthBlur;

        if (!matchesFilter) {
          finalOpacity = 0.12 * localEase;
          finalScale = Math.min(finalScale, 0.9) * 0.9;
          finalBlur = 'blur(1.2px)';
        } else if (isFocused) {
          finalOpacity = localEase;
          finalScale = Math.max(depthScale, 1) * 1.24;
          finalBlur = 'none';
        }

        const zWorld = scratch.z * r * (0.4 + localEase * 0.6);
        const persp = perspective / (perspective - zWorld * 0.68);
        const bobY = reducedMotion
          ? 0
          : Math.sin(timeSec * 1.05 + i * 0.8) * 2.2;

        const x =
          scratch.x * r * spreadX * persp * (0.65 + localEase * 0.35) +
          st.smoothPx * (t - 0.35);
        const y =
          (scratch.y * r * spreadY * persp + bobY) * (0.65 + localEase * 0.35) +
          st.smoothPy * (t - 0.35);

        const zIndex = isFocused ? 220 : matchesFilter ? Math.round(40 + t * 100) : Math.round(t * 25);

        el.style.transform = `translate3d(-50%, -50%, 0) translate3d(${x.toFixed(
          1
        )}px, ${y.toFixed(1)}px, 0) scale(${finalScale.toFixed(3)})`;
        el.style.opacity = finalOpacity.toFixed(3);
        el.style.filter = finalBlur;
        el.style.zIndex = String(zIndex);

        const meta = SKILL_DOMAINS[skill.domain];
        if (isFocused) {
          el.style.textShadow = `0 6px 18px ${dark ? meta.glowDark : meta.glowLight}`;
          el.style.backgroundColor = dark
            ? 'rgba(15, 23, 42, 0.85)'
            : 'rgba(255, 255, 255, 0.92)';
          el.style.borderColor = dark
            ? 'rgba(255, 255, 255, 0.22)'
            : 'rgba(15, 23, 42, 0.12)';
          el.style.boxShadow = dark
            ? '0 10px 26px rgba(0, 0, 0, 0.4)'
            : '0 8px 20px rgba(15, 23, 42, 0.08)';
        } else if (t > 0.72 && matchesFilter) {
          el.style.textShadow = 'none';
          el.style.backgroundColor = dark
            ? 'rgba(15, 23, 42, 0.38)'
            : 'rgba(255, 255, 255, 0.56)';
          el.style.borderColor = 'transparent';
          el.style.boxShadow = 'none';
        } else {
          el.style.textShadow = 'none';
          el.style.backgroundColor = 'transparent';
          el.style.borderColor = 'transparent';
          el.style.boxShadow = 'none';
        }
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [basePoints, dustPoints, reducedMotion, skills]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = stateRef.current;
    st.isDragging = true;
    st.moved = false;
    st.focusIndex = -1;
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    st.lastMoveTime = performance.now();
    st.smoothDragVx = 0;
    st.smoothDragVy = 0;
    setDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = stateRef.current;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      st.pointerNx = (e.clientX - rect.left) / rect.width - 0.5;
      st.pointerNy = (e.clientY - rect.top) / rect.height - 0.5;
    }

    if (!st.isDragging) return;
    const now = performance.now();
    const dx = e.clientX - st.lastX;
    const dy = e.clientY - st.lastY;
    const dtSec = Math.max((now - st.lastMoveTime) / 1000, 0.008);

    if (Math.abs(dx) > 2.5 || Math.abs(dy) > 2.5) st.moved = true;
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    st.lastMoveTime = now;

    const angleY = dx * 0.0068;
    const angleX = -dy * 0.0068;
    st.mat = mulMat3(
      axisAngleToMat3(0, 1, 0, angleY),
      mulMat3(axisAngleToMat3(1, 0, 0, angleX), st.mat)
    );

    const instVy = Math.max(-5.5, Math.min(5.5, angleY / dtSec));
    const instVx = Math.max(-5.5, Math.min(5.5, angleX / dtSec));
    st.smoothDragVy = st.smoothDragVy * 0.55 + instVy * 0.45;
    st.smoothDragVx = st.smoothDragVx * 0.55 + instVx * 0.45;
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = stateRef.current;
    if (!st.isDragging) return;
    st.isDragging = false;
    setDragging(false);
    st.velY = st.smoothDragVy;
    st.velX = st.smoothDragVx;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
  };

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Interactive 3D skill sphere — drag to spin"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onPointerEnter={() => {
        stateRef.current.isContainerHovered = true;
      }}
      onPointerLeave={() => {
        stateRef.current.isContainerHovered = false;
        stateRef.current.hoveredIndex = -1;
        onHoverSkill(null);
        if (stateRef.current.isDragging) {
          stateRef.current.isDragging = false;
          stateRef.current.velY = stateRef.current.smoothDragVy;
          stateRef.current.velX = stateRef.current.smoothDragVx;
          setDragging(false);
        }
      }}
      className={`relative mx-auto h-[370px] w-full max-w-[820px] touch-none select-none overflow-hidden sm:h-[460px] lg:h-[540px] ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Clean radial backlight + subtle rotating wireframe orbital rings */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      />

      {skills.map((skill, idx) => {
        const meta = SKILL_DOMAINS[skill.domain];
        const color = isDark ? meta.darkHex : meta.lightHex;
        const sizeClass =
          skill.tier === 'hero'
            ? 'text-lg sm:text-2xl lg:text-[1.75rem] font-semibold'
            : skill.tier === 'secondary'
            ? 'text-sm sm:text-base lg:text-lg font-medium'
            : 'text-[11px] sm:text-xs font-mono font-medium uppercase tracking-wider';

        return (
          <button
            key={skill.uid}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            type="button"
            onPointerEnter={() => {
              stateRef.current.hoveredIndex = idx;
              onHoverSkill(skill.uid);
            }}
            onPointerLeave={() => {
              if (stateRef.current.hoveredIndex === idx) {
                stateRef.current.hoveredIndex = -1;
              }
              onHoverSkill(null);
            }}
            onFocus={() => {
              stateRef.current.hoveredIndex = idx;
              onHoverSkill(skill.uid);
            }}
            onBlur={() => {
              if (stateRef.current.hoveredIndex === idx) {
                stateRef.current.hoveredIndex = -1;
              }
              onHoverSkill(null);
            }}
            onClick={(e) => {
              if (stateRef.current.moved) {
                e.preventDefault();
                return;
              }
              onSelectSkill(skill.uid);
            }}
            style={{ color }}
            className={`absolute top-1/2 left-1/2 rounded-full border border-transparent px-2.5 py-1 whitespace-nowrap font-sans tracking-[-0.015em] will-change-transform transition-[background-color,border-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] ${
              dragging ? 'cursor-grabbing' : 'cursor-pointer'
            } ${sizeClass}`}
          >
            {skill.sphereLabel}
          </button>
        );
      })}
    </div>
  );
};

export default SkillsWordSphere;
