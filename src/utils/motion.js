/**
 * Pure physics & gesture math helpers inspired by Apple WWDC "Designing Fluid Interfaces"
 * and Emil Kowalski's gesture engineering principles.
 */

/**
 * Progressive resistance past a gesture boundary (Apple rubber-banding curve).
 * @param {number} overshoot - Distance past boundary in px (signed)
 * @param {number} dimension - Reference dimension in px (e.g. viewport width/height)
 * @param {number} constant - Resistance factor (Apple default: 0.55)
 * @returns {number}
 */
export function rubberband(overshoot, dimension, constant = 0.55) {
  if (!Number.isFinite(overshoot) || !Number.isFinite(dimension) || dimension <= 0) {
    return 0;
  }
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

/**
 * Projects resting offset from release velocity using Apple's exponential-decay formula.
 * @param {number} velocityPxPerSec - Release velocity in px/s
 * @param {number} decelerationRate - 0.998 for scroll, 0.99 for snappy sheets
 * @returns {number} Projected additional travel in px
 */
export function project(velocityPxPerSec, decelerationRate = 0.99) {
  if (!Number.isFinite(velocityPxPerSec) || decelerationRate <= 0 || decelerationRate >= 1) {
    return 0;
  }
  return (velocityPxPerSec / 1000) * decelerationRate / (1 - decelerationRate);
}

/**
 * Determines whether a released swipe gesture should dismiss or snap back.
 * Dismisses on distance threshold OR fast flick velocity OR projected resting point.
 */
export function shouldDismissGesture({
  offset,
  velocity,
  dimension,
  distanceRatio = 0.35,
  velocityThreshold = 520
}) {
  if (!Number.isFinite(offset) || !Number.isFinite(velocity) || !Number.isFinite(dimension) || dimension <= 0) {
    return false;
  }
  if (offset <= 0) return false;
  if (velocity >= velocityThreshold && offset > 18) return true;
  if (offset >= dimension * distanceRatio) return true;
  const projected = offset + project(Math.max(0, velocity), 0.985);
  return projected >= dimension * 0.55 && offset > 24;
}
