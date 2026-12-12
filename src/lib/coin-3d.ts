export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CoinPose {
  /** Primary Y-axis turn angle in radians (continuous, showcase-eased). */
  yaw: number;
  /** X-axis studio camera tilt in radians so the milled edge stays visible. */
  pitch: number;
  /** Subtle Z-axis gimbal cant in radians for organic studio balance. */
  roll: number;
  /** Normalized 0..1 intensity of key-light specular sweep across the face. */
  sheenPhase: number;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  z: number;
  scale: number;
}

export interface CoinBasis {
  /** Local +X axis in world/view space */
  right: Vec3;
  /** Local +Y axis in world/view space */
  up: Vec3;
  /** Local +Z normal (front face normal) in world/view space */
  normal: Vec3;
}

export interface RimSegment {
  index: number;
  angle0: number;
  angle1: number;
  midAngle: number;
  normal: Vec3;
  depthZ: number;
  visible: boolean;
  /** 0..1 key diffuse */
  diffuse: number;
  /** 0..1 specular glint */
  specular: number;
  /** 0..1 secondary violet/cyan rim bounce */
  accentBounce: number;
  /** Reeded ridge modulation (-1..1) */
  reedFactor: number;
}

const KEY_LIGHT: Vec3 = normalizeVec3({ x: -0.45, y: -0.62, z: 0.64 });
const RIM_LIGHT: Vec3 = normalizeVec3({ x: 0.72, y: 0.25, z: 0.64 });
const VIEW_DIR: Vec3 = { x: 0, y: 0, z: 1 };

export function normalizeVec3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export function dotVec3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/**
 * Computes studio turntable pose with showcase-eased half-turn cadence:
 * faces linger slightly when angled toward the viewer and glide briskly
 * through the edge-on flip, paired with subtle gimbal tilt.
 */
export function computeCoinPose(elapsedSec: number, cycleSec = 4.4): CoinPose {
  const safeCycle = Math.max(0.8, cycleSec);
  const phase = (elapsedSec / safeCycle) * Math.PI * 2;
  // Monotonic eased yaw: derivative is 1 + 0.44 * cos(2 * phase) > 0 everywhere
  const yaw = phase - 0.22 * Math.sin(2 * phase);
  const pitch = (16 + 4 * Math.sin(phase * 1)) * (Math.PI / 180);
  const roll = (-7 + 2.5 * Math.cos(phase * 1)) * (Math.PI / 180);
  const sheenPhase = 0.5 + 0.5 * Math.sin(yaw - 0.55);

  return { yaw, pitch, roll, sheenPhase };
}

/**
 * Returns the static high-DPI hero pose used when `prefers-reduced-motion`
 * is active so the coin still reads as a sculpted 3D studio proof token.
 */
export function getStaticHeroCoinPose(): CoinPose {
  return {
    yaw: -24 * (Math.PI / 180),
    pitch: 17 * (Math.PI / 180),
    roll: -7 * (Math.PI / 180),
    sheenPhase: 0.68,
  };
}

/**
 * Rotates a local coin-space vector by yaw (Y), then pitch (X), then roll (Z).
 */
export function rotateCoinVec3(v: Vec3, pose: Pick<CoinPose, 'yaw' | 'pitch' | 'roll'>): Vec3 {
  const cy = Math.cos(pose.yaw);
  const sy = Math.sin(pose.yaw);
  const cp = Math.cos(pose.pitch);
  const sp = Math.sin(pose.pitch);
  const cr = Math.cos(pose.roll);
  const sr = Math.sin(pose.roll);

  // 1. Yaw around Y
  const x1 = v.x * cy + v.z * sy;
  const y1 = v.y;
  const z1 = -v.x * sy + v.z * cy;

  // 2. Pitch around X
  const x2 = x1;
  const y2 = y1 * cp - z1 * sp;
  const z2 = y1 * sp + z1 * cp;

  // 3. Roll around Z
  const x3 = x2 * cr - y2 * sr;
  const y3 = x2 * sr + y2 * cr;
  const z3 = z2;

  return { x: x3, y: y3, z: z3 };
}

export function computeCoinBasis(pose: Pick<CoinPose, 'yaw' | 'pitch' | 'roll'>): CoinBasis {
  return {
    right: rotateCoinVec3({ x: 1, y: 0, z: 0 }, pose),
    up: rotateCoinVec3({ x: 0, y: 1, z: 0 }, pose),
    normal: rotateCoinVec3({ x: 0, y: 0, z: 1 }, pose),
  };
}

export function projectCoinPoint(
  v: Vec3,
  centerX: number,
  centerY: number,
  radiusPx: number,
  perspectiveDistance = 5.4,
): ProjectedPoint {
  const denom = Math.max(1.2, perspectiveDistance - v.z);
  const scale = perspectiveDistance / denom;
  return {
    x: centerX + v.x * radiusPx * scale,
    y: centerY + v.y * radiusPx * scale,
    z: v.z,
    scale,
  };
}

export function computeMetallicShade(normal: Vec3): {
  diffuse: number;
  specular: number;
  accentBounce: number;
} {
  const n = normalizeVec3(normal);
  const diffuse = Math.max(0, dotVec3(n, KEY_LIGHT));

  // Blinn-Phong half-vector specular
  const halfVec = normalizeVec3({
    x: KEY_LIGHT.x + VIEW_DIR.x,
    y: KEY_LIGHT.y + VIEW_DIR.y,
    z: KEY_LIGHT.z + VIEW_DIR.z,
  });
  const specBase = Math.max(0, dotVec3(n, halfVec));
  const specular = Math.pow(specBase, 14);

  // Secondary violet/cyan studio fill on opposite rim
  const accentBounce = Math.max(0, dotVec3(n, RIM_LIGHT));

  return { diffuse, specular, accentBounce };
}

/**
 * Generates back-to-front sorted cylinder edge quads for the solid milled coin rim.
 */
export function buildCoinRimSegments(
  pose: Pick<CoinPose, 'yaw' | 'pitch' | 'roll'>,
  segmentCount = 72,
  reedCount = 48,
): RimSegment[] {
  const count = Math.max(24, segmentCount);
  const step = (Math.PI * 2) / count;
  const segments: RimSegment[] = [];

  for (let i = 0; i < count; i++) {
    const angle0 = i * step;
    const angle1 = (i + 1) * step;
    const midAngle = (angle0 + angle1) * 0.5;
    const localNormal: Vec3 = {
      x: Math.cos(midAngle),
      y: Math.sin(midAngle),
      z: 0,
    };
    const worldNormal = rotateCoinVec3(localNormal, pose);
    const visible = worldNormal.z > -0.18;
    const { diffuse, specular, accentBounce } = computeMetallicShade(worldNormal);
    const reedFactor = Math.cos(midAngle * reedCount);

    segments.push({
      index: i,
      angle0,
      angle1,
      midAngle,
      normal: worldNormal,
      depthZ: worldNormal.z,
      visible,
      diffuse,
      specular,
      accentBounce,
      reedFactor,
    });
  }

  // Sort back-to-front by world Z depth so painter's algorithm renders cleanly
  return segments.sort((a, b) => a.depthZ - b.depthZ);
}
