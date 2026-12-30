import React, { useEffect, useRef, useState } from 'react';
import { useMotionCapabilities } from '../hooks/useMotionCapabilities';

export const CustomCursor: React.FC = () => {
  const { isFinePointer, reducedMotion, isMobile } = useMotionCapabilities();
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [hoveringInteractive, setHoveringInteractive] = useState(false);
  const hoveringRef = useRef(false);

  const enabled = isFinePointer && !reducedMotion && !isMobile;

  useEffect(() => {
    if (!enabled) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let rafId = 0;

    const tick = () => {
      const dx = mouseX - ringX;
      const dy = mouseY - ringY;
      ringX += dx * 0.18;
      ringY += dy * 0.18;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${
          hoveringRef.current ? 1.55 : 1
        })`;
      }

      if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const handleMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (ringX < -50) {
        ringX = mouseX;
        ringY = mouseY;
      }
      setVisible(true);

      const target = e.target as HTMLElement | null;
      const isInteractive = Boolean(
        target?.closest('a, button, input, textarea, select, [role="button"], [role="tab"]')
      );
      if (isInteractive !== hoveringRef.current) {
        hoveringRef.current = isInteractive;
        setHoveringInteractive(isInteractive);
      }

      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handleLeave = () => {
      setVisible(false);
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        className={`pointer-events-none fixed top-0 left-0 z-[70] h-8 w-8 rounded-full border transition-opacity duration-150 ${
          hoveringInteractive
            ? 'border-[#0284C7]/85 bg-[#0284C7]/12 dark:border-[#38BDF8]/85 dark:bg-[#38BDF8]/15'
            : 'border-slate-500/45 dark:border-sky-300/35'
        } ${visible ? 'opacity-100' : 'opacity-0'}`}
      />
      <div
        ref={dotRef}
        aria-hidden="true"
        className={`pointer-events-none fixed top-0 left-0 z-[70] h-1.5 w-1.5 rounded-full bg-[#0284C7] transition-opacity duration-150 dark:bg-[#38BDF8] ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </>
  );
};
