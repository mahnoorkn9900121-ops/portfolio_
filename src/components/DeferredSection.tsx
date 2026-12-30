import React, { useEffect, useRef, useState } from 'react';

interface DeferredSectionProps {
  id: string;
  minHeightClass?: string;
  rootMargin?: string;
  children: React.ReactNode;
}

export const DeferredSection: React.FC<DeferredSectionProps> = ({
  id,
  minHeightClass = 'min-h-[420px]',
  rootMargin = '550px 0px',
  children,
}) => {
  const [mounted, setMounted] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const hash = window.location.hash.replace(/^#/, '');
    return hash === id;
  });
  const placeholderRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (mounted) return;

    const mountNow = () => setMounted(true);

    const onHashChange = () => {
      if (window.location.hash.replace(/^#/, '') === id) {
        mountNow();
      }
    };

    const onAnchorClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;
      const targetId = anchor.getAttribute('href')?.slice(1);
      if (targetId === id) {
        mountNow();
      }
    };

    const onMountSignal = (event: Event) => {
      const customEvent = event as CustomEvent<string>;
      if (customEvent.detail === id) {
        mountNow();
      }
    };

    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('portfolio-mount-section', onMountSignal);
    document.addEventListener('click', onAnchorClick, true);

    const el = placeholderRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      mountNow();
      return () => {
        window.removeEventListener('hashchange', onHashChange);
        window.removeEventListener('portfolio-mount-section', onMountSignal);
        document.removeEventListener('click', onAnchorClick, true);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          mountNow();
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('portfolio-mount-section', onMountSignal);
      document.removeEventListener('click', onAnchorClick, true);
    };
  }, [id, mounted, rootMargin]);

  useEffect(() => {
    if (!mounted) return;
    window.dispatchEvent(new CustomEvent('portfolio-section-mounted', { detail: id }));
  }, [id, mounted]);

  if (!mounted) {
    return (
      <section
        id={id}
        ref={placeholderRef}
        className={minHeightClass}
        aria-hidden="true"
      />
    );
  }

  return <>{children}</>;
};
