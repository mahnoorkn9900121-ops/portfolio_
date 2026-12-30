import { useEffect, useState, type RefObject } from 'react';

/**
 * Tracks whether a WebGL canvas container is currently in the viewport,
 * the browser tab is visible, and the page is not suspended for bfcache.
 * Used to switch R3F <Canvas frameloop> between 'always' and 'demand'.
 */
export function useCanvasActive(containerRef: RefObject<HTMLElement | null>): boolean {
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : document.visibilityState !== 'hidden'
  );
  const [pageSuspended, setPageSuspended] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
        }
      },
      { rootMargin: '120px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);

  useEffect(() => {
    const onVisibility = () => {
      setTabVisible(document.visibilityState !== 'hidden');
    };
    const onPageHide = () => setPageSuspended(true);
    const onPageShow = () => setPageSuspended(false);

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  return inView && tabVisible && !pageSuspended;
}
