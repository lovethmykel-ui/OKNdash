'use client';

import { BadgeCheck, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AmbassadorVerifiedBadgeProps {
  size?: 'xs' | 'sm' | 'md';
  variant?: 'inline' | 'avatar-corner';
  className?: string;
  'data-testid'?: string;
}

/**
 * Official OKNexus Top Ambassador Purple Verification Checkmark.
 * Rendered inline next to verified names or anchored cleanly to avatar corners.
 */
export function AmbassadorVerifiedBadge({
  size = 'sm',
  variant = 'inline',
  className,
  'data-testid': testId,
}: AmbassadorVerifiedBadgeProps) {
  if (variant === 'avatar-corner') {
    const dim = size === 'xs' ? 'size-4' : size === 'md' ? 'size-5.5' : 'size-4.5';
    const iconDim = size === 'xs' ? 'size-2.5' : size === 'md' ? 'size-3.5' : 'size-3';
    return (
      <span
        role="img"
        data-testid={testId}
        aria-label="Verified OKNexus Top Ambassador"
        title="Verified OKNexus Top Ambassador"
        className={cn(
          'inline-flex items-center justify-center rounded-full bg-[#7A12F5] text-white ring-2 ring-[var(--bg)] shadow-[0_2px_8px_rgba(122,18,245,0.55)]',
          dim,
          className,
        )}
      >
        <Check className={cn(iconDim, 'stroke-[3.2] text-white')} />
      </span>
    );
  }

  const iconSize = size === 'xs' ? 'size-3.5' : size === 'md' ? 'size-5' : 'size-4';
  return (
    <span
      role="img"
      data-testid={testId}
      aria-label="Verified OKNexus Top Ambassador"
      title="Verified OKNexus Top Ambassador"
      className={cn('inline-flex shrink-0 items-center justify-center', className)}
    >
      <BadgeCheck
        className={cn(
          iconSize,
          'fill-[#7A12F5] text-white drop-shadow-[0_1px_6px_rgba(122,18,245,0.45)]',
        )}
      />
    </span>
  );
}
