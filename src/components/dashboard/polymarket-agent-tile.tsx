'use client';

import { motion, useReducedMotion } from 'motion/react';
import { Link } from '@/i18n/navigation';
import { useHydrated } from '@/lib/hooks/use-hydrated';

/**
 * PolymarketAgentTile — Animated Home quick-action tile matching the uniform
 * #7A12F5 → #660CD9 purple quick-action row (Tasks, Agent, Buy, Invite).
 *
 * Choreographed GPU-composited motion craft:
 *  - Identical purple gradient, border, shadow, and alignment as sibling tiles
 *  - Subtle white/lavender orbital shimmer + diagonal specular glaze
 *  - Smooth 3D micro-float on the Polymarket emblem, tinted seamlessly into the brand purple
 *  - Strictly honors prefers-reduced-motion and SSR hydration safety
 */
export function PolymarketAgentTile() {
  const hydrated = useHydrated();
  const prefersReducedMotion = useReducedMotion();
  const animateLive = hydrated && !prefersReducedMotion;

  const coreLogo = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/polymarket.png"
        alt="Polymarket"
        referrerPolicy="no-referrer"
        className="size-full scale-[1.08] object-cover"
        style={{ filter: 'hue-rotate(46deg) saturate(0.95) brightness(1.08)' }}
      />
      {/* Optical Glass Glaze Sweep Across Logo Face */}
      {animateLive && (
        <motion.span
          aria-hidden="true"
          initial={{ x: '-140%' }}
          animate={{ x: ['-140%', '220%'] }}
          transition={{
            duration: 1.0,
            repeat: Infinity,
            repeatDelay: 2.85,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="pointer-events-none absolute inset-y-0 left-0 w-4 -skew-x-[22deg] bg-gradient-to-r from-transparent via-white/45 to-transparent will-change-transform"
        />
      )}
    </>
  );

  const innerContent = (
    <Link
      href="/app/polymarket-agent"
      data-testid="home-agent-tile"
      aria-label="Open Polymarket Agent"
      className="group relative flex h-[88px] w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-white/20 bg-gradient-to-b from-[#7A12F5] to-[#660CD9] text-white shadow-[0_4px_14px_rgba(122,18,245,0.35)] active:scale-95 transition-transform"
      style={{
        backgroundColor: '#7A12F5',
        color: '#ffffff',
      }}
    >
      {/* Subtle Diagonal Specular Sheen */}
      {animateLive && (
        <motion.span
          aria-hidden="true"
          initial={{ x: '-160%' }}
          animate={{ x: ['-160%', '260%'] }}
          transition={{
            duration: 1.25,
            repeat: Infinity,
            repeatDelay: 2.8,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="pointer-events-none absolute inset-y-[-10px] left-0 w-9 -skew-x-[24deg] bg-gradient-to-r from-transparent via-white/20 to-transparent will-change-transform"
        />
      )}

      {/* Uniform size-10 Circular Icon Well Matching Sibling Quick-Action Tiles */}
      <span
        className="relative flex size-10 items-center justify-center rounded-full bg-white/20 text-white shadow-inner"
        style={{ perspective: '240px' }}
      >
        {/* Subtle White/Lavender Orbital Rim */}
        {animateLive && (
          <motion.span
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{ duration: 4.0, repeat: Infinity, ease: 'linear' }}
            className="pointer-events-none absolute inset-0 rounded-full will-change-transform"
            style={{
              background:
                'conic-gradient(from 0deg, rgba(255,255,255,0.06) 0deg, rgba(255,255,255,0.75) 65deg, rgba(233,213,255,0.65) 120deg, rgba(255,255,255,0.04) 190deg, rgba(255,255,255,0.06) 360deg)',
              WebkitMaskImage:
                'radial-gradient(farthest-side, transparent calc(100% - 1.5px), #000 calc(100% - 1px))',
              maskImage:
                'radial-gradient(farthest-side, transparent calc(100% - 1.5px), #000 calc(100% - 1px))',
            }}
          />
        )}

        {/* Polymarket Emblem Core */}
        {animateLive ? (
          <motion.span
            animate={{
              rotateY: [-10, 10, -10],
              rotateX: [3, -3, 3],
              y: [0, -1, 0],
            }}
            transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
            className="relative z-10 flex size-[30px] items-center justify-center overflow-hidden rounded-full bg-[#8B35F7] ring-1 ring-white/35 will-change-transform"
          >
            {coreLogo}
          </motion.span>
        ) : (
          <span className="relative z-10 flex size-[30px] items-center justify-center overflow-hidden rounded-full bg-[#8B35F7] ring-1 ring-white/35">
            {coreLogo}
          </span>
        )}
      </span>

      <span
        className="relative z-10 text-xs font-extrabold text-white !text-white"
        style={{ color: '#ffffff' }}
      >
        Agent
      </span>
    </Link>
  );

  if (!animateLive) {
    return <div className="relative">{innerContent}</div>;
  }

  return (
    <motion.div
      whileHover={{ y: -1.5, scale: 1.02 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 460, damping: 24 }}
      className="relative"
    >
      {innerContent}
    </motion.div>
  );
}
