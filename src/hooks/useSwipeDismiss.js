import { useRef, useCallback } from 'react';
import { rubberband, shouldDismissGesture } from '../utils/motion.js';

/**
 * Direct-manipulation 1:1 pointer swipe-to-dismiss hook.
 * Writes directly to DOM `style.transform` (and optional backdrop `style.opacity`)
 * during the track phase — zero React re-renders per pointermove.
 *
 * @param {Object} options
 * @param {'right' | 'down' | 'up'} options.direction
 * @param {() => void} options.onDismiss
 * @param {number} [options.edgeZone] - Optional left-edge activation zone in px (for iOS edge-swipe back)
 * @param {React.RefObject<HTMLElement>} [options.backdropRef] - Optional linked backdrop to fade 1:1
 * @param {React.RefObject<HTMLElement>} [options.scrollRef] - Optional inner scroll container (blocks 'down' swipe if scrollTop > 0)
 * @param {boolean} [options.enabled=true]
 */
export function useSwipeDismiss({
  direction,
  onDismiss,
  edgeZone = 0,
  backdropRef = null,
  scrollRef = null,
  enabled = true
}) {
  const targetRef = useRef(null);
  const dragRef = useRef(null);

  const isHorizontal = direction === 'right';
  const sign = direction === 'up' ? -1 : 1;

  const setTransform = useCallback((el, px, withTransition, durationMs = 240) => {
    if (!el) return;
    el.style.transition = withTransition
      ? `transform ${durationMs}ms var(--ease-ios, cubic-bezier(0.32, 0.72, 0, 1))`
      : 'none';
    el.style.transform = isHorizontal
      ? `translate3d(${px}px, 0, 0)`
      : `translate3d(0, ${px}px, 0)`;
  }, [isHorizontal]);

  const setBackdrop = useCallback((progress, withTransition, durationMs = 240) => {
    const bd = backdropRef?.current;
    if (!bd) return;
    bd.style.transition = withTransition
      ? `opacity ${durationMs}ms var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1))`
      : 'none';
    bd.style.opacity = String(Math.max(0, Math.min(1, 1 - progress)));
  }, [backdropRef]);

  const onPointerDown = useCallback((e) => {
    if (!enabled || (e.button !== undefined && e.button !== 0)) return;
    if (e.target?.closest?.('[data-no-swipe]')) return;

    const el = targetRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (edgeZone > 0 && direction === 'right') {
      const localX = e.clientX - rect.left;
      if (localX > edgeZone) return;
    }

    if (direction === 'down' && scrollRef?.current && scrollRef.current.scrollTop > 2) {
      return;
    }

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastPos: isHorizontal ? e.clientX : e.clientY,
      lastTime: performance.now(),
      velocity: 0,
      locked: false,
      cancelled: false,
      dimension: isHorizontal ? rect.width || window.innerWidth : rect.height || window.innerHeight
    };
  }, [enabled, edgeZone, direction, scrollRef, isHorizontal]);

  const onPointerMove = useCallback((e) => {
    const st = dragRef.current;
    if (!st || st.cancelled || e.pointerId !== st.pointerId) return;

    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    const primary = isHorizontal ? dx : dy;
    const cross = isHorizontal ? dy : dx;

    // 10px hysteresis before committing to swipe axis
    if (!st.locked) {
      if (Math.abs(primary) < 10 && Math.abs(cross) < 10) return;
      if (Math.abs(cross) > Math.abs(primary) * 1.15) {
        st.cancelled = true;
        return;
      }
      // Require initial movement along dismiss direction (allow tiny opposite rubber-band once locked)
      if (primary * sign < 0 && edgeZone > 0) {
        st.cancelled = true;
        return;
      }
      st.locked = true;
      try {
        targetRef.current?.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore if pointer capture unavailable
      }
    }

    const now = performance.now();
    const pos = isHorizontal ? e.clientX : e.clientY;
    const dt = Math.max(1, now - st.lastTime);
    const instantVel = ((pos - st.lastPos) * sign / dt) * 1000;
    st.velocity = st.velocity * 0.4 + instantVel * 0.6;
    st.lastPos = pos;
    st.lastTime = now;

    const directed = primary * sign;
    const visualOffset = directed >= 0
      ? directed * sign
      : rubberband(directed, st.dimension, 0.35) * sign;

    setTransform(targetRef.current, visualOffset, false);
    if (directed > 0) {
      setBackdrop(Math.min(1, directed / st.dimension), false);
    }
  }, [isHorizontal, sign, edgeZone, setTransform, setBackdrop]);

  const finishDrag = useCallback((e) => {
    const st = dragRef.current;
    if (!st || e.pointerId !== st.pointerId) return;
    dragRef.current = null;

    if (!st.locked) return;

    const el = targetRef.current;
    const primary = isHorizontal ? (e.clientX - st.startX) : (e.clientY - st.startY);
    const directed = primary * sign;

    const dismiss = shouldDismissGesture({
      offset: directed,
      velocity: st.velocity,
      dimension: st.dimension,
      distanceRatio: direction === 'up' ? 0.28 : 0.34,
      velocityThreshold: direction === 'up' ? 380 : 500
    });

    if (dismiss) {
      const targetPx = (st.dimension + 32) * sign;
      setTransform(el, targetPx, true, 195);
      setBackdrop(1, true, 195);
      setTimeout(() => {
        if (el) {
          el.style.transition = '';
          el.style.transform = '';
        }
        onDismiss?.();
      }, 195);
    } else {
      setTransform(el, 0, true, 240);
      setBackdrop(0, true, 240);
      setTimeout(() => {
        if (el) {
          el.style.transition = '';
          el.style.transform = '';
        }
      }, 250);
    }
  }, [isHorizontal, sign, direction, setTransform, setBackdrop, onDismiss]);

  return {
    targetRef,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finishDrag,
      onPointerCancel: finishDrag
    }
  };
}
