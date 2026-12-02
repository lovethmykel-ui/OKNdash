'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Camera, TrendingUp, UserRound, Users, X } from 'lucide-react';
import { usePathname } from '@/i18n/navigation';
import { useTheme } from '@/components/layout/area-theme';
import { useHydrated } from '@/lib/hooks/use-hydrated';
import type { ShareCardOverride, ShareCardVariant } from '@/lib/share-card';
import {
  isScreenshotBounce,
  isScreenshotKeyEvent,
  resolveScreenshotRouteVariant,
  shouldTriggerScreenshotPopup,
} from '@/lib/screenshot-detector';
import { cn } from '@/lib/utils';
import {
  OPEN_SHARE_CARD_EVENT,
  ShareCardModal,
  type OpenShareCardDetail,
} from './share-card-modal';
import { ShareGlyph } from './share-icon-button';

export const SCREENSHOT_DETECTED_EVENT = 'okn:screenshot-detected';
const AUTO_DISMISS_MS = 14_000;

interface TelegramWebAppLike {
  onEvent?: (eventType: string, callback: () => void) => void;
  offEvent?: (eventType: string, callback: () => void) => void;
}

const CARD_OPTIONS: ReadonlyArray<{
  variant: ShareCardVariant;
  label: string;
  caption: string;
  icon: typeof TrendingUp;
}> = [
  {
    variant: 'portfolio',
    label: 'Portfolio',
    caption: 'Balance & 24h gain',
    icon: TrendingUp,
  },
  {
    variant: 'referrals',
    label: 'Referrals',
    caption: 'Partner earnings',
    icon: Users,
  },
  {
    variant: 'profile',
    label: 'Profile',
    caption: 'Streak & OK Points',
    icon: UserRound,
  },
];

/**
 * Global host that listens for:
 *  1. Direct 1-tap share card button triggers (`okn:open-share-card`).
 *  2. Auto-detected screenshots across desktop & mobile:
 *     - PrintScreen, macOS Cmd+Shift+3/4/5 (including shifted #/$% keys), Win+Shift+S
 *     - Mobile OS hardware screenshot bounce heuristics (rapid blur->focus or hidden->visible)
 *     - Telegram Mini App native `screenshotTaken` event
 *     - Custom `okn:screenshot-detected` event
 *
 * When a screenshot is detected, displays a sleek floating Share Card Options popup
 * letting the user pick which clean OKNexus card (Portfolio, Referrals, or Profile)
 * to open and share immediately.
 */
export function ScreenshotShareListener() {
  const hydrated = useHydrated();
  const pathname = usePathname();
  const { theme: appTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const reduceMotion = hydrated && Boolean(prefersReducedMotion);

  const routeVariant = resolveScreenshotRouteVariant(pathname);

  const [open, setOpen] = useState(false);
  const [promptOpen, setPromptOpen] = useState(false);
  const [variant, setVariant] = useState<ShareCardVariant>('portfolio');
  const [source, setSource] = useState<'button' | 'screenshot'>('button');
  const [override, setOverride] = useState<ShareCardOverride | null>(null);

  const lastAutoTriggerRef = useRef<number>(0);
  const blurTimestampRef = useRef<number | null>(null);
  const hiddenTimestampRef = useRef<number | null>(null);
  const dismissTimerRef = useRef<number | null>(null);
  const openRef = useRef(open);
  const promptOpenRef = useRef(promptOpen);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  useEffect(() => {
    promptOpenRef.current = promptOpen;
  }, [promptOpen]);

  const clearDismissTimer = useCallback(() => {
    if (dismissTimerRef.current !== null) {
      window.clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
  }, []);

  const scheduleAutoDismiss = useCallback(() => {
    clearDismissTimer();
    dismissTimerRef.current = window.setTimeout(() => {
      setPromptOpen(false);
    }, AUTO_DISMISS_MS);
  }, [clearDismissTimer]);

  const dismissPrompt = useCallback(() => {
    clearDismissTimer();
    setPromptOpen(false);
  }, [clearDismissTimer]);

  const openCardFromPrompt = useCallback(
    (selectedVariant: ShareCardVariant) => {
      clearDismissTimer();
      setPromptOpen(false);
      setVariant(selectedVariant);
      setSource('screenshot');
      setOverride(null);
      setOpen(true);
    },
    [clearDismissTimer],
  );

  // Listen for direct button-triggered share card requests
  useEffect(() => {
    if (!hydrated) return;

    const handleOpenEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<OpenShareCardDetail>).detail;
      const targetVariant = detail?.variant ?? routeVariant ?? 'portfolio';
      clearDismissTimer();
      setPromptOpen(false);
      setVariant(targetVariant);
      setSource(detail?.source ?? 'button');
      setOverride(detail?.override ?? null);
      setOpen(true);
    };

    window.addEventListener(OPEN_SHARE_CARD_EVENT, handleOpenEvent);
    return () => {
      window.removeEventListener(OPEN_SHARE_CARD_EVENT, handleOpenEvent);
    };
  }, [hydrated, routeVariant, clearDismissTimer]);

  // Auto-detect screenshots on all authenticated /app/* screens
  useEffect(() => {
    if (!hydrated || !routeVariant) return;

    const triggerScreenshotPrompt = () => {
      const now = Date.now();
      if (
        !shouldTriggerScreenshotPopup({
          isModalOpen: openRef.current,
          isPromptOpen: promptOpenRef.current,
          nowMs: now,
          lastTriggeredMs: lastAutoTriggerRef.current,
        })
      ) {
        return;
      }
      lastAutoTriggerRef.current = now;
      setVariant(routeVariant);
      setPromptOpen(true);
      scheduleAutoDismiss();
    };

    const isTouchOrMobileViewport = () =>
      window.innerWidth < 1024 ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isScreenshotKeyEvent(e)) {
        triggerScreenshotPrompt();
      } else if (e.key === 'Escape' && promptOpenRef.current) {
        dismissPrompt();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (isScreenshotKeyEvent(e)) {
        triggerScreenshotPrompt();
      }
    };

    const handleBlur = () => {
      if (!isTouchOrMobileViewport()) return;
      blurTimestampRef.current = Date.now();
    };

    const handleFocus = () => {
      if (!isTouchOrMobileViewport()) return;
      const startedAt = blurTimestampRef.current;
      blurTimestampRef.current = null;
      if (!startedAt) return;
      if (isScreenshotBounce(Date.now() - startedAt, 'blur-focus')) {
        triggerScreenshotPrompt();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        hiddenTimestampRef.current = Date.now();
      } else if (document.visibilityState === 'visible') {
        const startedAt = hiddenTimestampRef.current;
        hiddenTimestampRef.current = null;
        if (!startedAt) return;
        if (isTouchOrMobileViewport() && isScreenshotBounce(Date.now() - startedAt, 'visibility')) {
          triggerScreenshotPrompt();
        }
      }
    };

    const handleCustomDetected = () => {
      triggerScreenshotPrompt();
    };

    const tgWebApp = (window as unknown as { Telegram?: { WebApp?: TelegramWebAppLike } })
      .Telegram?.WebApp;
    tgWebApp?.onEvent?.('screenshotTaken', triggerScreenshotPrompt);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    window.addEventListener(SCREENSHOT_DETECTED_EVENT, handleCustomDetected);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      tgWebApp?.offEvent?.('screenshotTaken', triggerScreenshotPrompt);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener(SCREENSHOT_DETECTED_EVENT, handleCustomDetected);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearDismissTimer();
    };
  }, [hydrated, routeVariant, scheduleAutoDismiss, dismissPrompt, clearDismissTimer]);

  if (!hydrated) return null;

  const isDark = appTheme === 'dark';
  const activeRouteVariant = routeVariant ?? variant;

  return (
    <>
      <AnimatePresence>
        {promptOpen ? (
          <motion.aside
            role="dialog"
            aria-label="Screenshot detected — share card options"
            data-testid="screenshot-share-prompt"
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onMouseEnter={clearDismissTimer}
            onMouseLeave={scheduleAutoDismiss}
            className="fixed inset-x-3 bottom-[max(90px,calc(env(safe-area-inset-bottom,16px)+78px))] md:inset-x-auto md:right-6 md:bottom-6 z-[115] mx-auto w-auto max-w-[390px] md:w-[372px]"
          >
            <div
              className={cn(
                'overflow-hidden rounded-[24px] border p-4 backdrop-blur-xl',
                isDark
                  ? 'border-white/12 bg-[#0D0F19]/96 text-white shadow-[0_24px_60px_rgba(0,0,0,0.72)]'
                  : 'border-[#E2DCF0] bg-white/96 text-[#15121F] shadow-[0_22px_54px_rgba(32,16,74,0.20)]',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={cn(
                      'flex size-9 shrink-0 items-center justify-center rounded-xl',
                      isDark
                        ? 'bg-[#7A12F5]/24 text-[#C9A6FF] ring-1 ring-[#A855F7]/30'
                        : 'bg-[#7A12F5]/12 text-[#7A12F5] ring-1 ring-[#7A12F5]/20',
                    )}
                  >
                    <Camera className="size-4.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-extrabold tracking-tight leading-tight">
                      Screenshot detected
                    </p>
                    <p
                      className={cn(
                        'mt-0.5 text-[11.5px] font-medium truncate',
                        isDark ? 'text-white/60' : 'text-[#6B6482]',
                      )}
                    >
                      Share a clean OKNexus card instead
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={dismissPrompt}
                  aria-label="Dismiss screenshot share options"
                  data-testid="screenshot-share-dismiss"
                  className={cn(
                    'flex size-7.5 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer',
                    isDark
                      ? 'border-white/10 bg-white/[0.06] text-white/70 hover:bg-white/12 hover:text-white'
                      : 'border-[#E2DCF0] bg-[#F7F5FC] text-[#6B6482] hover:bg-[#EFEBF8] hover:text-[#15121F]',
                  )}
                >
                  <X className="size-3.5" />
                </button>
              </div>

              <div className="mt-3.5 grid grid-cols-3 gap-2">
                {CARD_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const isRecommended = activeRouteVariant === opt.variant;
                  return (
                    <button
                      key={opt.variant}
                      type="button"
                      onClick={() => openCardFromPrompt(opt.variant)}
                      data-testid={`screenshot-option-${opt.variant}`}
                      className={cn(
                        'group flex flex-col items-start rounded-2xl border p-2.5 text-left transition-all duration-150 active:scale-[0.97] cursor-pointer',
                        isRecommended
                          ? isDark
                            ? 'border-[#A855F7]/55 bg-[#7A12F5]/20 text-white shadow-[0_6px_18px_rgba(122,18,245,0.22)]'
                            : 'border-[#7A12F5]/45 bg-[#7A12F5]/8 text-[#15121F] shadow-[0_4px_14px_rgba(122,18,245,0.12)]'
                          : isDark
                            ? 'border-white/10 bg-white/[0.04] text-white hover:border-white/25 hover:bg-white/[0.09]'
                            : 'border-[#E7E2F2] bg-[#FAF9FD] text-[#15121F] hover:border-[#7A12F5]/35 hover:bg-[#F4F0FD]',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-7 items-center justify-center rounded-lg transition-transform group-hover:scale-105',
                          isRecommended
                            ? 'bg-[#7A12F5] text-white'
                            : isDark
                              ? 'bg-white/10 text-white/80'
                              : 'bg-white text-[#7A12F5] ring-1 ring-[#E7E2F2]',
                        )}
                      >
                        <Icon className="size-3.5" />
                      </span>
                      <span className="mt-2 text-[12px] font-extrabold leading-tight">
                        {opt.label}
                      </span>
                      <span
                        className={cn(
                          'mt-0.5 text-[10px] font-medium leading-tight line-clamp-1',
                          isDark ? 'text-white/55' : 'text-[#6B6482]',
                        )}
                      >
                        {opt.caption}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => openCardFromPrompt(activeRouteVariant)}
                data-testid="screenshot-open-share-card-btn"
                className="group mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7A12F5] to-[#6528F7] px-4 text-xs font-extrabold text-white shadow-[0_8px_20px_rgba(122,18,245,0.34)] hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
              >
                <ShareGlyph className="size-3.5" />
                <span>Open share card</span>
              </button>
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>

      <ShareCardModal
        open={open}
        initialVariant={variant}
        triggerSource={source}
        initialOverride={override}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
