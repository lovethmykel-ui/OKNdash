'use client';

/**
 * /app/leaderboard — OKNexus Top Ambassador Leaderboard.
 *
 * Designed with the Home mobile top hero card style (sticks flush from top bar on mobile,
 * nested frosted-glass "Your rank" card, segmented category switcher underneath,
 * zero Follow buttons, and full Light & Dark Mode support).
 */
import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Share2,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { useMe } from '@/lib/hooks/use-me';
import { useHydrated } from '@/lib/hooks/use-hydrated';
import { OknWatermark } from '@/components/ui/okn-watermark';
import { openShareCard } from '@/components/share/share-card-modal';
import { AmbassadorVerifiedBadge } from '@/components/ambassador/verified-badge';
import {
  AMBASSADOR_TIER_CATALOG,
  FOUNDING_SLOTS_FILLED,
  FOUNDING_SLOTS_TOTAL,
  formatCompactOkn,
  formatUsd,
  getFilteredLeaderboard,
  type AmbassadorTier,
  type LeaderboardTab,
  type LeaderboardTimeframe,
} from '@/lib/ambassador';
import {
  openAmbassadorModal,
  useAmbassadorState,
} from '@/lib/ambassador-store';
import { cn } from '@/lib/utils';

const TABS: { key: LeaderboardTab; label: string }[] = [
  { key: 'cash', label: 'Top Cash' },
  { key: 'okn', label: '$OKN Earned' },
  { key: 'volume', label: 'Volume' },
];

const TIMEFRAMES: { key: LeaderboardTimeframe; label: string }[] = [
  { key: '24h', label: '24h' },
  { key: '7d', label: '7d' },
  { key: '30d', label: '30d' },
  { key: 'all', label: 'All' },
];

const TIER_FILTER_CYCLE: (AmbassadorTier | 'all')[] = ['all', 'founding', 'apex', 'elite'];

const CHANNEL_BADGE_STYLE: Record<string, { bg: string; label: string }> = {
  X: { bg: 'bg-[#141722] text-white', label: '𝕏' },
  TG: { bg: 'bg-[#0284C7] text-white', label: 'TG' },
  YT: { bg: 'bg-[#DC2626] text-white', label: 'YT' },
  DC: { bg: 'bg-[#4F46E5] text-white', label: 'DC' },
  WA: { bg: 'bg-[#16A34A] text-white', label: 'WA' },
};

export default function LeaderboardPage() {
  const hydrated = useHydrated();
  const { data: meData } = useMe();
  const ambassador = useAmbassadorState();

  const [activeTab, setActiveTab] = useState<LeaderboardTab>('cash');
  const [timeframe, setTimeframe] = useState<LeaderboardTimeframe>('all');
  const [tierFilter, setTierFilter] = useState<AmbassadorTier | 'all'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const rankedRows = useMemo(
    () =>
      getFilteredLeaderboard(ambassador.leaderboard, {
        tab: activeTab,
        timeframe,
        tierFilter,
      }),
    [ambassador.leaderboard, activeTab, timeframe, tierFilter],
  );

  const myRankedRow = useMemo(
    () => rankedRows.find((r) => r.isCurrentUser) ?? null,
    [rankedRows],
  );

  const user = hydrated ? meData?.user : null;
  const userDisplayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.username ||
    'Dan Evans';

  const isApproved = hydrated && ambassador.status === 'approved';
  const isPending = hydrated && ambassador.status === 'pending';

  const cycleTierFilter = () => {
    const idx = TIER_FILTER_CYCLE.indexOf(tierFilter);
    setTierFilter(TIER_FILTER_CYCLE[(idx + 1) % TIER_FILTER_CYCLE.length]);
  };

  const openSlots = Math.max(0, FOUNDING_SLOTS_TOTAL - FOUNDING_SLOTS_FILLED);

  const handleShareRank = () => {
    const earned = isApproved
      ? formatUsd(ambassador.performance.totalCashEarnedUsd)
      : '$0.00';
    const rankLabel = myRankedRow ? `#${myRankedRow.rank}` : 'Applicant';
    openShareCard('referrals', 'button', {
      badgeLabel: 'OKNexus Top Ambassador',
      headlineValue: isApproved ? earned : 'Top Ambassador',
      deltaLabel: isApproved
        ? `Rank ${rankLabel} · ${ambassador.performance.commissionRatePct}% Cash + ${formatCompactOkn(ambassador.performance.oknAllocated)}`
        : 'Up to 20% Cash + $OKN Token Allocation',
      subMetrics: [
        { label: 'Program Rank', value: rankLabel, tone: 'purple' },
        {
          label: 'Cash Rate',
          value: isApproved ? `${ambassador.performance.commissionRatePct}%` : 'Up to 20%',
          tone: 'emerald',
        },
        {
          label: '$OKN Pool',
          value: isApproved
            ? formatCompactOkn(ambassador.performance.oknAllocated)
            : 'Performance Based',
        },
      ],
      shareSummary: isApproved
        ? `Ranked ${rankLabel} on the OKNexus Top Ambassador Leaderboard (${earned} earned + ${formatCompactOkn(ambassador.performance.oknAllocated)}). Join $OKN with me!`
        : 'Checking out the OKNexus Top Ambassador Program — up to 20% cash commissions + $OKN token allocations!',
    });
  };

  return (
    <div className="space-y-4 md:space-y-5 pb-14">
      {/* =====================================================================
          1. HOME-STYLE MOBILE TOP PURPLE HERO CARD (STICKS FLUSH FROM TOP BAR)
         ===================================================================== */}
      <div
        role="region"
        aria-label="Ambassador Leaderboard Hero"
        className="relative overflow-hidden -mx-3.5 sm:-mx-5 -mt-5 md:mx-0 md:mt-0 rounded-none rounded-b-[28px] md:rounded-[28px] bg-gradient-to-br from-[#7A12F5] via-[#660CD9] to-[#4A00A8] p-4 pt-4 md:p-6 text-white shadow-xl"
      >
        <OknWatermark variant="hero" size="lg" />

        {/* Header Row: Title & Subtitle on Left, Compact Admin & Apply CTAs on Right */}
        <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#E4D3FF] whitespace-nowrap">
              <span>Top Ambassadors</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#4EEDB2] font-extrabold">{openSlots} slots left</span>
            </div>
            <h1 className="text-base sm:text-2xl font-extrabold tracking-tight text-white truncate">
              Ambassador Leaderboard
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => openAmbassadorModal('admin')}
              data-testid="leaderboard-admin-review-btn"
              className="inline-flex h-7 sm:h-8 items-center justify-center rounded-full bg-white/15 px-2.5 text-[11px] font-extrabold text-white ring-1 ring-inset ring-white/20 hover:bg-white/25 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              Admin
            </button>

            {isApproved ? (
              <Link
                href="/app/ambassador-lounge"
                data-testid="leaderboard-open-lounge-btn"
                className="inline-flex h-7 sm:h-8 items-center gap-1 rounded-full bg-white px-3 text-[11px] font-extrabold text-[#4A00A8] shadow-sm hover:bg-purple-50 transition-all whitespace-nowrap"
              >
                <span>Lounge</span>
                <ArrowRight className="size-3" />
              </Link>
            ) : isPending ? (
              <button
                type="button"
                onClick={() => openAmbassadorModal('apply')}
                data-testid="leaderboard-pending-btn"
                className="inline-flex h-7 sm:h-8 items-center gap-1 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/20 px-3 text-[11px] font-extrabold text-[#FDE68A] cursor-pointer whitespace-nowrap"
              >
                <Clock className="size-3" />
                <span>Pending</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAmbassadorModal('apply')}
                aria-label="Become an Ambassador"
                data-testid="leaderboard-become-ambassador-btn"
                className="inline-flex h-7 sm:h-8 items-center gap-1 rounded-full bg-white px-3 text-[11px] font-extrabold text-[#4A00A8] shadow-sm hover:bg-purple-50 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <span className="sm:hidden">Apply</span>
                <span className="hidden sm:inline">Become an Ambassador</span>
                <ArrowRight className="size-3" />
              </button>
            )}
          </div>
        </div>

        {/* Nested Frosted Glass "Your rank" Card (Matches Home Portfolio Asset Value Card) */}
        <div
          data-testid="leaderboard-your-rank-card"
          className="relative z-10 rounded-[20px] border border-white/15 bg-black/25 p-3.5 backdrop-blur-md flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative size-11 shrink-0">
              <div className="size-full overflow-hidden rounded-full border border-white/25 bg-white/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/ambassador-kit/avatars/user.jpg"
                  alt={userDisplayName}
                  referrerPolicy="no-referrer"
                  className="size-full object-cover"
                />
              </div>
              {isApproved ? (
                <span className="absolute -right-0.5 -bottom-0.5">
                  <AmbassadorVerifiedBadge variant="avatar-corner" size="xs" />
                </span>
              ) : null}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#E6D7FF]/90 whitespace-nowrap">
                <span>Your rank</span>
                {isApproved ? (
                  <span className="text-[#4EEDB2] truncate">
                    · {AMBASSADOR_TIER_CATALOG[ambassador.performance.tier].shortLabel} (
                    {ambassador.performance.commissionRatePct}%)
                  </span>
                ) : isPending ? (
                  <span className="text-[#FDE68A]">· Pending</span>
                ) : (
                  <span className="text-[#4EEDB2]">· Up to 20% Cash</span>
                )}
              </div>

              <div className="mt-0.5 flex items-center gap-2">
                <span className="num text-xl sm:text-2xl font-extrabold text-white leading-tight tabular-nums">
                  #{myRankedRow ? myRankedRow.rank : '-'}
                </span>
                {!isApproved ? (
                  <button
                    type="button"
                    onClick={() => openAmbassadorModal('apply')}
                    className="rounded-lg bg-white/15 px-2 py-0.5 text-[11px] font-extrabold text-white hover:bg-white/25 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isPending ? 'View status →' : 'Apply now →'}
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#E6D7FF]/75">
                {activeTab === 'okn' ? '$OKN Pool' : activeTab === 'volume' ? 'Volume' : 'Earned'}
              </div>
              <div className="num text-lg sm:text-xl font-extrabold text-white tabular-nums">
                {isApproved
                  ? activeTab === 'okn'
                    ? formatCompactOkn(ambassador.performance.oknAllocated)
                    : activeTab === 'volume'
                      ? formatUsd(ambassador.performance.totalSalesGeneratedUsd, { compact: true })
                      : formatUsd(ambassador.performance.totalCashEarnedUsd)
                  : '$0'}
              </div>
            </div>
            <button
              type="button"
              onClick={handleShareRank}
              aria-label="Share ambassador rank card"
              className="inline-flex h-8 items-center justify-center gap-1 rounded-xl bg-white/15 px-2.5 text-[11px] font-extrabold text-white ring-1 ring-inset ring-white/20 hover:bg-white/25 active:scale-95 transition-all cursor-pointer"
            >
              <Share2 className="size-3.5" />
              <span className="hidden sm:inline">Share</span>
            </button>
          </div>
        </div>
      </div>

      {/* =====================================================================
          2. HOME-STYLE SEGMENTED CATEGORY SWITCHER (LIGHT & DARK MODE)
         ===================================================================== */}
      <div
        role="tablist"
        aria-label="Ambassador leaderboard categories"
        className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[var(--s2)] border border-[var(--line)] shadow-sm"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'flex items-center justify-center py-2.5 px-2 rounded-xl text-xs font-extrabold transition-all duration-200 cursor-pointer whitespace-nowrap',
                active
                  ? 'bg-gradient-to-r from-[#7A12F5] to-[#8C38F7] text-white shadow-[0_2px_12px_rgba(122,18,245,0.45)]'
                  : 'text-[var(--mut)] hover:text-[var(--tx)] active:scale-95',
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          3. THEME-ADAPTIVE RANKED AMBASSADOR LIST (LIGHT & DARK MODE, NO FOLLOW BUTTONS)
         ===================================================================== */}
      <div className="rounded-[24px] border border-[var(--line)] bg-[var(--s1)] p-3.5 sm:p-5 text-[var(--tx)] shadow-sm space-y-3">
        {/* Compact Timeframe Bar + Tier Filter */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--line)]">
          <div
            role="group"
            aria-label="Leaderboard timeframe"
            className="flex items-center gap-1"
          >
            {TIMEFRAMES.map((tf) => {
              const active = timeframe === tf.key;
              return (
                <button
                  key={tf.key}
                  type="button"
                  onClick={() => setTimeframe(tf.key)}
                  className={cn(
                    'h-7 sm:h-8 rounded-xl px-2.5 sm:px-3 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap',
                    active
                      ? 'bg-[#7A12F5] text-white shadow-sm'
                      : 'bg-[var(--s2)] text-[var(--mut)] hover:text-[var(--tx)]',
                  )}
                >
                  {tf.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={cycleTierFilter}
            aria-label={`Filter ambassador tier (currently ${tierFilter})`}
            className="inline-flex h-7 sm:h-8 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--s2)] px-2.5 sm:px-3 text-xs font-bold text-[var(--tx)] hover:border-[#7A12F5]/40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="size-3.5 text-[#7A12F5] shrink-0" />
            <span>
              {tierFilter === 'all'
                ? 'All Tiers'
                : AMBASSADOR_TIER_CATALOG[tierFilter].shortLabel}
            </span>
          </button>
        </div>

        {/* Ranked Ambassador Rows (Zero Follow Buttons!) */}
        <div
          data-testid="ambassador-leaderboard-list"
          className="divide-y divide-[var(--line)]"
        >
          {rankedRows.map((row) => {
            const isExpanded = expandedId === row.id;
            const rankColor =
              row.rank === 1
                ? 'text-[#F59E0B]'
                : row.rank === 2
                  ? 'text-[#64748B]'
                  : row.rank === 3
                    ? 'text-[#D97706]'
                    : 'text-[var(--mut)]';

            const primaryMetric =
              activeTab === 'okn'
                ? `+${formatCompactOkn(row.displayOkn)}`
                : activeTab === 'volume'
                  ? `+${formatUsd(row.displayVolumeUsd)}`
                  : formatUsd(row.displayCashUsd, { signed: true });

            return (
              <div
                key={row.id}
                data-testid={`ambassador-leaderboard-row-${row.rank}`}
                className={cn(
                  'py-3 first:pt-1 last:pb-1 transition-colors',
                  row.isCurrentUser && 'rounded-xl bg-[#7A12F5]/8 px-2.5 -mx-1',
                )}
              >
                <div className="flex items-center justify-between gap-2.5">
                  {/* Left: Rank # + Circular Creator Portrait + Name & Purple Checkmark + Concise Metadata */}
                  <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                    <span
                      className={cn(
                        'w-5 sm:w-6 shrink-0 text-sm sm:text-base font-extrabold tabular-nums',
                        rankColor,
                      )}
                    >
                      {row.rank}.
                    </span>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : row.id)}
                      aria-label={`Inspect ${row.name} metrics`}
                      className="relative size-11 sm:size-12 shrink-0 cursor-pointer group"
                    >
                      <div
                        className="size-full overflow-hidden rounded-full border border-[var(--line)] shadow-sm group-hover:scale-[1.03] transition-transform flex items-center justify-center text-xs font-extrabold text-white"
                        style={{ background: row.avatarBg }}
                      >
                        {row.avatarSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={row.avatarSrc}
                            alt={row.name}
                            referrerPolicy="no-referrer"
                            className="size-full object-cover"
                          />
                        ) : (
                          <span>{row.initials}</span>
                        )}
                      </div>

                      {/* Bottom-right corner star crest on Top 3 */}
                      {row.rank <= 3 ? (
                        <span className="absolute -right-0.5 -bottom-0.5 flex size-4.5 items-center justify-center rounded-full border border-white/40 bg-[#7A12F5] text-white shadow-sm">
                          <Star className="size-2.5 fill-current" />
                        </span>
                      ) : null}
                    </button>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : row.id)}
                          className="truncate text-sm sm:text-base font-extrabold text-[var(--tx)] hover:text-[#7A12F5] transition-colors cursor-pointer text-left"
                        >
                          {row.name}
                        </button>
                        <AmbassadorVerifiedBadge size="xs" />
                        {row.isCurrentUser ? (
                          <span className="text-[11px] font-bold text-[#7A12F5] shrink-0">
                            (You)
                          </span>
                        ) : null}
                      </div>

                      {/* Clean unboxed creator metadata — no Follow buttons */}
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-[var(--mut)] whitespace-nowrap">
                        <span className="truncate max-w-[105px] sm:max-w-none">{row.handle}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[var(--tx)]/80">
                          {AMBASSADOR_TIER_CATALOG[row.tier].shortLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums text-[#7A12F5] font-bold">
                          {row.commissionRatePct}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Vivid Emerald Metric + Overlapping Channel/Buyer Stack */}
                  <div className="flex flex-col items-end shrink-0">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : row.id)}
                      className="flex items-center gap-1 text-right cursor-pointer"
                    >
                      <span
                        className={cn(
                          'text-sm sm:text-base font-extrabold tracking-tight tabular-nums',
                          activeTab === 'okn' ? 'text-[#7A12F5]' : 'text-[#10B981]',
                        )}
                      >
                        {primaryMetric}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="size-3.5 text-[var(--mut)]" />
                      ) : (
                        <ChevronDown className="size-3.5 text-[var(--mut)]" />
                      )}
                    </button>

                    {/* Overlapping mini circular badges + buyer count capsule */}
                    <div className="mt-1 flex items-center -space-x-1">
                      <span className="flex size-4.5 items-center justify-center rounded-full ring-2 ring-[var(--s1)] bg-[#F59E0B] text-[9px] font-black text-black">
                        $
                      </span>
                      {row.channels.slice(0, 2).map((ch) => {
                        const meta = CHANNEL_BADGE_STYLE[ch] ?? {
                          bg: 'bg-[#7A12F5] text-white',
                          label: ch,
                        };
                        return (
                          <span
                            key={ch}
                            className={cn(
                              'flex size-4.5 items-center justify-center rounded-full ring-2 ring-[var(--s1)] text-[8px] font-black',
                              meta.bg,
                            )}
                          >
                            {meta.label}
                          </span>
                        );
                      })}
                      <span className="inline-flex h-4.5 items-center rounded-full ring-2 ring-[var(--s1)] bg-[var(--s2)] px-1.5 text-[10px] font-extrabold text-[var(--mut)] tabular-nums">
                        {row.displayBuyers}+
                      </span>
                    </div>
                  </div>
                </div>

                {/* Expandable Transparent Metrics Breakdown */}
                {isExpanded ? (
                  <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-xl border border-[var(--line)] bg-[var(--s2)] p-3 text-xs">
                    <div>
                      <div className="text-[11px] text-[var(--mut)]">Sales Volume</div>
                      <div className="mt-0.5 font-extrabold tabular-nums text-[var(--tx)]">
                        {formatUsd(row.displayVolumeUsd, { compact: true })}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[var(--mut)]">
                        Cash ({row.commissionRatePct}%)
                      </div>
                      <div className="mt-0.5 font-extrabold tabular-nums text-[#10B981]">
                        {formatUsd(row.displayCashUsd)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[var(--mut)]">$OKN Pool</div>
                      <div className="mt-0.5 font-extrabold tabular-nums text-[#7A12F5]">
                        {formatCompactOkn(row.displayOkn)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[var(--mut)]">Verified Buyers</div>
                      <div className="mt-0.5 font-extrabold tabular-nums text-[var(--tx)]">
                        {row.displayBuyers} · {row.conversionRatePct.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
