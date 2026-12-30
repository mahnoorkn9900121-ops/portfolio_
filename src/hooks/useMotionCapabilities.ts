import { useEffect, useState } from 'react';

export interface MotionCapabilities {
  reducedMotion: boolean;
  isFinePointer: boolean;
  isMobile: boolean;
  isSoftwareGl: boolean;
}

let cachedSoftwareGl: boolean | null = null;

function detectSoftwareWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
      rendererStr
    );
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export function useMotionCapabilities(): MotionCapabilities {
  const [caps, setCaps] = useState<MotionCapabilities>(() => ({
    reducedMotion:
      typeof window !== 'undefined'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false,
    isFinePointer:
      typeof window !== 'undefined'
        ? window.matchMedia('(pointer: fine)').matches
        : true,
    isMobile:
      typeof window !== 'undefined' ? window.innerWidth < 768 : false,
    isSoftwareGl: cachedSoftwareGl ?? false,
  }));

  useEffect(() => {
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerMq = window.matchMedia('(pointer: fine)');
    let cancelled = false;

    const update = (softwareGlValue = cachedSoftwareGl ?? false) => {
      if (cancelled) return;
      setCaps({
        reducedMotion: motionMq.matches,
        isFinePointer: pointerMq.matches,
        isMobile: window.innerWidth < 768,
        isSoftwareGl: softwareGlValue,
      });
    };

    update();

    let idleHandle: number | null = null;
    let timerHandle: number | null = null;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (cachedSoftwareGl === null) {
      const probe = () => {
        if (cancelled) return;
        const detected = detectSoftwareWebGL();
        update(detected);
      };
      if (typeof win.requestIdleCallback === 'function') {
        idleHandle = win.requestIdleCallback(probe, { timeout: 2000 });
      } else {
        timerHandle = window.setTimeout(probe, 1200);
      }
    }

    const onChange = () => update();
    motionMq.addEventListener('change', onChange);
    pointerMq.addEventListener('change', onChange);
    window.addEventListener('resize', onChange, { passive: true });

    return () => {
      cancelled = true;
      if (idleHandle !== null) win.cancelIdleCallback?.(idleHandle);
      if (timerHandle !== null) window.clearTimeout(timerHandle);
      motionMq.removeEventListener('change', onChange);
      pointerMq.removeEventListener('change', onChange);
      window.removeEventListener('resize', onChange);
    };
  }, []);

  return caps;
}
