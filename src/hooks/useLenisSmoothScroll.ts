import { useEffect } from 'react';

export function useLenisSmoothScroll(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let cancelled = false;
    let cleanupFn: (() => void) | null = null;
    let initialized = false;

    const initLenis = async () => {
      if (cancelled || initialized) return;
      initialized = true;

      try {
        const [{ default: Lenis }, { gsap }, { ScrollTrigger }] = await Promise.all([
          import('lenis'),
          import('gsap'),
          import('gsap/ScrollTrigger'),
        ]);
        if (cancelled) return;

        gsap.registerPlugin(ScrollTrigger);
        document.documentElement.classList.add('lenis');
        const lenis = new Lenis({
          duration: 1.05,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
        });

        lenis.on('scroll', ScrollTrigger.update);

        const onTick = (time: number) => {
          lenis.raf(time * 1000);
        };
        gsap.ticker.add(onTick);
        gsap.ticker.lagSmoothing(0);

        const onPageHide = () => lenis.stop();
        const onPageShow = () => lenis.start();
        window.addEventListener('pagehide', onPageHide);
        window.addEventListener('pageshow', onPageShow);

        cleanupFn = () => {
          document.documentElement.classList.remove('lenis');
          window.removeEventListener('pagehide', onPageHide);
          window.removeEventListener('pageshow', onPageShow);
          gsap.ticker.remove(onTick);
          lenis.destroy();
        };
      } catch {
        // Ignore dynamic smooth-scroll init failure gracefully
      }
    };

    const onIntent = () => {
      void initLenis();
    };

    window.addEventListener('wheel', onIntent, { passive: true, once: true });
    window.addEventListener('touchmove', onIntent, { passive: true, once: true });

    const timerId = window.setTimeout(() => {
      void initLenis();
    }, 2400);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      window.removeEventListener('wheel', onIntent);
      window.removeEventListener('touchmove', onIntent);
      cleanupFn?.();
    };
  }, [enabled]);
}
