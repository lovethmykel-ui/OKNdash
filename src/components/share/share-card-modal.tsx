'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Link2,
  Moon,
  Share2,
  Sun,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useTheme } from '@/components/layout/area-theme';
import { useMe } from '@/lib/hooks/use-me';
import { useClaimEligibility } from '@/lib/hooks/use-claim';
import { useReferral } from '@/lib/hooks/use-referral';
import { useStreak } from '@/lib/hooks/use-rewards';
import { useHydrated } from '@/lib/hooks/use-hydrated';
import {
  OKNEXUS_WHITE_LOGO_PATH,
  SHARE_CARD_TIMEFRAMES,
  SHARE_CARD_VARIANTS,
  buildChartSvgPaths,
  buildShareCardModel,
  buildSocialSharePayload,
  renderShareCardToBlob,
  type ShareCardOverride,
  type ShareCardTimeframe,
  type ShareCardUnit,
  type ShareCardUserInput,
  type ShareCardVariant,
} from '@/lib/share-card';
import { cn } from '@/lib/utils';

export const OPEN_SHARE_CARD_EVENT = 'okn:open-share-card';

export interface OpenShareCardDetail {
  variant?: ShareCardVariant;
  source?: 'button' | 'screenshot';
  override?: ShareCardOverride | null;
}

/**
 * Dispatches a global event to open the share card modal on any supported page.
 */
export function openShareCard(
  variant?: ShareCardVariant,
  source: 'button' | 'screenshot' = 'button',
  override?: ShareCardOverride | null,
) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<OpenShareCardDetail>(OPEN_SHARE_CARD_EVENT, {
      detail: { variant, source, override: override ?? null },
    }),
  );
}

interface ShareCardModalProps {
  open: boolean;
  initialVariant: ShareCardVariant;
  triggerSource: 'button' | 'screenshot';
  initialOverride?: ShareCardOverride | null;
  onClose: () => void;
}

const TAB_LABELS: Record<ShareCardVariant, string> = {
  portfolio: 'Your portfolio',
  referrals: 'Referrals',
  profile: 'Profile',
};

function XLogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function TelegramLogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M21.426 3.553a1.25 1.25 0 0 0-1.335-.18L2.697 10.67c-.953.4-.907 1.766.071 2.1l4.385 1.503 1.685 5.293c.262.823 1.326 1.045 1.894.396l2.49-2.847 4.442 3.25c.723.529 1.75.144 1.944-.73l2.927-13.21a1.25 1.25 0 0 0-.109-2.872Zm-4.088 4.478-7.292 6.578a.6.6 0 0 0-.185.324l-.357 2.52-.978-3.073a.6.6 0 0 1 .26-.692l8.215-5.158c.32-.2.652.177.337.501Z" />
    </svg>
  );
}

export function ShareCardModal({
  open,
  initialVariant,
  triggerSource,
  initialOverride = null,
  onClose,
}: ShareCardModalProps) {
  const hydrated = useHydrated();
  const prefersReducedMotion = useReducedMotion();
  const reduceMotion = hydrated && Boolean(prefersReducedMotion);
  const gradientId = useId();
  const { theme: appTheme } = useTheme();

  const me = useMe();
  const eligibility = useClaimEligibility();
  const referral = useReferral();
  const streak = useStreak();

  const [variant, setVariant] = useState<ShareCardVariant>(initialVariant);
  const [override, setOverride] = useState<ShareCardOverride | null>(initialOverride);
  const [timeframe, setTimeframe] = useState<ShareCardTimeframe>('24h');
  const [unit, setUnit] = useState<ShareCardUnit>('usd');
  const [showRefCode, setShowRefCode] = useState(true);
  const [envTheme, setEnvTheme] = useState<'light' | 'dark'>(appTheme);
  const [busyAction, setBusyAction] = useState<'share' | 'copy' | 'save' | 'x' | 'telegram' | null>(null);
  const [copiedImage, setCopiedImage] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const preparedCardRef = useRef<{ key: string; blob: Blob; file: File } | null>(null);

  // Sync active tab, custom override, and environment theme whenever modal opens or app theme changes
  useEffect(() => {
    if (open) {
      setVariant(initialVariant);
      setOverride(initialOverride ?? null);
      setEnvTheme(appTheme);
    }
  }, [open, initialVariant, initialOverride, appTheme]);

  // Escape key closes modal + lock body scroll while open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const userInput = useMemo<ShareCardUserInput>(() => {
    const rawUser = me.data;
    const fullName = [rawUser?.firstName, rawUser?.lastName].filter(Boolean).join(' ').trim();
    const displayName = fullName || rawUser?.username || 'OKN Member';
    const handle = rawUser?.username
      ? `@${rawUser.username}`
      : fullName
        ? fullName.toLowerCase().replace(/\s+/g, '')
        : '@okn_member';
    const parts = displayName.split(/\s+/).filter(Boolean);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
        : displayName.slice(0, 2).toUpperCase();

    return {
      displayName,
      handle,
      avatarUrl: rawUser?.photoUrl ?? null,
      initials: initials || 'OK',
      referralCode: referral.data?.code ?? 'ref_dev',
      portfolioUsd: 1428.5,
      referralUsd: 142.5,
      okPoints: eligibility.data?.points ?? 135,
      streakDays: streak.data?.currentStreak ?? 6,
      inviteCount: referral.data?.recent?.length || 14,
      tierLabel: 'Tier 2',
    };
  }, [me.data, eligibility.data?.points, referral.data?.code, referral.data?.recent?.length, streak.data?.currentStreak]);

  const model = useMemo(
    () => buildShareCardModel(userInput, variant, timeframe, unit, override),
    [userInput, variant, timeframe, unit, override],
  );

  const chartSvg = useMemo(
    () => buildChartSvgPaths(model.series, 280, 132, 14, 16),
    [model.series],
  );

  const shareOrigin =
    hydrated && typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://okn.network';

  const socialPayload = useMemo(
    () =>
      buildSocialSharePayload({
        origin: shareOrigin,
        user: userInput,
        model,
        showRefCode,
      }),
    [shareOrigin, userInput, model, showRefCode],
  );

  const cardRenderKey = `${variant}:${timeframe}:${unit}:${showRefCode ? '1' : '0'}:${model.headlineValue}:${model.deltaLabel}:${model.badgeLabel}:${userInput.handle}:${userInput.referralCode}`;

  // Proactively pre-render the card PNG while the modal is open so tapping
  // Post on X, Telegram, or Share invokes navigator.share({ files }) within
  // the browser's synchronous user-gesture window (critical on iOS Safari/Chrome).
  useEffect(() => {
    if (!open || !hydrated) return;
    let cancelled = false;
    void renderShareCardToBlob({ user: userInput, model, showRefCode })
      .then((blob) => {
        if (cancelled) return;
        const file = new File([blob], socialPayload.filename, { type: 'image/png' });
        preparedCardRef.current = { key: cardRenderKey, blob, file };
      })
      .catch(() => {
        // Fallback render will run on demand when user taps an action
      });
    return () => {
      cancelled = true;
    };
  }, [open, hydrated, cardRenderKey, userInput, model, showRefCode, socialPayload.filename]);

  const getPreparedCardAsset = async (): Promise<{ blob: Blob; file: File }> => {
    const cached = preparedCardRef.current;
    if (cached && cached.key === cardRenderKey) {
      return { blob: cached.blob, file: cached.file };
    }
    const blob = await renderShareCardToBlob({ user: userInput, model, showRefCode });
    const file = new File([blob], socialPayload.filename, { type: 'image/png' });
    preparedCardRef.current = { key: cardRenderKey, blob, file };
    return { blob, file };
  };

  const openExternalIntent = (href: string) => {
    const link = document.createElement('a');
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const downloadBlob = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = socialPayload.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const writeImageAndTextToClipboard = async (
    blob: Blob,
    captionText: string,
  ): Promise<'both' | 'image' | 'none'> => {
    if (
      typeof navigator === 'undefined' ||
      typeof navigator.clipboard?.write !== 'function' ||
      typeof window.ClipboardItem === 'undefined'
    ) {
      return 'none';
    }
    try {
      await navigator.clipboard.write([
        new window.ClipboardItem({
          'image/png': blob,
          'text/plain': new Blob([captionText], { type: 'text/plain' }),
        }),
      ]);
      return 'both';
    } catch {
      try {
        await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
        return 'image';
      } catch {
        return 'none';
      }
    }
  };

  const tryNativeFileShare = async (
    file: File,
    captionText: string,
  ): Promise<'shared' | 'cancelled' | 'unsupported'> => {
    if (
      typeof navigator === 'undefined' ||
      typeof navigator.share !== 'function' ||
      typeof navigator.canShare !== 'function' ||
      !navigator.canShare({ files: [file] })
    ) {
      return 'unsupported';
    }
    try {
      await navigator.share({
        title: socialPayload.title,
        text: captionText,
        files: [file],
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      return 'unsupported';
    }
  };

  const handleSaveImage = async () => {
    setBusyAction('save');
    try {
      const { blob } = await getPreparedCardAsset();
      downloadBlob(blob);
      toast.success('Share card saved as PNG');
    } catch {
      toast.error('Unable to export share card');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyImage = async () => {
    setBusyAction('copy');
    try {
      const { blob } = await getPreparedCardAsset();
      const copiedMode = await writeImageAndTextToClipboard(blob, socialPayload.fullCaption);
      if (copiedMode === 'both') {
        setCopiedImage(true);
        toast.success('Card image & caption copied to clipboard');
        window.setTimeout(() => setCopiedImage(false), 2000);
        return;
      }
      if (copiedMode === 'image') {
        setCopiedImage(true);
        toast.success('Card image copied to clipboard');
        window.setTimeout(() => setCopiedImage(false), 2000);
        return;
      }

      downloadBlob(blob);
      setCopiedImage(true);
      toast.success('Card PNG downloaded for sharing');
      window.setTimeout(() => setCopiedImage(false), 2000);
    } catch {
      toast.error('Unable to copy card image');
    } finally {
      setBusyAction(null);
    }
  };

  const handleNativeShare = async () => {
    setBusyAction('share');
    try {
      const { blob, file } = await getPreparedCardAsset();
      const nativeOutcome = await tryNativeFileShare(file, socialPayload.fullCaption);
      if (nativeOutcome === 'shared') {
        toast.success('Share card & caption shared');
        return;
      }
      if (nativeOutcome === 'cancelled') {
        return;
      }

      // Desktop / iframe fallback: attach PNG image + caption text together
      const copiedMode = await writeImageAndTextToClipboard(blob, socialPayload.fullCaption);
      if (copiedMode === 'both') {
        toast.success('Card image & caption copied — paste into any social post');
        return;
      }
      if (copiedMode === 'image') {
        toast.success('Card image copied — paste into your social post');
        return;
      }

      downloadBlob(blob);
      try {
        await navigator.clipboard.writeText(socialPayload.fullCaption);
        toast.success('Card PNG saved & caption copied for sharing');
      } catch {
        toast.success('Card PNG downloaded for sharing');
      }
    } catch {
      await handleCopyShareLink();
    } finally {
      setBusyAction(null);
    }
  };

  const handlePlatformShare = async (platform: 'x' | 'telegram') => {
    setBusyAction(platform);
    const label = platform === 'x' ? 'X' : 'Telegram';
    const caption = platform === 'x' ? socialPayload.xCaption : socialPayload.telegramCaption;
    const intentUrl = platform === 'x' ? socialPayload.xShareUrl : socialPayload.telegramShareUrl;

    try {
      const { blob, file } = await getPreparedCardAsset();

      // Mobile / Web Share Level 2: hand the actual PNG image file + caption text
      // directly into the OS share sheet so X or Telegram receives the card photo + text.
      const nativeOutcome = await tryNativeFileShare(file, caption);
      if (nativeOutcome === 'shared') {
        toast.success(`Card image & text shared to ${label}`);
        return;
      }
      if (nativeOutcome === 'cancelled') {
        return;
      }

      // Desktop / browsers without file-share support: copy or download the PNG first
      // while the tab still has focus, then open X / Telegram with the rich OG-image URL.
      const copiedMode = await writeImageAndTextToClipboard(blob, caption);
      if (copiedMode !== 'none') {
        toast.success(`Card image copied — paste in ${label} to attach PNG`);
      } else {
        downloadBlob(blob);
        toast.success(`Card PNG downloaded — attach in ${label}`);
      }
      openExternalIntent(intentUrl);
    } catch {
      openExternalIntent(intentUrl);
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(socialPayload.fullCaption);
      setCopiedLink(true);
      toast.success('Caption & shareable card link copied');
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.info('Share text ready');
    }
  };

  const accentStroke = model.isPositive ? '#18E074' : '#FF5A5F';
  const isDarkEnv = envTheme === 'dark';

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="OKN Share Card"
          data-testid="share-card-modal"
          data-env-theme={envTheme}
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.18 }}
          className={cn(
            'fixed inset-0 z-[120] flex flex-col justify-between px-4 pt-[max(16px,env(safe-area-inset-top,16px))] pb-[max(24px,env(safe-area-inset-bottom,24px))] backdrop-blur-xl overflow-y-auto',
            isDarkEnv
              ? 'bg-[#05060D]/96 text-white'
              : 'bg-[#F4F2FA]/96 text-[#15121F]',
          )}
        >
          {/* Subtle Ambient Studio Glow Behind the Dark Card */}
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none fixed inset-0 -z-10',
              isDarkEnv
                ? 'bg-[radial-gradient(620px_380px_at_50%_38%,rgba(122,18,245,0.22),transparent_70%)]'
                : 'bg-[radial-gradient(640px_400px_at_50%_38%,rgba(122,18,245,0.12),transparent_70%)]',
            )}
          />

          {/* Top Bar: Capture indicator + Environment Light/Dark toggle + Close button */}
          <div className="mx-auto flex w-full max-w-[390px] items-center justify-between gap-2">
            <span
              className={cn(
                'text-[11px] font-semibold tracking-wide',
                isDarkEnv ? 'text-white/50' : 'text-[#6B6482]',
              )}
            >
              {triggerSource === 'screenshot' ? 'Screenshot card ready' : 'Shareable snapshot'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="share-env-theme-toggle"
                onClick={() => setEnvTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                aria-label={isDarkEnv ? 'Switch backdrop to light mode' : 'Switch backdrop to dark mode'}
                className={cn(
                  'inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[11px] font-bold cursor-pointer whitespace-nowrap active:scale-95 transition-transform',
                  isDarkEnv
                    ? 'border-white/12 bg-white/[0.06] text-white/85 hover:bg-white/12 hover:text-white'
                    : 'border-[#E2DCF0] bg-white text-[#15121F] shadow-[0_2px_8px_rgba(21,18,31,0.06)] hover:bg-[#FAF8FF]',
                )}
              >
                {isDarkEnv ? (
                  <>
                    <Sun className="size-3.5 text-amber-300" />
                    <span>Light</span>
                  </>
                ) : (
                  <>
                    <Moon className="size-3.5 text-[#7A12F5]" />
                    <span>Dark</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close share card"
                className={cn(
                  'flex size-9 items-center justify-center rounded-full border cursor-pointer active:scale-95 transition-transform',
                  isDarkEnv
                    ? 'border-white/12 bg-white/[0.06] text-white/80 hover:bg-white/12 hover:text-white'
                    : 'border-[#E2DCF0] bg-white text-[#4A4460] shadow-[0_2px_8px_rgba(21,18,31,0.06)] hover:bg-[#FAF8FF] hover:text-[#15121F]',
                )}
              >
                <X className="size-4.5" />
              </button>
            </div>
          </div>

          {/* Center Stack: Tabs + Always-Dark Framed Card + Controls + Upgraded Share Deck */}
          <div className="mx-auto my-auto flex w-full max-w-[376px] flex-col items-center py-3">
            {/* Horizontal Category Tabs */}
            <div
              role="tablist"
              aria-label="Share card view"
              className="mb-4 flex items-center justify-center gap-6"
            >
              {SHARE_CARD_VARIANTS.map((key) => {
                const active = variant === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setVariant(key);
                      setOverride(null);
                    }}
                    className={cn(
                      'relative pb-1.5 text-[15px] font-bold tracking-tight cursor-pointer whitespace-nowrap',
                      isDarkEnv
                        ? active
                          ? 'text-white'
                          : 'text-white/45 hover:text-white/80'
                        : active
                          ? 'text-[#15121F]'
                          : 'text-[#6B6482] hover:text-[#15121F]',
                    )}
                  >
                    {TAB_LABELS[key]}
                    {active ? (
                      <span
                        className={cn(
                          'absolute inset-x-0 bottom-0 h-[2.5px] rounded-full',
                          isDarkEnv
                            ? 'bg-gradient-to-r from-[#A855F7] to-[#38BDF8]'
                            : 'bg-[#7A12F5]',
                        )}
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Framed Share Card — Permanently Dark Obsidian in Both Environments */}
            <motion.div
              key={`${variant}-${timeframe}-${unit}-${override?.badgeLabel ?? 'default'}`}
              initial={reduceMotion ? false : { opacity: 0.9, y: 6, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className={cn(
                'w-full rounded-[24px] bg-gradient-to-br from-[#7A12F5] via-[#5B3DF5] to-[#2563EB] p-[4px]',
                isDarkEnv
                  ? 'shadow-[0_28px_68px_rgba(0,0,0,0.72)]'
                  : 'shadow-[0_24px_54px_rgba(32,16,74,0.24)]',
              )}
            >
              {/* Inner Dark Surface */}
              <div className="relative overflow-hidden rounded-[20px] bg-[#090B12] px-5 pt-5 pb-4 border border-white/[0.06]">
                {/* Subtle White OKNexus Background Watermark */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={OKNEXUS_WHITE_LOGO_PATH}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none select-none absolute right-2 top-24 size-28 object-contain opacity-[0.045]"
                />

                {/* User Identity Row + Top-Right OKNexus White Logo */}
                <div className="relative z-10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#7A12F5] to-[#09B4FF] text-sm font-extrabold text-white ring-1 ring-white/15">
                      {userInput.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={userInput.avatarUrl}
                          alt={userInput.displayName}
                          referrerPolicy="no-referrer"
                          className="size-full object-cover"
                        />
                      ) : (
                        <span>{userInput.initials}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[16px] font-bold tracking-tight text-white leading-snug">
                        {userInput.handle}
                      </div>
                      <span className="mt-0.5 inline-block rounded-[6px] bg-[#7A12F5]/22 px-2 py-0.5 text-[11px] font-semibold text-[#C4A6FF]">
                        {model.badgeLabel}
                      </span>
                    </div>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={OKNEXUS_WHITE_LOGO_PATH}
                    alt="OKNexus"
                    data-testid="share-card-header-logo"
                    referrerPolicy="no-referrer"
                    className="size-6 shrink-0 object-contain opacity-90"
                  />
                </div>

                {/* Primary Figure + Delta */}
                <div className="relative z-10 mt-4">
                  <div
                    data-testid="share-card-headline"
                    className="text-[32px] sm:text-[34px] font-extrabold tracking-tight text-white leading-none tabular-nums"
                  >
                    {model.headlineValue}
                  </div>
                  <div className="mt-2 flex items-baseline gap-2 text-[14px] font-bold tabular-nums">
                    <span className={model.isPositive ? 'text-[#18E074]' : 'text-[#FF5A5F]'}>
                      {model.deltaLabel}
                    </span>
                    <span className="text-white/45 font-medium">{model.timeframeLabel}</span>
                  </div>
                </div>

                {/* Quiet 3-Metric Telemetry Row */}
                <div className="relative z-10 mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-3">
                  {model.subMetrics.map((item) => (
                    <div key={item.label} className="min-w-0">
                      <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/40 truncate">
                        {item.label}
                      </div>
                      <div className="mt-0.5 text-[13px] font-bold text-white/90 tabular-nums truncate">
                        {item.value}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Minimal Performance Chart */}
                <div className="relative z-10 mt-4">
                  <div className="relative h-[138px] w-full">
                    <svg
                      viewBox="0 0 280 132"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                      className="h-full w-full overflow-visible pr-12"
                    >
                      <defs>
                        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={accentStroke} stopOpacity="0.26" />
                          <stop offset="100%" stopColor="#090B12" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <line
                        x1="0"
                        y1="14"
                        x2="280"
                        y2="14"
                        stroke="rgba(255,255,255,0.06)"
                        strokeWidth="1"
                      />
                      <line
                        x1="0"
                        y1="116"
                        x2="280"
                        y2="116"
                        stroke="rgba(255,255,255,0.06)"
                        strokeWidth="1"
                      />
                      <path d={chartSvg.areaPath} fill={`url(#${gradientId})`} />
                      <path
                        d={chartSvg.linePath}
                        fill="none"
                        stroke={accentStroke}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>

                    {/* Right-aligned Y Bounds */}
                    <span className="pointer-events-none absolute top-2 right-0 text-[10.5px] font-medium text-white/40 tabular-nums">
                      {model.yMaxLabel}
                    </span>
                    <span className="pointer-events-none absolute bottom-3 right-0 text-[10.5px] font-medium text-white/40 tabular-nums">
                      {model.yMinLabel}
                    </span>
                  </div>

                  {/* X-Axis Timestamps */}
                  <div className="mt-1 flex items-center justify-between text-[10.5px] font-medium text-white/38 tabular-nums">
                    <span>{model.xLabels[0]}</span>
                    <span>{model.xLabels[1]}</span>
                    <span>{model.xLabels[2]}</span>
                  </div>
                </div>
              </div>

              {/* Integrated Brand Footer Bar inside Gradient Frame — OKNexus White Logo Lockup */}
              <div className="flex items-center justify-between px-4 py-3 text-white">
                <div className="flex items-center gap-2.5 select-none">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={OKNEXUS_WHITE_LOGO_PATH}
                    alt="OKNexus"
                    data-testid="share-card-footer-logo"
                    referrerPolicy="no-referrer"
                    className="size-7 shrink-0 object-contain"
                  />
                  <div className="leading-none">
                    <div className="text-[19px] font-black tracking-tight text-white">
                      OKNexus
                    </div>
                    <div className="mt-0.5 text-[9px] font-bold tracking-[0.14em] text-white/80 uppercase">
                      $OKN ECOSYSTEM
                    </div>
                  </div>
                </div>
                {showRefCode ? (
                  <div className="text-right leading-tight">
                    <div className="text-[10.5px] font-medium text-white/80">
                      Earn bonus with code
                    </div>
                    <div
                      data-testid="share-card-ref-code"
                      className="mt-0.5 font-mono text-[14px] font-extrabold tracking-tight text-white"
                    >
                      {userInput.referralCode}
                    </div>
                  </div>
                ) : (
                  <div className="text-[12.5px] font-semibold text-white/85">okn.network</div>
                )}
              </div>
            </motion.div>

            {/* Compact Segmented Controls Row (24h/7d/30d | $/% | Ref code) */}
            <div className="mt-4 flex w-full flex-wrap items-center justify-center gap-2">
              {/* Timeframe Segment */}
              <div
                className={cn(
                  'inline-flex items-center rounded-full border p-1',
                  isDarkEnv
                    ? 'border-white/10 bg-white/[0.05]'
                    : 'border-[#E2DCF0] bg-white shadow-[0_2px_8px_rgba(21,18,31,0.05)]',
                )}
              >
                {SHARE_CARD_TIMEFRAMES.map((tf) => {
                  const active = timeframe === tf;
                  return (
                    <button
                      key={tf}
                      type="button"
                      onClick={() => setTimeframe(tf)}
                      className={cn(
                        'min-h-[30px] rounded-full px-3 text-xs font-bold cursor-pointer',
                        isDarkEnv
                          ? active
                            ? 'bg-white text-[#090B12] shadow-2xs'
                            : 'text-white/55 hover:text-white/90'
                          : active
                            ? 'bg-[#15121F] text-white shadow-2xs'
                            : 'text-[#6B6482] hover:text-[#15121F]',
                      )}
                    >
                      {tf}
                    </button>
                  );
                })}
              </div>

              {/* Unit Toggle ($ | %) */}
              <div
                className={cn(
                  'inline-flex items-center rounded-full border p-1',
                  isDarkEnv
                    ? 'border-white/10 bg-white/[0.05]'
                    : 'border-[#E2DCF0] bg-white shadow-[0_2px_8px_rgba(21,18,31,0.05)]',
                )}
              >
                {(['usd', 'pct'] as const).map((mode) => {
                  const active = unit === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      aria-label={mode === 'usd' ? 'Show dollar amount' : 'Show percentage'}
                      onClick={() => setUnit(mode)}
                      className={cn(
                        'min-h-[30px] min-w-[32px] rounded-full px-2.5 text-xs font-bold cursor-pointer',
                        isDarkEnv
                          ? active
                            ? 'bg-white text-[#090B12] shadow-2xs'
                            : 'text-white/55 hover:text-white/90'
                          : active
                            ? 'bg-[#15121F] text-white shadow-2xs'
                            : 'text-[#6B6482] hover:text-[#15121F]',
                      )}
                    >
                      {mode === 'usd' ? '$' : '%'}
                    </button>
                  );
                })}
              </div>

              {/* Ref Code Visibility Toggle */}
              <button
                type="button"
                onClick={() => setShowRefCode((prev) => !prev)}
                aria-pressed={showRefCode}
                className={cn(
                  'inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold cursor-pointer whitespace-nowrap active:scale-[0.98] transition-transform',
                  isDarkEnv
                    ? showRefCode
                      ? 'border-[#A855F7]/40 bg-[#7A12F5]/20 text-white'
                      : 'border-white/10 bg-white/[0.04] text-white/50 hover:text-white/85'
                    : showRefCode
                      ? 'border-[#7A12F5]/30 bg-[#7A12F5]/10 text-[#6812D6]'
                      : 'border-[#E2DCF0] bg-white text-[#6B6482] hover:text-[#15121F]',
                )}
              >
                {showRefCode ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                <span>Ref code</span>
              </button>
            </div>

            {/* Upgraded Share Action Deck */}
            <div className="mt-4 w-full space-y-2.5">
              {/* Row 1: Primary Brand Share Buttons (Official X & Telegram Marks) */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-testid="share-post-x-link"
                  data-share-url={socialPayload.xShareUrl}
                  aria-label="Share card image and text on X"
                  disabled={busyAction !== null}
                  onClick={() => void handlePlatformShare('x')}
                  className={cn(
                    'group relative inline-flex h-12 items-center justify-between rounded-2xl px-4 text-[13px] font-extrabold tracking-tight transition-transform duration-150 active:scale-[0.98] cursor-pointer disabled:opacity-50 whitespace-nowrap',
                    isDarkEnv
                      ? 'bg-white text-[#090B12] shadow-[0_10px_24px_rgba(255,255,255,0.14)] ring-1 ring-white/25 hover:bg-white/92'
                      : 'bg-[#0E1016] text-white shadow-[0_10px_24px_rgba(14,16,22,0.22)] ring-1 ring-black/10 hover:bg-[#1B1E2A]',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        'flex size-7 items-center justify-center rounded-lg',
                        isDarkEnv ? 'bg-[#090B12]/10 text-[#090B12]' : 'bg-white/12 text-white',
                      )}
                    >
                      <XLogoMark className="size-3.5" />
                    </span>
                    <span>Post on X</span>
                  </span>
                  <ArrowUpRight className="size-4 opacity-55 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>

                <button
                  type="button"
                  data-testid="share-telegram-link"
                  data-share-url={socialPayload.telegramShareUrl}
                  aria-label="Share card image and text on Telegram"
                  disabled={busyAction !== null}
                  onClick={() => void handlePlatformShare('telegram')}
                  className="group relative inline-flex h-12 items-center justify-between rounded-2xl bg-gradient-to-r from-[#26A5E4] to-[#1A8CD8] px-4 text-[13px] font-extrabold tracking-tight text-white shadow-[0_10px_24px_rgba(34,158,217,0.34)] ring-1 ring-[#72CEFA]/35 transition-transform duration-150 hover:brightness-110 active:scale-[0.98] cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-white/18 text-white">
                      <TelegramLogoMark className="size-4" />
                    </span>
                    <span>Telegram</span>
                  </span>
                  <ArrowUpRight className="size-4 opacity-75 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
              </div>

              {/* Row 2: Precision Tactile Utility Action Tiles */}
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  data-testid="share-native-btn"
                  aria-label="Share card image and text"
                  onClick={() => void handleNativeShare()}
                  disabled={busyAction !== null}
                  className={cn(
                    'group flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-1.5 py-2.5 transition-transform duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-50',
                    isDarkEnv
                      ? 'border-white/10 bg-white/[0.06] text-white hover:border-[#A855F7]/40 hover:bg-white/[0.11]'
                      : 'border-[#E2DCF0] bg-white text-[#15121F] shadow-[0_4px_12px_rgba(21,18,31,0.05)] hover:border-[#7A12F5]/40 hover:bg-[#FAF8FF]',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-8 items-center justify-center rounded-xl transition-transform group-hover:scale-105',
                      isDarkEnv
                        ? 'bg-[#7A12F5]/22 text-[#C4A6FF]'
                        : 'bg-[#7A12F5]/12 text-[#7A12F5]',
                    )}
                  >
                    <Share2 className="size-4" />
                  </span>
                  <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">
                    Share
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="share-copy-image-btn"
                  onClick={() => void handleCopyImage()}
                  disabled={busyAction !== null}
                  className={cn(
                    'group flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-1.5 py-2.5 transition-transform duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-50',
                    isDarkEnv
                      ? 'border-white/10 bg-white/[0.06] text-white hover:border-indigo-400/40 hover:bg-white/[0.11]'
                      : 'border-[#E2DCF0] bg-white text-[#15121F] shadow-[0_4px_12px_rgba(21,18,31,0.05)] hover:border-indigo-500/40 hover:bg-[#FAF8FF]',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-8 items-center justify-center rounded-xl transition-transform group-hover:scale-105',
                      copiedImage
                        ? 'bg-emerald-500/20 text-emerald-500 dark:text-[#34D399]'
                        : isDarkEnv
                          ? 'bg-indigo-500/22 text-indigo-300'
                          : 'bg-indigo-500/12 text-indigo-600',
                    )}
                  >
                    {copiedImage ? <Check className="size-4" /> : <Copy className="size-4" />}
                  </span>
                  <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">
                    {copiedImage ? 'Copied' : 'Copy Card'}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="share-save-image-btn"
                  onClick={() => void handleSaveImage()}
                  disabled={busyAction !== null}
                  className={cn(
                    'group flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-1.5 py-2.5 transition-transform duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-50',
                    isDarkEnv
                      ? 'border-white/10 bg-white/[0.06] text-white hover:border-emerald-400/40 hover:bg-white/[0.11]'
                      : 'border-[#E2DCF0] bg-white text-[#15121F] shadow-[0_4px_12px_rgba(21,18,31,0.05)] hover:border-emerald-500/40 hover:bg-[#FAF8FF]',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-8 items-center justify-center rounded-xl transition-transform group-hover:scale-105',
                      isDarkEnv
                        ? 'bg-emerald-500/20 text-[#34D399]'
                        : 'bg-emerald-500/12 text-emerald-600',
                    )}
                  >
                    <Download className="size-4" />
                  </span>
                  <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">
                    Save PNG
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="share-copy-link-btn"
                  onClick={() => void handleCopyShareLink()}
                  className={cn(
                    'group flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-1.5 py-2.5 transition-transform duration-150 active:scale-[0.97] cursor-pointer',
                    isDarkEnv
                      ? 'border-white/10 bg-white/[0.06] text-white hover:border-sky-400/40 hover:bg-white/[0.11]'
                      : 'border-[#E2DCF0] bg-white text-[#15121F] shadow-[0_4px_12px_rgba(21,18,31,0.05)] hover:border-sky-500/40 hover:bg-[#FAF8FF]',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-8 items-center justify-center rounded-xl transition-transform group-hover:scale-105',
                      copiedLink
                        ? 'bg-emerald-500/20 text-emerald-500 dark:text-[#34D399]'
                        : isDarkEnv
                          ? 'bg-sky-500/20 text-[#38BDF8]'
                          : 'bg-sky-500/12 text-sky-600',
                    )}
                  >
                    {copiedLink ? <Check className="size-4" /> : <Link2 className="size-4" />}
                  </span>
                  <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">
                    {copiedLink ? 'Copied' : 'Copy Link'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div aria-hidden="true" className="h-2 shrink-0" />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
