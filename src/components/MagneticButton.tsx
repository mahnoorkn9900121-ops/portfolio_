import React, { useRef } from 'react';
import { useMotionCapabilities } from '../hooks/useMotionCapabilities';

interface MagneticButtonProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

export const MagneticWrapper: React.FC<MagneticButtonProps> = ({
  children,
  className = '',
  strength = 0.25,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const { isFinePointer, reducedMotion, isMobile } = useMotionCapabilities();

  const active = isFinePointer && !reducedMotion && !isMobile;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!active || !wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    wrapperRef.current.style.transform = `translate3d(${dx * strength}px, ${dy * strength}px, 0)`;
  };

  const handleMouseLeave = () => {
    if (!wrapperRef.current) return;
    wrapperRef.current.style.transform = 'translate3d(0px, 0px, 0)';
  };

  return (
    <div
      ref={wrapperRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`inline-block transition-transform duration-200 ease-out ${className}`}
    >
      {children}
    </div>
  );
};
