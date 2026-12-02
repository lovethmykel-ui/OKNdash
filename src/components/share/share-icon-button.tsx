'use client';

import type { MouseEvent } from 'react';
import { cn } from '@/lib/utils';

export type ShareButtonSurface = 'hero' | 'surface' | 'subtle';
export type ShareButtonSize = 'xs' | 'sm' | 'md' | 'lg';

/**
 * Upgraded precision share glyph (clean open-top rounded tray + upward launch arrow).
 * Replaces the dated 3-node generic share icon across the OKNexus interface.
 */
export function ShareGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.05}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <g className="transition-transform duration-200 ease-out group-hover:-translate-y-[1.5px]">
        <path d="M12 14.5V4.25" />
        <path d="M7.75 8.5L12 4.25L16.25 8.5" />
      </g>
      <path d="M4.5 13.75V17.5C4.5 19.1569 5.84315 20.5 7.5 20.5H16.5C18.1569 20.5 19.5 19.1569 19.5 17.5V13.75" />
    </svg>
  );
}

const SIZE_CLASSES: Record<ShareButtonSize, { button: string; icon: string }> = {
  xs: { button: 'size-6.5 rounded-lg', icon: 'size-3.5' },
  sm: { button: 'size-7.5 rounded-xl', icon: 'size-[15px]' },
  md: { button: 'size-8.5 rounded-xl', icon: 'size-4' },
  lg: { button: 'size-9 rounded-xl', icon: 'size-[17px]' },
};

const SURFACE_CLASSES: Record<ShareButtonSurface, string> = {
  hero: 'bg-white/16 text-white ring-1 ring-inset ring-white/25 backdrop-blur-md shadow-[0_2px_10px_rgba(0,0,0,0.16)] hover:bg-white/26 hover:ring-white/40',
  surface:
    'bg-[var(--s2)] text-[var(--tx)]/80 ring-1 ring-inset ring-[var(--line)] hover:bg-[#7A12F5]/10 hover:text-[#7A12F5] hover:ring-[#7A12F5]/40 dark:hover:bg-[#7A12F5]/18 dark:hover:text-[#C9A6FF]',
  subtle:
    'bg-[var(--s1)] text-[var(--mut)] ring-1 ring-inset ring-[var(--line)] hover:bg-[#7A12F5]/10 hover:text-[#7A12F5] hover:ring-[#7A12F5]/35 dark:hover:bg-[#7A12F5]/18 dark:hover:text-[#C9A6FF]',
};

interface ShareIconButtonProps {
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  ariaLabel: string;
  surface?: ShareButtonSurface;
  size?: ShareButtonSize;
  testId?: string;
  className?: string;
}

/**
 * Icon-only upgraded share trigger button used across cards, heroes, and rows.
 * Omits generic "Share" text in favor of a clean, unmistakable tactile share glyph.
 */
export function ShareIconButton({
  onClick,
  ariaLabel,
  surface = 'surface',
  size = 'sm',
  testId,
  className,
}: ShareIconButtonProps) {
  const sizing = SIZE_CLASSES[size];

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      title={ariaLabel}
      data-testid={testId}
      className={cn(
        'group inline-flex shrink-0 items-center justify-center transition-all duration-150 active:scale-92 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7A12F5]',
        sizing.button,
        SURFACE_CLASSES[surface],
        className,
      )}
    >
      <ShareGlyph className={sizing.icon} />
    </button>
  );
}
