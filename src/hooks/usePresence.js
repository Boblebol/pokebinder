import { useState, useEffect } from 'react';

/**
 * Interruptible mount/unmount presence hook so overlays, drawers, and toasts
 * play their exit transition before unmounting.
 *
 * @param {boolean} isOpen
 * @param {number} exitMs - Exit transition duration in ms (defaults to 210ms)
 * @returns {{ mounted: boolean, phase: 'entering' | 'entered' | 'exiting' }}
 */
export function usePresence(isOpen, exitMs = 210) {
  const [mounted, setMounted] = useState(isOpen);
  const [phase, setPhase] = useState(isOpen ? 'entered' : 'exiting');

  useEffect(() => {
    if (isOpen) {
      let raf1 = 0;
      let raf2 = 0;
      raf1 = requestAnimationFrame(() => {
        setMounted(true);
        setPhase('entering');
        raf2 = requestAnimationFrame(() => {
          setPhase('entered');
        });
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }

    if (!mounted) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const delay = prefersReduced ? 140 : exitMs;

    const raf = requestAnimationFrame(() => setPhase('exiting'));
    const timer = setTimeout(() => {
      setMounted(false);
    }, delay);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [isOpen, exitMs, mounted]);

  return { mounted, phase };
}
