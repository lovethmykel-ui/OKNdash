'use client';

/**
 * /app/ambassador-lounge — Dedicated OKNexus Top Ambassador Lounge.
 *
 * Designed with the Home mobile hero card pattern (sticks flush from top bar on mobile,
 * zero dead space, nested frosted-glass profit card) and full Light + Dark Mode support.
 */
import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDownToLine,
  ArrowRight,
  Check,
  Clock,
  Copy,
  Download,
  Film,
  Lock,
  Share2,
  Trophy,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { Link } from '@/i18n/navigation';
import { useMe } from '@/lib/hooks/use-me';
import { useHydrated } from '@/lib/hooks/use-hydrated';
import { OknWatermark } from '@/components/ui/okn-watermark';
import { openShareCard } from '@/components/share/share-card-modal';
import { AmbassadorVerifiedBadge } from '@/components/ambassador/verified-badge';
import {
  AMBASSADOR_MARKETING_ASSETS,
  AMBASSADOR_TIER_CATALOG,
  buildSmoothChartGeometry,
  calculateNextMilestone,
  calculateVestingSummary,
  formatCompactOkn,
  formatUsd,
  getAmbassadorChartSeries,
  type AmbassadorChartWindow,
  type CreativeCategory,
} from '@/lib/ambassador';
import {
  openAmbassadorModal,
  requestStablecoinWithdrawal,
  useAmbassadorState,
} from '@/lib/ambassador-store';
import { cn } from '@/lib/utils';

const CHANNEL_ATTRIBUTION = [
  { channel: 'X (Twitter)', code: '𝕏', color: '#7A12F5', sales: 48200, buyers: 27, sharePct: 39 },
  { channel: 'Telegram', code: 'TG', color: '#0EA5E9', sales: 36900, buyers: 21, sharePct: 30 },
  { channel: 'YouTube', code: 'YT', color: '#EF4444', sales: 21400, buyers: 11, sharePct: 17 },
  { channel: 'Discord', code: 'DC', color: '#6366F1', sales: 11800, buyers: 6, sharePct: 9 },
  { channel: 'WhatsApp', code: 'WA', color: '#22C55E', sales: 6300, buyers: 3, sharePct: 5 },
];

const MEDIA_TABS: { key: CreativeCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'flyers', label: 'Flyers' },
  { key: 'videos', label: 'Videos' },
  { key: 'banners', label: 'Banners' },
  { key: 'brand', label: 'Logos' },
];

export default function AmbassadorLoungePage() {
  const hydrated = useHydrated();
  const { data: meData } = useMe();
  const ambassador = useAmbassadorState();

  const [chartWindow, setChartWindow] = useState<AmbassadorChartWindow>('7d');
  const [activePointIdx, setActivePointIdx] = useState<number | null>(null);
  const [mediaFilter, setMediaFilter] = useState<CreativeCategory>('all');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCaptionId, setCopiedCaptionId] = useState<string | null>(null);

  // Withdrawal form state
  const [withdrawAsset, setWithdrawAsset] = useState<'USDT' | 'USDC' | 'BNB'>('USDT');
  const [withdrawAmount, setWithdrawAmount] = useState('500');
  const [withdrawWallet, setWithdrawWallet] = useState(
    '0xAb3F4c2D9e8a1B7C6d5E4f3A2b1C0d9E8f7A6B5c',
  );
  const [withdrawError, setWithdrawError] = useState<string | null>(null);

  const isApproved = hydrated && ambassador.status === 'approved';
  const isPending = hydrated && ambassador.status === 'pending';

  const user = hydrated ? meData?.user : null;
  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.username ||
    'Dan Evans';
  const handle = user?.username ? `@${user.username}` : '@okndev';
  const referralLink = `https://oknexus.io/join?amb=${user?.username ?? 'okndev'}`;

  const perf = ambassador.performance;
  const tierMeta = AMBASSADOR_TIER_CATALOG[perf.tier];

  const vesting = useMemo(
    () =>
      calculateVestingSummary(
        perf.oknAllocated,
        perf.oknVestedMonthsElapsed,
        perf.oknCliffMonths,
        perf.oknVestingTotalMonths,
      ),
    [
      perf.oknAllocated,
      perf.oknVestedMonthsElapsed,
      perf.oknCliffMonths,
      perf.oknVestingTotalMonths,
    ],
  );

  const milestone = useMemo(
    () => calculateNextMilestone(perf.totalSalesGeneratedUsd),
    [perf.totalSalesGeneratedUsd],
  );

  const filteredCreatives = useMemo(
    () =>
      mediaFilter === 'all'
        ? AMBASSADOR_MARKETING_ASSETS
        : AMBASSADOR_MARKETING_ASSETS.filter((item) => item.category === mediaFilter),
    [mediaFilter],
  );

  const activeSeries = useMemo(
    () => getAmbassadorChartSeries(chartWindow, perf.commissionRatePct),
    [chartWindow, perf.commissionRatePct],
  );
  const maxSeriesVolume = useMemo(
    () => Math.max(...activeSeries.map((d) => d.volumeUsd), 1),
    [activeSeries],
  );
  const resolvedIdx =
    activePointIdx !== null && activeSeries[activePointIdx]
      ? activePointIdx
      : activeSeries.length - 1;
  const selectedPoint = activeSeries[resolvedIdx];

  const copyReferralLink = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
    } catch {
      // fallback toast still confirms action
    }
    setCopiedLink(true);
    toast.success('Ambassador tracking link copied!');
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const copyCreativeCaption = async (id: string, template: string) => {
    const resolved = template.replace('{LINK}', referralLink);
    try {
      await navigator.clipboard.writeText(resolved);
    } catch {
      // ignore clipboard restrictions
    }
    setCopiedCaptionId(id);
    toast.success('Promo caption with your ambassador link copied!');
    window.setTimeout(() => setCopiedCaptionId(null), 1800);
  };

  const handleShareAmbassadorCard = () => {
    openShareCard('referrals', 'button', {
      badgeLabel: tierMeta.label,
      headlineValue: formatUsd(perf.totalCashEarnedUsd),
      deltaLabel: `${perf.commissionRatePct}% Cash · ${formatCompactOkn(perf.oknAllocated)}`,
      subMetrics: [
        {
          label: 'Sales Volume',
          value: formatUsd(perf.totalSalesGeneratedUsd, { compact: true }),
        },
        { label: 'Buyers', value: `${perf.verifiedBuyers} verified`, tone: 'emerald' },
        {
          label: '$OKN Vested',
          value: formatCompactOkn(vesting.unlockedOkn),
          tone: 'purple',
        },
      ],
      shareSummary: `Verified ${tierMeta.label} at @OKNexus (${handle}) — ${formatUsd(perf.totalCashEarnedUsd)} earned + ${formatCompactOkn(perf.oknAllocated)} allocated!`,
    });
  };

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError(null);
    const res = requestStablecoinWithdrawal({
      amountUsd: Number(withdrawAmount),
      asset: withdrawAsset,
      wallet: withdrawWallet,
    });
    if (!res.ok) {
      setWithdrawError(res.error ?? 'Unable to schedule withdrawal.');
      return;
    }
    toast.success(
      `Scheduled ${formatUsd(Number(withdrawAmount))} in ${withdrawAsset} for Monday stablecoin payout.`,
    );
    setWithdrawAmount('');
  };

  // Gated view if user navigates directly before admin approval
  if (hydrated && !isApproved) {
    return (
      <div className="space-y-4">
        <div className="relative overflow-hidden -mx-3.5 sm:-mx-5 -mt-5 md:mx-0 md:mt-0 rounded-none rounded-b-[28px] md:rounded-[28px] bg-gradient-to-br from-[#7A12F5] via-[#660CD9] to-[#4A00A8] p-5 pt-5 md:p-7 text-white shadow-xl">
          <OknWatermark variant="hero" size="lg" />
          <div className="relative z-10 flex flex-col items-center text-center space-y-3 py-2">
            <div className="flex size-12 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-white">
              {isPending ? <Clock className="size-6" /> : <Lock className="size-6" />}
            </div>
            <div className="space-y-1 max-w-md">
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                {isPending
                  ? 'Ambassador Lounge Unlocks Upon Approval'
                  : 'Exclusive to Approved Top Ambassadors'}
              </h1>
              <p className="text-xs text-[#E4D3FF] leading-relaxed">
                {isPending
                  ? 'Your application is pending admin review. Once approved, you receive the Purple Verification Checkmark and full access to payouts and creatives.'
                  : 'Apply to earn up to 20% cash commissions, weekly stablecoin withdrawals, and performance-based $OKN token allocations.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => openAmbassadorModal('apply')}
                data-testid="lounge-locked-apply-btn"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-xs font-extrabold text-[#4A00A8] shadow-md hover:bg-purple-50 transition-all cursor-pointer"
              >
                <span>{isPending ? 'View Application Status' : 'Become an Ambassador'}</span>
                <ArrowRight className="size-3.5" />
              </button>
              <Link
                href="/app/leaderboard"
                className="inline-flex h-10 items-center rounded-full border border-white/25 bg-white/12 px-4 text-xs font-extrabold text-white hover:bg-white/20 transition-colors"
              >
                View Leaderboard
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Compute deterministic SVG coordinates for our custom dual-curve area chart
  const chartWidth = 560;
  const chartHeight = 190;
  const padX = 24;
  const padTop = 18;
  const padBottom = 26;
  const innerW = chartWidth - padX * 2;
  const innerH = chartHeight - padTop - padBottom;
  const baselineY = padTop + innerH;

  const volumePoints = activeSeries.map((pt, i) => {
    const x =
      activeSeries.length > 1
        ? padX + (i / (activeSeries.length - 1)) * innerW
        : padX + innerW / 2;
    const y = padTop + innerH - (pt.volumeUsd / maxSeriesVolume) * innerH;
    return { x, y, ...pt };
  });

  const commissionPoints = activeSeries.map((pt, i) => {
    const x =
      activeSeries.length > 1
        ? padX + (i / (activeSeries.length - 1)) * innerW
        : padX + innerW / 2;
    const y = padTop + innerH - ((pt.totalCommissionUsd * 3.2) / maxSeriesVolume) * innerH;
    return { x, y, ...pt };
  });

  const volumeGeometry = buildSmoothChartGeometry(volumePoints, baselineY, 24);
  const commissionGeometry = buildSmoothChartGeometry(commissionPoints, baselineY, 24);

  return (
    <div className="space-y-4 md:space-y-5 pb-14" data-testid="ambassador-lounge-page">
      {/* =====================================================================
          1. HOME-STYLE MOBILE TOP HERO CARD (STICKS FLUSH FROM TOP BAR, ZERO DEAD SPACE)
         ===================================================================== */}
      <div className="relative overflow-hidden -mx-3.5 sm:-mx-5 -mt-5 md:mx-0 md:mt-0 rounded-none rounded-b-[28px] md:rounded-[28px] bg-gradient-to-br from-[#7A12F5] via-[#660CD9] to-[#4A00A8] p-4 pt-4 md:p-6 text-white shadow-xl">
        <OknWatermark variant="hero" size="lg" />

        {/* Top Row: Avatar + Name/Tier on Left, Compact Share Pill on Right */}
        <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-10 sm:size-11 shrink-0 overflow-hidden rounded-full border-2 border-white/25 bg-white/10 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/ambassador-kit/avatars/user.jpg"
                alt={displayName}
                referrerPolicy="no-referrer"
                className="size-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                  {displayName}
                </h1>
                <AmbassadorVerifiedBadge size="xs" />
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#E4D3FF] whitespace-nowrap">
                <span>{tierMeta.shortLabel} Tier</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#4EEDB2] font-extrabold tabular-nums">
                  {perf.commissionRatePct}% Cash
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleShareAmbassadorCard}
              className="inline-flex h-7 items-center justify-center gap-1 rounded-full bg-white/18 px-2.5 text-[11px] font-extrabold text-white ring-1 ring-inset ring-white/25 hover:bg-white/25 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <Share2 className="size-3 shrink-0" />
              <span>Share</span>
            </button>
          </div>
        </div>

        {/* Nested Frosted Glass Profit & Tracking Card (Exact Home Portfolio Pattern) */}
        <div
          aria-label="Ambassador reward transparency"
          className="relative z-10 rounded-[20px] border border-white/15 bg-black/25 p-3.5 sm:p-4 backdrop-blur-md flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#E6D7FF]/85">
                Total Cash Earned
              </div>
              <div className="num text-2xl sm:text-3xl font-extrabold text-white leading-tight mt-0.5 tabular-nums">
                {formatUsd(perf.totalCashEarnedUsd)}
              </div>
            </div>

            <div className="flex flex-col items-end gap-1">
              <span
                data-testid="lounge-available-withdraw"
                className="rounded-xl border border-[#2FBD8E]/40 bg-[#2FBD8E]/20 px-2.5 py-1 text-xs font-extrabold text-[#4EEDB2] whitespace-nowrap tabular-nums"
              >
                {formatUsd(perf.availableToWithdrawUsd)} ready
              </span>
              <span className="text-[11px] font-semibold text-[#E9DAFF]/85 tabular-nums">
                Pending: {formatUsd(perf.pendingVerificationUsd)}
              </span>
            </div>
          </div>

          <div className="h-[1px] bg-white/12" />

          {/* Compact 3-Metric Key Profit Row */}
          <div className="grid grid-cols-3 gap-2 text-left">
            <div className="rounded-xl bg-white/[0.08] px-2.5 py-2">
              <div className="text-[10px] font-semibold text-[#E9DAFF]/80">Sales Volume</div>
              <div className="num text-xs sm:text-sm font-extrabold text-white mt-0.5 tabular-nums">
                {formatUsd(perf.totalSalesGeneratedUsd, { compact: true })}
              </div>
              <div className="text-[10px] text-[#E9DAFF]/70 tabular-nums">
                {perf.verifiedBuyers} buyers
              </div>
            </div>

            <div className="rounded-xl bg-white/[0.08] px-2.5 py-2">
              <div className="text-[10px] font-semibold text-[#E9DAFF]/80">$OKN Allocated</div>
              <div className="num text-xs sm:text-sm font-extrabold text-white mt-0.5 tabular-nums">
                {perf.oknAllocated.toLocaleString('en-US')}
              </div>
              <div className="text-[10px] text-[#E9DAFF]/70 tabular-nums">
                {vesting.progressPct}% vested
              </div>
            </div>

            <div className="rounded-xl bg-white/[0.08] px-2.5 py-2">
              <div className="text-[10px] font-semibold text-[#E9DAFF]/80">
                Next Tier ({milestone.progressPct}%)
              </div>
              <div className="num text-xs sm:text-sm font-extrabold text-[#4EEDB2] mt-0.5 tabular-nums truncate">
                {milestone.isMaxTier
                  ? 'Max Tier'
                  : `${formatUsd(milestone.remainingUsd, { compact: true })} left`}
              </div>
              <div className="text-[10px] text-[#E9DAFF]/70 truncate">
                +{formatCompactOkn(milestone.bonusOkn)}
              </div>
            </div>
          </div>

          {/* Compact Single-Row Referral Tracking Link Bar */}
          <div className="flex items-center justify-between rounded-xl bg-white/[0.08] px-3 py-2 gap-2">
            <input
              type="text"
              readOnly
              value={referralLink}
              aria-label="Your verified ambassador tracking link"
              className="min-w-0 flex-1 bg-transparent font-mono text-xs font-semibold text-white/95 outline-none select-all truncate"
            />
            <button
              type="button"
              onClick={() => void copyReferralLink()}
              className="inline-flex h-7 items-center gap-1 rounded-full bg-white px-3 text-[11px] font-extrabold text-[#4A00A8] hover:bg-purple-50 active:scale-95 transition-all shrink-0 cursor-pointer"
            >
              {copiedLink ? (
                <Check className="size-3 text-[#10B981]" />
              ) : (
                <Copy className="size-3" />
              )}
              <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* =====================================================================
          2. THEME-ADAPTIVE PERFORMANCE CHARTS (LIGHT & DARK MODE)
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Interactive Dual-Curve SVG Area Chart with Custom Floating Breakdown Tooltip */}
        <div className="lg:col-span-7 rounded-[24px] border border-[var(--line)] bg-[var(--s1)] p-4 sm:p-5 text-[var(--tx)] shadow-sm space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[var(--tx)]">
                Cash Commissions &amp; Sales Volume
              </h2>
              <p className="mt-0.5 text-xs text-[var(--mut)]">
                Hover or tap any point to inspect exact date, volume &amp; commission split
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--s2)] p-1">
              {(['7d', '30d', '90d'] as const).map((win) => (
                <button
                  key={win}
                  type="button"
                  data-testid={`earnings-window-${win}`}
                  onClick={() => {
                    setChartWindow(win);
                    setActivePointIdx(null);
                  }}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-extrabold uppercase transition-colors cursor-pointer',
                    chartWindow === win
                      ? 'bg-[#7A12F5] text-white shadow-sm'
                      : 'text-[var(--mut)] hover:text-[var(--tx)]',
                  )}
                >
                  {win}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Tooltip Card Showing Exact Date, Volume, and Commission Breakdown */}
          <div
            data-testid="earnings-chart-tooltip"
            role="status"
            aria-live="polite"
            className="rounded-2xl border border-[var(--line)] bg-[var(--s2)]/90 p-3 sm:p-3.5 shadow-sm transition-all"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <span className="inline-flex size-2 rounded-full bg-[#7A12F5]" />
                <span
                  data-testid="tooltip-exact-date"
                  className="text-xs sm:text-sm font-extrabold text-[var(--tx)]"
                >
                  {selectedPoint.exactDate}
                </span>
              </div>
              <span className="rounded-lg bg-[#7A12F5]/12 px-2 py-0.5 text-[11px] font-extrabold text-[#7A12F5] tabular-nums">
                {selectedPoint.buyers} verified buyers · {formatUsd(selectedPoint.avgOrderUsd)} avg
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--mut)]">
                  <span className="size-2 rounded-full bg-[#10B981]" />
                  <span>Sales Volume</span>
                </div>
                <div
                  data-testid="tooltip-sales-volume"
                  className="mt-0.5 text-sm font-extrabold tabular-nums text-[#10B981]"
                >
                  {formatUsd(selectedPoint.volumeUsd)}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--mut)]">
                  <span className="size-2 rounded-full bg-[#7A12F5]" />
                  <span>Total Cash ({selectedPoint.commissionRatePct}%)</span>
                </div>
                <div
                  data-testid="tooltip-total-commission"
                  className="mt-0.5 text-sm font-extrabold tabular-nums text-[#7A12F5]"
                >
                  {formatUsd(selectedPoint.totalCommissionUsd)}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold text-[var(--mut)]">
                  Base ({selectedPoint.baseRatePct}%) + Tier (+{selectedPoint.tierBoostRatePct}%)
                </div>
                <div
                  data-testid="tooltip-commission-breakdown"
                  className="mt-0.5 font-extrabold tabular-nums text-[var(--tx)]"
                >
                  {formatUsd(selectedPoint.baseCommissionUsd)} +{' '}
                  <span className="text-[#10B981]">
                    {formatUsd(selectedPoint.tierBoostCommissionUsd)}
                  </span>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold text-[var(--mut)]">$OKN Accrual</div>
                <div
                  data-testid="tooltip-okn-bonus"
                  className="mt-0.5 font-extrabold tabular-nums text-[var(--tx)]"
                >
                  +{selectedPoint.oknMilestoneBonus.toLocaleString('en-US')} $OKN
                </div>
              </div>
            </div>
          </div>

          <div className="relative w-full pt-1">
            {/* Floating Pointer Callout Badge anchored horizontally over the active node */}
            <div className="relative h-6 w-full mb-0.5 pointer-events-none">
              <div
                style={{ left: `${selectedPoint.xPct}%` }}
                className={cn(
                  'absolute top-0 inline-flex items-center gap-1.5 rounded-full border border-[#7A12F5]/35 bg-[var(--s1)] px-2.5 py-0.5 text-[11px] font-extrabold text-[var(--tx)] shadow-sm transition-all duration-150 whitespace-nowrap',
                  selectedPoint.tooltipAlign === 'left'
                    ? 'translate-x-0'
                    : selectedPoint.tooltipAlign === 'right'
                      ? '-translate-x-full'
                      : '-translate-x-1/2',
                )}
              >
                <span className="text-[var(--mut)]">{selectedPoint.label}:</span>
                <span className="text-[#10B981] tabular-nums">
                  {formatUsd(selectedPoint.volumeUsd, { compact: true })}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#7A12F5] tabular-nums">
                  {formatUsd(selectedPoint.totalCommissionUsd)}
                </span>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="recharts-surface h-[195px] w-full overflow-visible select-none"
              role="img"
              aria-label="Cash commissions and sales volume trend chart"
            >
              <defs>
                <linearGradient id="oknVolGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="oknCommGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7A12F5" stopOpacity="0.38" />
                  <stop offset="100%" stopColor="#7A12F5" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines */}
              {[0, 0.33, 0.66, 1].map((ratio, idx) => {
                const y = padTop + ratio * innerH;
                return (
                  <line
                    key={idx}
                    x1={padX}
                    y1={y}
                    x2={chartWidth - padX}
                    y2={y}
                    stroke="var(--line)"
                    strokeDasharray="4 4"
                  />
                );
              })}

              {/* Sales Volume Emerald Area + Smooth Animated Line */}
              <motion.path
                initial={false}
                animate={{ d: volumeGeometry.areaPath }}
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                d={volumeGeometry.areaPath}
                fill="url(#oknVolGrad)"
              />
              <motion.path
                initial={false}
                animate={{ d: volumeGeometry.linePath }}
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                d={volumeGeometry.linePath}
                data-testid="earnings-chart-volume-line"
                fill="none"
                stroke="#10B981"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Cash Commission Violet Area + Smooth Animated Line */}
              <motion.path
                initial={false}
                animate={{ d: commissionGeometry.areaPath }}
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                d={commissionGeometry.areaPath}
                fill="url(#oknCommGrad)"
              />
              <motion.path
                initial={false}
                animate={{ d: commissionGeometry.linePath }}
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                d={commissionGeometry.linePath}
                data-testid="earnings-chart-commission-line"
                fill="none"
                stroke="#7A12F5"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Interactive Full-Column Hit Targets, Smoothly Animated Data Nodes & X-Axis Labels */}
              {volumePoints.map((pt, i) => {
                const commPt = commissionPoints[i];
                const isSelected = resolvedIdx === i;
                const colStep =
                  volumePoints.length > 1 ? innerW / (volumePoints.length - 1) : innerW;
                const hitX = Math.max(0, pt.x - colStep / 2);
                return (
                  <g
                    key={`pt-${i}`}
                    data-testid={`earnings-chart-point-${i}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${pt.exactDate}: ${formatUsd(pt.volumeUsd)} sales volume, ${formatUsd(pt.totalCommissionUsd)} cash commission`}
                    className="cursor-pointer outline-none"
                    onMouseEnter={() => setActivePointIdx(i)}
                    onClick={() => setActivePointIdx(i)}
                    onTouchStart={() => setActivePointIdx(i)}
                    onFocus={() => setActivePointIdx(i)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        setActivePointIdx(Math.max(0, i - 1));
                      } else if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        setActivePointIdx(Math.min(volumePoints.length - 1, i + 1));
                      } else if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActivePointIdx(i);
                      }
                    }}
                  >
                    {/* Wide invisible touch/hover slice so users can hover or tap anywhere in the column */}
                    <rect
                      x={hitX}
                      y={0}
                      width={colStep}
                      height={chartHeight}
                      fill="transparent"
                    />
                    {isSelected ? (
                      <motion.line
                        initial={false}
                        animate={{ x1: pt.x, x2: pt.x }}
                        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                        x1={pt.x}
                        y1={padTop}
                        x2={pt.x}
                        y2={padTop + innerH}
                        stroke="rgba(122,18,245,0.45)"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                      />
                    ) : null}
                    <motion.circle
                      initial={false}
                      animate={{
                        cx: pt.x,
                        cy: pt.y,
                        r: isSelected ? 5.5 : 3.5,
                      }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 5.5 : 3.5}
                      fill="var(--s1)"
                      stroke="#10B981"
                      strokeWidth="2.5"
                    />
                    {commPt ? (
                      <motion.circle
                        initial={false}
                        animate={{
                          cx: commPt.x,
                          cy: commPt.y,
                          r: isSelected ? 6 : 4,
                        }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        cx={commPt.x}
                        cy={commPt.y}
                        r={isSelected ? 6 : 4}
                        fill="#7A12F5"
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                    ) : null}
                    <text
                      x={pt.x}
                      y={chartHeight - 4}
                      textAnchor="middle"
                      fill={isSelected ? 'var(--tx)' : 'var(--mut)'}
                      fontSize="11"
                      fontWeight={isSelected ? '800' : '600'}
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Channel Attribution Breakdown */}
        <div className="lg:col-span-5 rounded-[24px] border border-[var(--line)] bg-[var(--s1)] p-4 sm:p-5 text-[var(--tx)] shadow-sm flex flex-col justify-between space-y-3.5">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-[var(--tx)]">
              Sales by Channel
            </h2>
            <p className="mt-0.5 text-xs text-[var(--mut)]">
              Verified presale volume across linked channels
            </p>
          </div>

          <div className="space-y-3 my-auto">
            {CHANNEL_ATTRIBUTION.map((item) => (
              <div key={item.channel} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="flex size-5 items-center justify-center rounded-md text-[10px] font-black text-white"
                      style={{ backgroundColor: item.color }}
                    >
                      {item.code}
                    </span>
                    <span className="font-bold text-[var(--tx)]">{item.channel}</span>
                    <span className="text-[var(--mut)] tabular-nums">· {item.buyers}</span>
                  </div>
                  <span className="font-extrabold tabular-nums text-[var(--tx)]">
                    {formatUsd(item.sales)}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--s2)]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${item.sharePct}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* =====================================================================
          3. WEEKLY STABLECOIN WITHDRAWALS & PAYOUT LEDGER
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Request Withdrawal Form */}
        <form
          onSubmit={handleWithdrawSubmit}
          className="lg:col-span-5 rounded-[24px] border border-[var(--line)] bg-[var(--s1)] p-4 sm:p-5 text-[var(--tx)] shadow-sm space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[var(--tx)]">
                Weekly Stablecoin Withdrawal
              </h2>
              <p className="text-xs text-[var(--mut)]">
                Monday payouts directly to your BEP-20 wallet
              </p>
            </div>
            <Wallet className="size-5 text-[#7A12F5] shrink-0" />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['USDT', 'USDC', 'BNB'] as const).map((asset) => (
              <button
                key={asset}
                type="button"
                onClick={() => setWithdrawAsset(asset)}
                className={cn(
                  'h-9 rounded-xl border text-xs font-extrabold transition-colors cursor-pointer',
                  withdrawAsset === asset
                    ? 'border-[#7A12F5] bg-[#7A12F5] text-white'
                    : 'border-[var(--line)] bg-[var(--s2)] text-[var(--mut)] hover:text-[var(--tx)]',
                )}
              >
                {asset}
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="amb-withdraw-amount" className="font-bold text-[var(--tx)]">
                Amount (USD)
              </label>
              <button
                type="button"
                onClick={() => setWithdrawAmount(String(perf.availableToWithdrawUsd))}
                className="font-extrabold text-[#7A12F5] hover:underline cursor-pointer tabular-nums"
              >
                Max: {formatUsd(perf.availableToWithdrawUsd)}
              </button>
            </div>
            <input
              id="amb-withdraw-amount"
              type="number"
              step="0.01"
              min="50"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              placeholder="500.00"
              className="h-10 w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3.5 text-sm font-bold tabular-nums text-[var(--tx)] outline-none focus:border-[#7A12F5]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="amb-withdraw-wallet" className="block text-xs font-bold text-[var(--tx)]">
              Payout Wallet (BEP-20)
            </label>
            <input
              id="amb-withdraw-wallet"
              type="text"
              value={withdrawWallet}
              onChange={(e) => setWithdrawWallet(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3.5 font-mono text-xs text-[var(--tx)] outline-none focus:border-[#7A12F5]"
            />
          </div>

          {withdrawError ? (
            <p className="text-xs font-semibold text-rose-500">{withdrawError}</p>
          ) : null}

          <button
            type="submit"
            data-testid="lounge-request-withdraw-btn"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7A12F5] to-[#8C38F7] px-4 text-xs font-extrabold text-white shadow-sm hover:brightness-110 transition-all cursor-pointer"
          >
            <ArrowDownToLine className="size-4" />
            <span>Request {withdrawAsset} Payout</span>
          </button>
        </form>

        {/* Payout History Ledger */}
        <div className="lg:col-span-7 rounded-[24px] border border-[var(--line)] bg-[var(--s1)] p-4 sm:p-5 text-[var(--tx)] shadow-sm space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[var(--tx)]">
                Payout &amp; Vesting Ledger
              </h2>
              <p className="text-xs text-[var(--mut)]">
                Settled: {formatUsd(perf.withdrawnToDateUsd)} · Unlocked:{' '}
                {vesting.unlockedOkn.toLocaleString('en-US')} $OKN
              </p>
            </div>
            <Link
              href="/app/leaderboard"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#7A12F5] hover:underline shrink-0"
            >
              <Trophy className="size-3.5" />
              <span>Rankings</span>
            </Link>
          </div>

          <div className="divide-y divide-[var(--line)]">
            {ambassador.withdrawals.map((wd) => (
              <div
                key={wd.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 text-xs sm:text-sm"
              >
                <div className="min-w-0">
                  <div className="font-extrabold text-[var(--tx)] tabular-nums">
                    {formatUsd(wd.amountUsd)} · {wd.asset}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--mut)] font-mono truncate">
                    {wd.wallet} ·{' '}
                    {new Date(wd.requestedAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      timeZone: 'UTC',
                    })}
                  </div>
                </div>
                <span
                  className={cn(
                    'text-xs font-extrabold shrink-0',
                    wd.status === 'paid' ? 'text-[#10B981]' : 'text-[#F59E0B]',
                  )}
                >
                  {wd.status === 'paid' ? 'Paid' : 'Scheduled · Mon'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* =====================================================================
          4. OFFICIAL OKNEXUS MARKETING MEDIA KIT & CREATIVE DOWNLOADS
         ===================================================================== */}
      <div
        role="region"
        aria-label="Marketing Creatives and Media Downloads"
        className="rounded-[24px] border border-[var(--line)] bg-[var(--s1)] p-4 sm:p-5 text-[var(--tx)] shadow-sm space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-[var(--tx)]">
              Marketing Media Kit
            </h2>
            <p className="text-xs text-[var(--mut)]">
              Official OKNexus flyers, short-form videos, banners, and logos
            </p>
          </div>

          {/* Interactive Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar rounded-xl border border-[var(--line)] bg-[var(--s2)] p-1">
            {MEDIA_TABS.map((tab) => {
              const active = mediaFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setMediaFilter(tab.key)}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0',
                    active
                      ? 'bg-[#7A12F5] text-white'
                      : 'text-[var(--mut)] hover:text-[var(--tx)]',
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Creatives Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredCreatives.map((asset) => {
            const isLogo = asset.category === 'brand';
            return (
              <article
                key={asset.id}
                data-testid={`media-asset-${asset.id}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--s2)] transition-all hover:border-[#7A12F5]/50"
              >
                {/* Visual Preview Frame */}
                <div className="relative h-44 w-full overflow-hidden bg-[#12131A] flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={asset.previewSrc}
                    alt={asset.title}
                    referrerPolicy="no-referrer"
                    className={cn(
                      'transition-transform duration-300 group-hover:scale-[1.03]',
                      isLogo
                        ? 'size-24 object-contain drop-shadow-[0_6px_22px_rgba(122,18,245,0.4)]'
                        : 'size-full object-cover',
                    )}
                  />
                  {!isLogo ? (
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25" />
                  ) : null}

                  {asset.isVideoPack ? (
                    <div className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                      <Film className="size-3 text-[#C4B5FD]" />
                      <span>{asset.durationLabel}</span>
                    </div>
                  ) : null}
                </div>

                {/* Metadata + Actions */}
                <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5">
                  <div>
                    <h3 className="text-xs sm:text-sm font-extrabold text-[var(--tx)] leading-snug">
                      {asset.title}
                    </h3>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] font-medium text-[var(--mut)]">
                      <span>{asset.formatLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{asset.dimensions}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={asset.downloadSrc}
                      download={asset.downloadFilename}
                      onClick={() => toast.success(`Downloading ${asset.downloadFilename}`)}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#7A12F5] px-3 text-xs font-extrabold text-white hover:bg-[#8C38F7] transition-all whitespace-nowrap"
                    >
                      <Download className="size-3.5" />
                      <span>Download</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => void copyCreativeCaption(asset.id, asset.captionTemplate)}
                      className="inline-flex h-8 items-center justify-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--s1)] px-2.5 text-xs font-bold text-[var(--tx)] hover:bg-[var(--s2)] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {copiedCaptionId === asset.id ? (
                        <>
                          <Check className="size-3.5 text-[#10B981]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="size-3.5" />
                          <span>Caption</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
