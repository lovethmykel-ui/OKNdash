import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCoinRimSegments,
  computeCoinBasis,
  computeCoinPose,
  computeMetallicShade,
  getStaticHeroCoinPose,
  projectCoinPoint,
} from './coin-3d';

describe('3D minted coin math & studio turntable kinematics', () => {
  it('advances yaw monotonically with showcase-eased cadence across a full cycle', () => {
    let prevYaw = -Infinity;
    for (let t = 0; t <= 4.4; t += 0.1) {
      const pose = computeCoinPose(t, 4.4);
      assert.ok(pose.yaw > prevYaw, `yaw should increase strictly at t=${t}`);
      prevYaw = pose.yaw;
      assert.ok(pose.sheenPhase >= 0 && pose.sheenPhase <= 1);
    }
    const endPose = computeCoinPose(4.4, 4.4);
    assert.ok(Math.abs(endPose.yaw - Math.PI * 2) < 1e-6);
  });

  it('produces orthonormal rotated coin basis vectors', () => {
    const pose = getStaticHeroCoinPose();
    const basis = computeCoinBasis(pose);
    const lenR = Math.hypot(basis.right.x, basis.right.y, basis.right.z);
    const lenU = Math.hypot(basis.up.x, basis.up.y, basis.up.z);
    const lenN = Math.hypot(basis.normal.x, basis.normal.y, basis.normal.z);
    assert.ok(Math.abs(lenR - 1) < 1e-6);
    assert.ok(Math.abs(lenU - 1) < 1e-6);
    assert.ok(Math.abs(lenN - 1) < 1e-6);

    const dotRN =
      basis.right.x * basis.normal.x +
      basis.right.y * basis.normal.y +
      basis.right.z * basis.normal.z;
    assert.ok(Math.abs(dotRN) < 1e-6);
  });

  it('applies perspective foreshortening correctly for points closer vs farther in Z', () => {
    const near = projectCoinPoint({ x: 1, y: 0, z: 0.4 }, 100, 100, 40);
    const far = projectCoinPoint({ x: 1, y: 0, z: -0.4 }, 100, 100, 40);
    assert.ok(near.scale > far.scale);
    assert.ok(near.x > far.x);
  });

  it('generates sorted back-to-front rim segments covering the full 360 degree edge', () => {
    const pose = getStaticHeroCoinPose();
    const segments = buildCoinRimSegments(pose, 72, 48);
    assert.equal(segments.length, 72);
    for (let i = 1; i < segments.length; i++) {
      assert.ok(segments[i].depthZ >= segments[i - 1].depthZ);
    }
    const visibleCount = segments.filter((s) => s.visible).length;
    assert.ok(visibleCount > 30 && visibleCount < 72);
  });

  it('computes higher specular and diffuse intensity for key-lit normals', () => {
    const lit = computeMetallicShade({ x: -0.4, y: -0.6, z: 0.7 });
    const unlit = computeMetallicShade({ x: 0.5, y: 0.7, z: -0.5 });
    assert.ok(lit.diffuse > unlit.diffuse);
    assert.ok(lit.specular > unlit.specular);
  });
});
