import React, { useEffect, useRef, useState } from 'react';
import { useMotionCapabilities } from '../hooks/useMotionCapabilities';

interface AnimatedCounterProps {
  value: number;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  suffix = '',
  durationMs = 950,
  className = '',
}) => {
  const { reducedMotion } = useMotionCapabilities();
  const [displayValue, setDisplayValue] = useState(reducedMotion ? value : 0);
  const elRef = useRef<HTMLSpanElement>(null);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (reducedMotion) {
      setDisplayValue(value);
      return;
    }

    const node = elRef.current;
    if (!node) return;

    const runAnimation = () => {
      const startVal = 0;
      const startTime = performance.now();
      let rafId = 0;

      const step = (now: number) => {
        const progress = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayValue(Math.round(startVal + (value - startVal) * eased));
        if (progress < 1) {
          rafId = requestAnimationFrame(step);
        }
      };

      rafId = requestAnimationFrame(step);
      return () => cancelAnimationFrame(rafId);
    };

    let cleanupAnim: (() => void) | undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasAnimatedRef.current) {
          hasAnimatedRef.current = true;
          cleanupAnim = runAnimation();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(node);

    // If value updates after initial animation, snap/animate smoothly
    if (hasAnimatedRef.current) {
      cleanupAnim = runAnimation();
    }

    return () => {
      observer.disconnect();
      cleanupAnim?.();
    };
  }, [value, durationMs, reducedMotion]);

  return (
    <span ref={elRef} className={`tabular-nums ${className}`}>
      {displayValue.toLocaleString()}
      {suffix}
    </span>
  );
};
