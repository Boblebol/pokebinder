import { useState, useEffect, useRef } from 'react';

/**
 * Interruptible mount/unmount presence hook so overlays, drawers, and toasts
 * play their enter & exit transitions cleanly without frame-cancellation jank.
 *
 * @param {boolean} isOpen
 * @param {number} exitMs - Exit transition duration in ms (defaults to 210ms)
 * @returns {{ mounted: boolean, phase: 'entering' | 'entered' | 'exiting' }}
 */
export function usePresence(isOpen, exitMs = 210) {
  const [mounted, setMounted] = useState(isOpen);
  const [phase, setPhase] = useState(isOpen ? 'entered' : 'entering');
  const mountedRef = useRef(mounted);

  // Mount synchronously on the opening render in 'entering' phase so the initial
  // off-screen transform is committed on Frame 0 before transitioning to 'entered'.
  if (isOpen && !mounted) {
    setMounted(true);
    setPhase('entering');
  }

  useEffect(() => {
    mountedRef.current = mounted;
  });

  useEffect(() => {
    if (isOpen) {
      let raf1 = 0;
      let raf2 = 0;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setPhase('entered');
        });
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }

    if (!mountedRef.current) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const delay = prefersReduced ? 140 : exitMs;

    const raf = requestAnimationFrame(() => setPhase('exiting'));
    const timer = setTimeout(() => {
      setMounted(false);
      setPhase('entering');
    }, delay);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [isOpen, exitMs]);

  return { mounted, phase };
}
