import test from 'node:test';
import assert from 'node:assert/strict';
import { rubberband, project, shouldDismissGesture } from '../src/utils/motion.js';

test('rubberband applies progressive resistance and stays bounded', () => {
  assert.equal(rubberband(0, 400), 0);
  const small = rubberband(20, 400);
  const large = rubberband(400, 400);
  assert.ok(small > 0 && small < 20);
  assert.ok(large > small && large < 400);
  assert.equal(rubberband(-20, 400), -small);
  assert.equal(rubberband(50, 0), 0);
});

test('project computes exponential-decay momentum travel', () => {
  assert.equal(project(0), 0);
  const travel = project(1000, 0.99);
  assert.ok(travel > 90 && travel < 110);
  assert.equal(project(1000, 1), 0);
});

test('shouldDismissGesture dismisses on distance or flick velocity and snaps back otherwise', () => {
  // Small slow drag -> snap back
  assert.equal(shouldDismissGesture({ offset: 40, velocity: 80, dimension: 390 }), false);
  // Negative offset -> never dismiss
  assert.equal(shouldDismissGesture({ offset: -50, velocity: 900, dimension: 390 }), false);
  // Distance >= 35% of 390 (~136.5) -> dismiss
  assert.equal(shouldDismissGesture({ offset: 150, velocity: 10, dimension: 390 }), true);
  // Fast flick over short distance -> dismiss
  assert.equal(shouldDismissGesture({ offset: 30, velocity: 650, dimension: 390 }), true);
});
