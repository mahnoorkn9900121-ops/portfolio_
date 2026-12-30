import React, { useEffect, useRef } from 'react';
import type { ThemeMode } from '../hooks/useLocalStorage';
import { useCanvasActive } from '../hooks/useCanvasActive';
import { useMotionCapabilities } from '../hooks/useMotionCapabilities';

interface NeuralNetworkCanvasProps {
  theme: ThemeMode;
  className?: string;
}

interface Neuron {
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number; // Depth layer: 0.25 (far) -> 1.0 (near)
  radius: number;
  baseAlpha: number;
  phase: number;
  phaseSpeed: number;
  isHub: boolean;
  isTeal: boolean;
  highlight: number; // Smoothly interpolated pointer/pulse glow (0..1)
}

interface SynapticPulse {
  from: number;
  to: number;
  progress: number; // 0..1
  speed: number;
  teal: boolean;
}

interface SpriteSet {
  sky: HTMLCanvasElement;
  teal: HTMLCanvasElement;
  core: HTMLCanvasElement;
}

function createGlowSprite(
  size: number,
  innerColor: string,
  midColor: string,
  outerColor: string
): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return off;
  const half = size / 2;
  const grad = octx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.28, midColor);
  grad.addColorStop(0.62, outerColor);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  octx.fillStyle = grad;
  octx.fillRect(0, 0, size, size);
  return off;
}

function buildSprites(isDark: boolean): SpriteSet {
  if (isDark) {
    return {
      sky: createGlowSprite(
        64,
        'rgba(224, 242, 254, 0.95)',
        'rgba(56, 189, 248, 0.52)',
        'rgba(14, 165, 233, 0.12)'
      ),
      teal: createGlowSprite(
        64,
        'rgba(204, 251, 241, 0.95)',
        'rgba(45, 212, 191, 0.48)',
        'rgba(20, 184, 166, 0.10)'
      ),
      core: createGlowSprite(
        48,
        'rgba(255, 255, 255, 1)',
        'rgba(125, 211, 252, 0.72)',
        'rgba(56, 189, 248, 0.18)'
      ),
    };
  }
  return {
    sky: createGlowSprite(
      64,
      'rgba(3, 105, 161, 0.72)',
      'rgba(14, 165, 233, 0.28)',
      'rgba(14, 165, 233, 0.05)'
    ),
    teal: createGlowSprite(
      64,
      'rgba(15, 118, 110, 0.66)',
      'rgba(20, 184, 166, 0.24)',
      'rgba(20, 184, 166, 0.05)'
    ),
    core: createGlowSprite(
      48,
      'rgba(2, 132, 199, 0.9)',
      'rgba(56, 189, 248, 0.36)',
      'rgba(56, 189, 248, 0.06)'
    ),
  };
}

function getNetworkConfig(width: number) {
  if (width < 640) {
    return { count: 58, linkDist: 108, maxPulses: 7, speedScale: 0.72, pointerDist: 0 };
  }
  if (width < 1024) {
    return { count: 108, linkDist: 128, maxPulses: 12, speedScale: 0.85, pointerDist: 135 };
  }
  return { count: 168, linkDist: 142, maxPulses: 20, speedScale: 1.0, pointerDist: 165 };
}

function seedNeurons(width: number, height: number, count: number, speedScale: number): Neuron[] {
  const neurons: Neuron[] = [];
  for (let i = 0; i < count; i++) {
    // Weighted toward mid/background so hero feels deep and refined
    const zRaw = Math.random();
    const z = 0.26 + zRaw * zRaw * 0.74;
    const isHub = z > 0.62 && Math.random() < 0.28;
    const isTeal = Math.random() < 0.32;
    const angle = Math.random() * Math.PI * 2;
    const speed = (6 + z * 16) * speedScale * (0.7 + Math.random() * 0.6);

    neurons.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      z,
      radius: isHub ? 2.1 + z * 1.45 : 0.75 + z * 1.35,
      baseAlpha: isHub ? 0.56 + z * 0.36 : 0.22 + z * 0.48,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.55 + Math.random() * 0.9,
      isHub,
      isTeal,
      highlight: 0,
    });
  }
  return neurons;
}

export const NeuralNetworkCanvas: React.FC<NeuralNetworkCanvasProps> = ({
  theme,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const themeRef = useRef<ThemeMode>(theme);
  const spritesRef = useRef<SpriteSet | null>(null);
  const pointerRef = useRef({ x: -9999, y: -9999, active: false });
  const redrawStaticRef = useRef<(() => void) | null>(null);

  const isActive = useCanvasActive(containerRef);
  const { reducedMotion, isFinePointer } = useMotionCapabilities();

  useEffect(() => {
    themeRef.current = theme;
    spritesRef.current = buildSprites(theme === 'dark');
    redrawStaticRef.current?.();
  }, [theme]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    if (!spritesRef.current) {
      spritesRef.current = buildSprites(themeRef.current === 'dark');
    }

    let width = Math.max(1, container.clientWidth);
    let height = Math.max(1, container.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let config = getNetworkConfig(width);
    let neurons = seedNeurons(width, height, config.count, config.speedScale);
    let pulses: SynapticPulse[] = [];
    let rafId = 0;
    let lastTime = performance.now();
    let pulseSpawnTimer = 0.25;
    let disposed = false;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const nextW = Math.max(1, Math.round(rect.width));
      const nextH = Math.max(1, Math.round(rect.height));
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextConfig = getNetworkConfig(nextW);

      const sizeChanged = nextW !== width || nextH !== height || nextDpr !== dpr;
      if (!sizeChanged) return;

      const scaleX = nextW / width;
      const scaleY = nextH / height;
      width = nextW;
      height = nextH;
      dpr = nextDpr;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (Math.abs(nextConfig.count - config.count) > 16) {
        config = nextConfig;
        neurons = seedNeurons(width, height, config.count, config.speedScale);
        pulses = [];
      } else {
        config = nextConfig;
        for (let i = 0; i < neurons.length; i++) {
          neurons[i].x *= scaleX;
          neurons[i].y *= scaleY;
        }
      }
      if (reducedMotion) {
        renderFrame(0, true);
      }
    };

    // Initial backing-store sizing
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Spatial hash bucket reusable maps for O(N) neighbor discovery
    const buckets = new Map<number, number[]>();
    const activeEdges: Array<[number, number]> = [];

    const renderFrame = (dt: number, staticOnly = false) => {
      const isDark = themeRef.current === 'dark';
      const sprites = spritesRef.current ?? buildSprites(isDark);
      const linkDist = config.linkDist;
      const linkDistSq = linkDist * linkDist;
      const invCell = 1 / linkDist;
      const ptr = pointerRef.current;
      const usePointer = !staticOnly && isFinePointer && ptr.active && config.pointerDist > 0;
      const ptrDistSq = config.pointerDist * config.pointerDist;
      const margin = 48;

      ctx.clearRect(0, 0, width, height);
      buckets.clear();
      activeEdges.length = 0;

      // 1. Update neuron positions and build spatial hash grid
      for (let i = 0; i < neurons.length; i++) {
        const n = neurons[i];
        if (!staticOnly) {
          n.phase += n.phaseSpeed * dt;
          // Gentle organic wave drift superimposed on velocity
          const driftX = Math.sin(n.phase * 0.45 + n.z * 4.2) * 3.8 * n.z;
          const driftY = Math.cos(n.phase * 0.38 + n.z * 3.1) * 3.2 * n.z;
          n.x += (n.vx + driftX) * dt;
          n.y += (n.vy + driftY) * dt;

          // Seamless edge wrap with margin so connections fade naturally
          if (n.x < -margin) n.x = width + margin;
          else if (n.x > width + margin) n.x = -margin;
          if (n.y < -margin) n.y = height + margin;
          else if (n.y > height + margin) n.y = -margin;
        }

        // Smooth pointer proximity highlight
        let targetHighlight = 0;
        if (usePointer) {
          const dx = ptr.x - n.x;
          const dy = ptr.y - n.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < ptrDistSq) {
            targetHighlight = (1 - Math.sqrt(dSq) / config.pointerDist) * 0.9;
          }
        }
        n.highlight += (targetHighlight - n.highlight) * Math.min(1, dt * 6);

        const cx = Math.floor(n.x * invCell);
        const cy = Math.floor(n.y * invCell);
        const key = (cx + 512) * 4096 + (cy + 512);
        let bucket = buckets.get(key);
        if (!bucket) {
          bucket = [];
          buckets.set(key, bucket);
        }
        bucket.push(i);
      }

      // 2. Draw delicate synaptic connections between neighboring neurons
      const lineBaseAlpha = isDark ? 0.28 : 0.19;
      ctx.lineCap = 'round';

      for (let i = 0; i < neurons.length; i++) {
        const a = neurons[i];
        const cx = Math.floor(a.x * invCell);
        const cy = Math.floor(a.y * invCell);

        for (let ox = -1; ox <= 1; ox++) {
          for (let oy = -1; oy <= 1; oy++) {
            const bucket = buckets.get((cx + ox + 512) * 4096 + (cy + oy + 512));
            if (!bucket) continue;
            for (let bIdx = 0; bIdx < bucket.length; bIdx++) {
              const j = bucket[bIdx];
              if (j <= i) continue;
              const b = neurons[j];

              // Keep depth separation subtle so far nodes don't harshly link to foreground
              const depthDiff = Math.abs(a.z - b.z);
              if (depthDiff > 0.56) continue;

              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const dSq = dx * dx + dy * dy;
              if (dSq >= linkDistSq) continue;

              const distRatio = 1 - Math.sqrt(dSq) / linkDist;
              const depthFactor = 0.35 + ((a.z + b.z) * 0.5) * 0.65;
              const boost = Math.max(a.highlight, b.highlight) * 0.55;
              const alpha = Math.min(
                isDark ? 0.62 : 0.38,
                distRatio * distRatio * lineBaseAlpha * depthFactor + boost * distRatio * 0.35
              );
              if (alpha < 0.015) continue;

              const tealLine = a.isTeal && b.isTeal;
              ctx.strokeStyle = isDark
                ? tealLine
                  ? `rgba(45, 212, 191, ${alpha.toFixed(3)})`
                  : `rgba(56, 189, 248, ${alpha.toFixed(3)})`
                : tealLine
                ? `rgba(13, 148, 136, ${alpha.toFixed(3)})`
                : `rgba(2, 132, 199, ${alpha.toFixed(3)})`;
              ctx.lineWidth = 0.5 + depthFactor * 0.45 + boost * 0.35;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();

              // Collect eligible mid/foreground links for synaptic signal pulses
              if (!staticOnly && distRatio > 0.24 && activeEdges.length < 220) {
                activeEdges.push([i, j]);
              }
            }
          }
        }
      }

      // 3. Soft dendritic pointer links (whisper-thin on desktop hover)
      if (usePointer) {
        const pLineAlpha = isDark ? 0.3 : 0.18;
        for (let i = 0; i < neurons.length; i++) {
          const n = neurons[i];
          if (n.highlight < 0.08) continue;
          ctx.strokeStyle = isDark
            ? `rgba(125, 211, 252, ${(n.highlight * pLineAlpha).toFixed(3)})`
            : `rgba(2, 132, 199, ${(n.highlight * pLineAlpha).toFixed(3)})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(ptr.x, ptr.y);
          ctx.stroke();
        }
      }

      // 4. Spawn & render soft traveling synaptic pulses along active connections
      if (!staticOnly) {
        pulseSpawnTimer -= dt;
        if (
          pulseSpawnTimer <= 0 &&
          pulses.length < config.maxPulses &&
          activeEdges.length > 0
        ) {
          const [from, to] = activeEdges[Math.floor(Math.random() * activeEdges.length)];
          const reverse = Math.random() < 0.5;
          pulses.push({
            from: reverse ? to : from,
            to: reverse ? from : to,
            progress: 0,
            speed: 0.42 + Math.random() * 0.48,
            teal: Math.random() < 0.38,
          });
          pulseSpawnTimer = 0.14 + Math.random() * 0.26;
        }

        for (let p = pulses.length - 1; p >= 0; p--) {
          const pulse = pulses[p];
          pulse.progress += pulse.speed * dt;
          if (pulse.progress >= 1) {
            // Subtle flash transfer on destination neuron
            const dest = neurons[pulse.to];
            if (dest) dest.highlight = Math.min(1, dest.highlight + 0.32);
            pulses.splice(p, 1);
            continue;
          }

          const a = neurons[pulse.from];
          const b = neurons[pulse.to];
          if (!a || !b) {
            pulses.splice(p, 1);
            continue;
          }

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          if (dx * dx + dy * dy > linkDistSq * 1.25) {
            pulses.splice(p, 1);
            continue;
          }

          // Smooth cosine fade at start and end of travel
          const envelope = Math.sin(pulse.progress * Math.PI);
          const headX = a.x + dx * pulse.progress;
          const headY = a.y + dy * pulse.progress;
          const tailT = Math.max(0, pulse.progress - 0.18);
          const tailX = a.x + dx * tailT;
          const tailY = a.y + dy * tailT;

          // Delicate glowing trail along the axon
          ctx.strokeStyle = isDark
            ? pulse.teal
              ? `rgba(153, 246, 228, ${(envelope * 0.68).toFixed(3)})`
              : `rgba(186, 230, 253, ${(envelope * 0.72).toFixed(3)})`
            : pulse.teal
            ? `rgba(13, 148, 136, ${(envelope * 0.48).toFixed(3)})`
            : `rgba(2, 132, 199, ${(envelope * 0.52).toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(headX, headY);
          ctx.stroke();

          // Soft glowing pulse head using pre-rendered sprite
          const spriteSize = 11 + envelope * 11;
          ctx.globalAlpha = isDark ? envelope * 0.92 : envelope * 0.62;
          ctx.drawImage(
            pulse.teal ? sprites.teal : sprites.core,
            headX - spriteSize / 2,
            headY - spriteSize / 2,
            spriteSize,
            spriteSize
          );
        }
        ctx.globalAlpha = 1;
      }

      // 5. Render glowing neuron nodes (depth-sorted naturally by z alpha & halo size)
      for (let i = 0; i < neurons.length; i++) {
        const n = neurons[i];
        const breathe = staticOnly ? 0 : Math.sin(n.phase) * 0.14;
        const alpha = Math.max(
          0.12,
          Math.min(1, n.baseAlpha + breathe + n.highlight * 0.45)
        );
        const haloMult = n.isHub ? 6.8 : 4.2;
        const spriteSize = (n.radius * haloMult) * (1 + n.highlight * 0.35);

        // Soft radial bloom halo
        ctx.globalAlpha = isDark
          ? alpha * (n.isHub ? 0.82 : 0.58)
          : alpha * (n.isHub ? 0.58 : 0.38);
        ctx.drawImage(
          n.isTeal ? sprites.teal : sprites.sky,
          n.x - spriteSize / 2,
          n.y - spriteSize / 2,
          spriteSize,
          spriteSize
        );

        // Crisp luminous neuron nucleus
        ctx.globalAlpha = Math.min(1, alpha * (isDark ? 0.95 : 0.78));
        ctx.fillStyle = isDark
          ? n.isTeal
            ? '#99F6E4'
            : n.isHub
            ? '#F0F9FF'
            : '#7DD3FC'
          : n.isTeal
          ? '#0F766E'
          : '#0369A1';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius * (0.72 + n.highlight * 0.22), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerRef.current.x = e.clientX - rect.left;
      pointerRef.current.y = e.clientY - rect.top;
      pointerRef.current.active = true;
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', resize, { passive: true });

    if (isFinePointer && !reducedMotion) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      document.addEventListener('pointerleave', handlePointerLeave);
    }

    if (reducedMotion) {
      redrawStaticRef.current = () => renderFrame(0, true);
      renderFrame(0, true);
    } else if (isActive) {
      redrawStaticRef.current = null;
      lastTime = performance.now();
      const loop = (now: number) => {
        if (disposed) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        renderFrame(dt, false);
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    } else {
      redrawStaticRef.current = () => renderFrame(0, true);
      // Draw a single clean frame so canvas isn't blank before scrolling back in
      renderFrame(0, true);
    }

    return () => {
      disposed = true;
      redrawStaticRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [isActive, reducedMotion, isFinePointer]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 overflow-hidden select-none ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
      />
      {/* Gentle radial scrim keeps hero typography effortlessly legible */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_58%_at_26%_48%,rgba(248,250,252,0.52)_0%,transparent_72%)] dark:bg-[radial-gradient(ellipse_62%_58%_at_26%_48%,rgba(6,9,15,0.56)_0%,transparent_72%)]" />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#F8FAFC] to-transparent dark:from-[#06090F] dark:to-transparent" />
    </div>
  );
};

export default NeuralNetworkCanvas;
