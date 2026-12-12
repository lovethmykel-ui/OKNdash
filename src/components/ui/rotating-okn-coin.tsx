'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import {
  buildCoinRimSegments,
  computeCoinBasis,
  computeCoinPose,
  getStaticHeroCoinPose,
  projectCoinPoint,
  rotateCoinVec3,
  type CoinPose,
} from '@/lib/coin-3d';

interface RotatingOknCoinProps {
  size?: number;
  className?: string;
  durationSec?: number;
}

const EMBLEM_PATHS = {
  goldLeft:
    'M 41 251 C 32 251 33 240 36 227 C 56 135 129 63 221 43 C 239 39 258 39 266 42 C 272 45 270 53 263 60 L 207 109 C 202 114 196 116 189 118 C 134 134 94 176 79 224 C 76 232 71 239 63 244 L 49 250 C 46 251 43 251 41 251 Z',
  purpleMain:
    'M 339 42 L 434 42 C 442 42 446 50 440 57 L 176 318 C 171 323 171 329 176 334 L 302 458 C 308 464 304 472 296 472 L 198 472 C 191 472 185 469 180 464 L 58 342 C 49 333 49 318 58 309 L 325 48 C 329 44 334 42 339 42 Z',
  cyanWing:
    'M 251 292 C 257 286 266 286 273 292 L 457 458 C 464 464 460 472 451 472 L 357 472 C 350 472 344 469 339 464 L 224 349 C 216 341 216 328 224 319 L 251 292 Z',
  goldRight:
    'M 412 124 C 417 120 424 121 429 127 C 464 176 479 241 470 306 C 466 338 455 369 439 396 C 434 404 426 405 419 399 L 389 370 C 383 364 381 356 385 347 C 406 299 406 242 384 193 C 381 186 381 178 386 171 L 407 132 C 409 128 410 126 412 124 Z',
} as const;

type EmblemPathSet = {
  goldLeft: Path2D;
  purpleMain: Path2D;
  cyanWing: Path2D;
  goldRight: Path2D;
};

let cachedEmblemPaths: EmblemPathSet | null = null;
function getEmblemPaths(): EmblemPathSet | null {
  if (typeof Path2D === 'undefined') return null;
  if (!cachedEmblemPaths) {
    cachedEmblemPaths = {
      goldLeft: new Path2D(EMBLEM_PATHS.goldLeft),
      purpleMain: new Path2D(EMBLEM_PATHS.purpleMain),
      cyanWing: new Path2D(EMBLEM_PATHS.cyanWing),
      goldRight: new Path2D(EMBLEM_PATHS.goldRight),
    };
  }
  return cachedEmblemPaths;
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function drawCoinFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pose: CoinPose,
) {
  ctx.clearRect(0, 0, width, height);

  const cx = width * 0.5;
  const cy = height * 0.46;
  const radiusPx = Math.min(width, height) * 0.42;
  const halfDepth = 0.145; // In normalized radius units (creates ~29% thickness-to-radius ratio)

  const basis = computeCoinBasis(pose);
  const frontFacing = basis.normal.z >= 0;

  // 1. Reactive Studio Floor Shadow
  const shadowRx = radiusPx * (0.48 + 0.42 * Math.abs(basis.normal.z));
  const shadowRy = radiusPx * 0.12;
  const shadowY = height * 0.92;
  const shadowGrad = ctx.createRadialGradient(
    cx,
    shadowY,
    shadowRx * 0.1,
    cx,
    shadowY,
    shadowRx,
  );
  shadowGrad.addColorStop(0, 'rgba(122, 18, 245, 0.34)');
  shadowGrad.addColorStop(0.55, 'rgba(15, 12, 34, 0.22)');
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.translate(cx, shadowY);
  ctx.scale(1, shadowRy / Math.max(1, shadowRx));
  ctx.beginPath();
  ctx.arc(0, 0, shadowRx, 0, Math.PI * 2);
  ctx.fillStyle = shadowGrad;
  ctx.fill();
  ctx.restore();

  // 2. Back face subtle occlusion / rim pass, then solid reeded cylinder rim
  const rimSegments = buildCoinRimSegments(pose, 72, 48);
  for (const seg of rimSegments) {
    if (!seg.visible) continue;

    const p0Front = projectCoinPoint(
      rotateCoinVec3(
        { x: Math.cos(seg.angle0), y: Math.sin(seg.angle0), z: halfDepth },
        pose,
      ),
      cx,
      cy,
      radiusPx,
    );
    const p1Front = projectCoinPoint(
      rotateCoinVec3(
        { x: Math.cos(seg.angle1), y: Math.sin(seg.angle1), z: halfDepth },
        pose,
      ),
      cx,
      cy,
      radiusPx,
    );
    const p1Back = projectCoinPoint(
      rotateCoinVec3(
        { x: Math.cos(seg.angle1), y: Math.sin(seg.angle1), z: -halfDepth },
        pose,
      ),
      cx,
      cy,
      radiusPx,
    );
    const p0Back = projectCoinPoint(
      rotateCoinVec3(
        { x: Math.cos(seg.angle0), y: Math.sin(seg.angle0), z: -halfDepth },
        pose,
      ),
      cx,
      cy,
      radiusPx,
    );

    // Titanium-platinum brushed metal + subtle reed grooves + studio violet/cyan bounce
    const reed = seg.reedFactor * 16;
    const baseLum = 44 + seg.diffuse * 138 + seg.specular * 95 + reed;
    const r = clampByte(baseLum + seg.accentBounce * 26);
    const g = clampByte(baseLum + seg.specular * 10 + seg.accentBounce * 12);
    const b = clampByte(baseLum + 18 + seg.accentBounce * 58 + seg.specular * 14);
    const fillStyle = `rgb(${r}, ${g}, ${b})`;

    ctx.beginPath();
    ctx.moveTo(p0Front.x, p0Front.y);
    ctx.lineTo(p1Front.x, p1Front.y);
    ctx.lineTo(p1Back.x, p1Back.y);
    ctx.lineTo(p0Back.x, p0Back.y);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.strokeStyle = fillStyle;
    ctx.lineWidth = 0.85;
    ctx.stroke();
  }

  // 3. Active Visible Face (Front or Reverse)
  const faceSign = frontFacing ? 1 : -1;
  const faceZ = faceSign * halfDepth;
  const center3 = {
    x: basis.normal.x * faceZ,
    y: basis.normal.y * faceZ,
    z: basis.normal.z * faceZ,
  };
  // For back face, flip local X axis so artwork reads frontward rather than mirrored
  const localRight = frontFacing
    ? basis.right
    : { x: -basis.right.x, y: -basis.right.y, z: -basis.right.z };

  const cProj = projectCoinPoint(center3, cx, cy, radiusPx);
  const rProj = projectCoinPoint(
    {
      x: center3.x + localRight.x,
      y: center3.y + localRight.y,
      z: center3.z + localRight.z,
    },
    cx,
    cy,
    radiusPx,
  );
  const uProj = projectCoinPoint(
    {
      x: center3.x + basis.up.x,
      y: center3.y + basis.up.y,
      z: center3.z + basis.up.z,
    },
    cx,
    cy,
    radiusPx,
  );

  const ux = rProj.x - cProj.x;
  const uy = rProj.y - cProj.y;
  const vx = uProj.x - cProj.x;
  const vy = uProj.y - cProj.y;

  const faceLight = Math.max(0.15, Math.abs(basis.normal.z));

  ctx.save();
  ctx.transform(ux, uy, vx, vy, cProj.x, cProj.y);

  // Outer Machined Titanium Bezel
  const bezelGrad = ctx.createLinearGradient(-1, -1, 1, 1);
  const hi = clampByte(228 + 26 * pose.sheenPhase);
  bezelGrad.addColorStop(0, `rgb(${hi}, ${hi}, 255)`);
  bezelGrad.addColorStop(0.32, '#CBD5E1');
  bezelGrad.addColorStop(0.58, '#475569');
  bezelGrad.addColorStop(0.82, '#A78BFA');
  bezelGrad.addColorStop(1, '#E2E8F0');

  ctx.beginPath();
  ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
  ctx.fillStyle = bezelGrad;
  ctx.fill();

  // Inner Chamfered Step Ring
  const chamferGrad = ctx.createLinearGradient(1, -1, -1, 1);
  chamferGrad.addColorStop(0, '#334155');
  chamferGrad.addColorStop(0.45, '#F8FAFC');
  chamferGrad.addColorStop(0.75, '#1E1B4B');
  chamferGrad.addColorStop(1, '#94A3B8');
  ctx.beginPath();
  ctx.arc(0, 0, 0.91, 0, Math.PI * 2);
  ctx.fillStyle = chamferGrad;
  ctx.fill();

  // Crisp Specular Rim Catchlight
  ctx.beginPath();
  ctx.arc(0, 0, 0.875, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(255, 255, 255, ${(0.35 + 0.35 * faceLight).toFixed(2)})`;
  ctx.lineWidth = 0.015;
  ctx.stroke();

  // Deep Obsidian Proof Dish
  const dishGrad = ctx.createRadialGradient(-0.22, -0.26, 0.05, 0, 0, 0.95);
  dishGrad.addColorStop(0, '#261F47');
  dishGrad.addColorStop(0.52, '#110E22');
  dishGrad.addColorStop(1, '#06050D');
  ctx.beginPath();
  ctx.arc(0, 0, 0.835, 0, Math.PI * 2);
  ctx.fillStyle = dishGrad;
  ctx.fill();

  // Dynamic Anisotropic Studio Sheen Sweep Across Dish
  const sweepOffset = -1.4 + pose.sheenPhase * 2.8;
  const sweepGrad = ctx.createLinearGradient(
    sweepOffset - 0.55,
    -0.9,
    sweepOffset + 0.55,
    0.9,
  );
  sweepGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  sweepGrad.addColorStop(0.46, 'rgba(196, 181, 253, 0.07)');
  sweepGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.24)');
  sweepGrad.addColorStop(0.54, 'rgba(56, 189, 248, 0.08)');
  sweepGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.beginPath();
  ctx.arc(0, 0, 0.83, 0, Math.PI * 2);
  ctx.fillStyle = sweepGrad;
  ctx.fill();

  // Micro-Milled Concentric Proof Ring & 48 Dial Ticks
  ctx.strokeStyle = 'rgba(196, 181, 253, 0.24)';
  ctx.lineWidth = 0.01;
  ctx.beginPath();
  ctx.arc(0, 0, 0.76, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
  ctx.lineWidth = 0.009;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const r0 = i % 4 === 0 ? 0.755 : 0.778;
    const r1 = 0.805;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.stroke();
  }

  const paths = getEmblemPaths();
  if (frontFacing && paths) {
    // Raised 3D Sculpted OKNexus Emblem (normalized 512x512 paths into coin [-0.54, 0.54])
    const s = 1.06 / 512;

    // 1. Recessed Contact Shadow under Emblem
    ctx.save();
    ctx.translate(-256 * s + 0.018, -256 * s + 0.026);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fill(paths.goldLeft);
    ctx.fill(paths.purpleMain);
    ctx.fill(paths.cyanWing);
    ctx.fill(paths.goldRight);
    ctx.restore();

    // 2. Metallic Extruded Side Bevel Skirt
    ctx.save();
    ctx.translate(-256 * s + 0.008, -256 * s + 0.012);
    ctx.scale(s, s);
    ctx.fillStyle = '#B45309';
    ctx.fill(paths.goldLeft);
    ctx.fill(paths.goldRight);
    ctx.fillStyle = '#4C1D95';
    ctx.fill(paths.purpleMain);
    ctx.fillStyle = '#0369A1';
    ctx.fill(paths.cyanWing);
    ctx.restore();

    // 3. Top Jewel-Metallic Facets
    ctx.save();
    ctx.translate(-256 * s, -256 * s);
    ctx.scale(s, s);

    const gLeft = ctx.createLinearGradient(145, 255, 265, 128);
    gLeft.addColorStop(0, '#F59E0B');
    gLeft.addColorStop(0.55, '#FBBF24');
    gLeft.addColorStop(1, '#FEF08A');
    ctx.fillStyle = gLeft;
    ctx.fill(paths.goldLeft);

    const gPurple = ctx.createLinearGradient(360, 125, 178, 376);
    gPurple.addColorStop(0, '#F472B6');
    gPurple.addColorStop(0.45, '#9333EA');
    gPurple.addColorStop(1, '#5B21B6');
    ctx.fillStyle = gPurple;
    ctx.fill(paths.purpleMain);

    const gCyan = ctx.createLinearGradient(252, 276, 372, 378);
    gCyan.addColorStop(0, '#67E8F9');
    gCyan.addColorStop(0.55, '#0EA5E9');
    gCyan.addColorStop(1, '#2563EB');
    ctx.fillStyle = gCyan;
    ctx.fill(paths.cyanWing);

    const gRight = ctx.createLinearGradient(342, 185, 364, 338);
    gRight.addColorStop(0, '#FEF08A');
    gRight.addColorStop(0.55, '#FBBF24');
    gRight.addColorStop(1, '#D97706');
    ctx.fillStyle = gRight;
    ctx.fill(paths.goldRight);

    // Crisp Highlight Edge
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.stroke(paths.goldLeft);
    ctx.stroke(paths.purpleMain);
    ctx.stroke(paths.cyanWing);
    ctx.stroke(paths.goldRight);
    ctx.restore();
  } else {
    // Minted Proof Reverse Side: Platinum Inner Ring + Sculpted "$OKN" Bullion Monogram
    ctx.beginPath();
    ctx.arc(0, 0, 0.58, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.38)';
    ctx.lineWidth = 0.014;
    ctx.stroke();

    if (paths) {
      const miniS = 0.42 / 512;
      ctx.save();
      ctx.translate(-256 * miniS, -0.39);
      ctx.scale(miniS, miniS);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
      ctx.fill(paths.goldLeft);
      ctx.fill(paths.purpleMain);
      ctx.fill(paths.cyanWing);
      ctx.fill(paths.goldRight);
      ctx.restore();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 0.34px Inter, system-ui, -apple-system, sans-serif';
    // Engraved shadow + platinum-gold metallic lettering
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillText('$OKN', 0.01, 0.175);
    const textGrad = ctx.createLinearGradient(-0.35, -0.05, 0.35, 0.32);
    textGrad.addColorStop(0, '#FFFFFF');
    textGrad.addColorStop(0.5, '#DDD6FE');
    textGrad.addColorStop(1, '#FDE68A');
    ctx.fillStyle = textGrad;
    ctx.fillText('$OKN', 0, 0.16);

    ctx.font = '700 0.105px Inter, system-ui, -apple-system, sans-serif';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
    ctx.fillText('OKNEXUS', 0, 0.41);
  }

  ctx.restore();
}

/**
 * Displays a studio-grade real-time 3D minted $OKN proof coin rendered via
 * high-DPI 3D geometry (solid reeded titanium cylinder edge, anisotropic obsidian
 * proof dish, raised OKNexus emblem, minted reverse face, and showcase-eased
 * turntable spin) with an instant SSR SVG fallback and reduced-motion support.
 */
export function RotatingOknCoin({
  size = 52,
  className,
  durationSec = 4.4,
}: RotatingOknCoinProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [canvasReady, setCanvasReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Expand backing box slightly so shadow + tilted edges never clip
    const stageSize = size;
    const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 2));
    canvas.width = Math.round(stageSize * dpr);
    canvas.height = Math.round(stageSize * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isReducedMotion = motionQuery.matches;
    let isVisible = true;
    let rafId = 0;
    const startTime = performance.now();

    const renderStatic = () => {
      drawCoinFrame(ctx, stageSize, stageSize, getStaticHeroCoinPose());
      setCanvasReady(true);
    };

    const tick = (now: number) => {
      if (isReducedMotion) {
        renderStatic();
        return;
      }
      if (!isVisible || document.hidden) {
        rafId = 0;
        return;
      }
      const elapsedSec = (now - startTime) / 1000;
      const pose = computeCoinPose(elapsedSec, durationSec);
      drawCoinFrame(ctx, stageSize, stageSize, pose);
      setCanvasReady(true);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (isReducedMotion) {
        renderStatic();
        return;
      }
      if (!rafId && isVisible && !document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReducedMotion = e.matches;
      stopLoop();
      startLoop();
    };

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0]?.isIntersecting ?? true;
          if (isVisible) startLoop();
          else stopLoop();
        },
        { threshold: 0.05 },
      );
      io.observe(container);
    }

    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery.addEventListener('change', onMotionChange);
    startLoop();

    return () => {
      stopLoop();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery.removeEventListener('change', onMotionChange);
    };
  }, [size, durationSec]);

  return (
    <div
      ref={containerRef}
      style={{ width: size, height: size }}
      className={cn(
        'relative shrink-0 select-none pointer-events-none flex items-center justify-center',
        className,
      )}
    >
      {/* SSR & pre-hydration SVG fallback */}
      <Image
        src="/brand/okn-coin.svg"
        alt="$OKN 3D Coin"
        width={size}
        height={size}
        priority
        referrerPolicy="no-referrer"
        className={cn(
          'size-[82%] object-contain transition-opacity duration-200',
          canvasReady ? 'opacity-0' : 'opacity-100',
        )}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ width: size, height: size }}
        className={cn(
          'absolute inset-0 transition-opacity duration-200',
          canvasReady ? 'opacity-100' : 'opacity-0',
        )}
      />
    </div>
  );
}
