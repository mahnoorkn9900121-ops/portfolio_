import React, { useEffect, useState } from 'react';
import { useMotionCapabilities } from '../hooks/useMotionCapabilities';

interface TypewriterRolesProps {
  roles: string[];
  className?: string;
}

export const TypewriterRoles: React.FC<TypewriterRolesProps> = ({
  roles,
  className = '',
}) => {
  const { reducedMotion } = useMotionCapabilities();
  const [roleIndex, setRoleIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState(roles[0] ?? '');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (reducedMotion || roles.length === 0) {
      setDisplayedText(roles[0] ?? '');
      return;
    }

    const currentRole = roles[roleIndex % roles.length];
    let timeoutId: number;

    if (!isDeleting && displayedText === currentRole) {
      timeoutId = window.setTimeout(() => setIsDeleting(true), 2100);
    } else if (isDeleting && displayedText === '') {
      setIsDeleting(false);
      setRoleIndex((prev) => (prev + 1) % roles.length);
    } else {
      const stepMs = isDeleting ? 34 : 62;
      timeoutId = window.setTimeout(() => {
        const nextLen = displayedText.length + (isDeleting ? -1 : 1);
        setDisplayedText(currentRole.slice(0, nextLen));
      }, stepMs);
    }

    return () => window.clearTimeout(timeoutId);
  }, [displayedText, isDeleting, reducedMotion, roleIndex, roles]);

  return (
    <span className={`inline-flex items-center ${className}`}>
      <span>{displayedText}</span>
      {!reducedMotion && (
        <span
          aria-hidden="true"
          className="ml-1 inline-block h-[1.1em] w-[2px] bg-[#0284C7] dark:bg-[#38BDF8] animate-[blink_1s_step-end_infinite]"
        />
      )}
    </span>
  );
};
