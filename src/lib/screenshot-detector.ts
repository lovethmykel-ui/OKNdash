/**
 * src/lib/screenshot-detector.ts
 *
 * Pure helpers for detecting OS/keyboard/mobile screenshot gestures and resolving
 * which OKNexus Share Card variant should be featured first in the auto-triggered
 * screenshot share options popup.
 */
import type { ShareCardVariant } from './share-card';

export const SCREENSHOT_COOLDOWN_MS = 8_000;
export const BLUR_FOCUS_MIN_MS = 15;
export const BLUR_FOCUS_MAX_MS = 3_500;
export const VISIBILITY_MIN_MS = 15;
export const VISIBILITY_MAX_MS = 4_000;

export interface KeyEventLike {
  key?: string;
  code?: string;
  keyCode?: number;
  metaKey?: boolean;
  ctrlKey?: boolean;
  shiftKey?: boolean;
}

/**
 * Returns true if the keyboard event corresponds to a system screenshot shortcut:
 *  - Windows / Linux / Android hardware PrintScreen or Screenshot key
 *  - macOS Cmd+Shift+3 / Cmd+Shift+4 / Cmd+Shift+5 (checking both physical code
 *    and shifted key symbols #, $, % so macOS Shift-remapped keys always match)
 *  - Windows Snipping Tool (Win+Shift+S)
 */
export function isScreenshotKeyEvent(e: KeyEventLike): boolean {
  const key = e.key ?? '';
  const code = e.code ?? '';

  if (
    key === 'PrintScreen' ||
    code === 'PrintScreen' ||
    e.keyCode === 44 ||
    key === 'Screenshot' ||
    code === 'Screenshot'
  ) {
    return true;
  }

  if (e.metaKey && e.shiftKey) {
    if (
      code === 'Digit3' ||
      code === 'Digit4' ||
      code === 'Digit5' ||
      key === '3' ||
      key === '4' ||
      key === '5' ||
      key === '#' ||
      key === '$' ||
      key === '%'
    ) {
      return true;
    }

    if (code === 'KeyS' || key.toLowerCase() === 's') {
      return true;
    }
  }

  return false;
}

/**
 * Evaluates whether a rapid focus or visibility bounce matches the signature
 * of an iOS/Android hardware screenshot overlay or desktop snipping tool overlay.
 */
export function isScreenshotBounce(
  elapsedMs: number,
  kind: 'blur-focus' | 'visibility',
): boolean {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return false;
  if (kind === 'blur-focus') {
    return elapsedMs >= BLUR_FOCUS_MIN_MS && elapsedMs <= BLUR_FOCUS_MAX_MS;
  }
  return elapsedMs >= VISIBILITY_MIN_MS && elapsedMs <= VISIBILITY_MAX_MS;
}

/**
 * Determines whether a new screenshot detection should pop up the share card options.
 */
export function shouldTriggerScreenshotPopup(params: {
  isModalOpen: boolean;
  isPromptOpen: boolean;
  nowMs: number;
  lastTriggeredMs: number;
  cooldownMs?: number;
}): boolean {
  const {
    isModalOpen,
    isPromptOpen,
    nowMs,
    lastTriggeredMs,
    cooldownMs = SCREENSHOT_COOLDOWN_MS,
  } = params;

  if (isModalOpen || isPromptOpen) return false;
  if (lastTriggeredMs > 0 && nowMs - lastTriggeredMs < cooldownMs) return false;
  return true;
}

/**
 * Maps any authenticated `/app/*` pathname to the best default Share Card variant
 * when a screenshot is auto-detected. Returns null on public/auth routes.
 */
export function resolveScreenshotRouteVariant(
  pathname: string | null | undefined,
): ShareCardVariant | null {
  if (!pathname) return null;
  const normalized = pathname.replace(/^\/[a-z]{2}(?:-[A-Z]{2})?(?=\/|$)/, '') || '/';

  if (normalized !== '/app' && !normalized.startsWith('/app/')) {
    return null;
  }

  if (
    normalized === '/app/referral' ||
    normalized.startsWith('/app/referral/') ||
    normalized === '/app/ambassador-lounge' ||
    normalized.startsWith('/app/ambassador-lounge/') ||
    normalized === '/app/leaderboard' ||
    normalized.startsWith('/app/leaderboard/')
  ) {
    return 'referrals';
  }

  if (normalized === '/app/settings' || normalized.startsWith('/app/settings/')) {
    return 'profile';
  }

  return 'portfolio';
}
