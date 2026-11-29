'use client';

/**
 * /app/leaderboard — OKNexus Top Ambassador Leaderboard.
 *
 * Styled after the Fomo Leaderboard reference:
 *  - Arched cosmic royal-indigo/violet hero banner with orbiting top creator avatars
 *  - Crisp 3-tab horizontal underline bar (Top Cash | $OKN Earned | Volume)
 *  - Compact timeframe selector (24h | 7d | 30d | All) + right-aligned tier filter
 *  - Elevated "Your rank" card with avatar, rank #, earned cash, share button & apply CTA
 *  - Clean, breathable ranked ambassador rows with metallic 1./2./3. ranks, circular avatars
 *    carrying the OKNexus Purple Verification Checkmark, Follow toggle, and right-aligned
 *    emerald tabular earnings + channel/buyer summary
 */
import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Crown,
  Share2,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { useMe } from '@/lib/hooks/use-me';
import { useHydrated } from '@/lib/hooks/use-hydrated';
import { openShareCard } from '@/components/share/share-card-modal';
import { AmbassadorVerifiedBadge } from '@/components/ambassador/verified-badge';
import {
  AMBASSADOR_THREE_PILLARS,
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
  toggleFollowAmbassador,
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

const CHANNEL_BADGE_TONE: Record<string, string> = {
  X: 'bg-[#11131A] text-white border-white/15',
  TG: 'bg-[#0EA5E9] text-white border-[#38BDF8]/40',
  YT: 'bg-[#DC2626] text-white border-red-400/35',
  DC: 'bg-[#5865F2] text-white border-indigo-300/35',
  WA: 'bg-[#16A34A] text-white border-emerald-400/35',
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
    'Alex Morgan';
  const userInitials = userDisplayName
    .split(/\s+/)
    .map((p) => p[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const isApproved = hydrated && ambassador.status === 'approved';
  const isPending = hydrated && ambassador.status === 'pending';

  const cycleTierFilter = () => {
    const idx = TIER_FILTER_CYCLE.indexOf(tierFilter);
    setTierFilter(TIER_FILTER_CYCLE[(idx + 1) % TIER_FILTER_CYCLE.length]);
  };

  const heroOrbitAvatars = ambassador.leaderboard.slice(0, 5);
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
    <div className="mx-auto max-w-4xl space-y-0 pb-14">
      {/* =====================================================================
          1. FOMO-INSPIRED ARCHED COSMIC HERO BANNER
         ===================================================================== */}
      <section
        aria-label="Ambassador Leaderboard Hero"
        className="relative overflow-hidden rounded-t-[28px] border border-b-0 border-white/10 px-4 pt-7 pb-6 sm:px-8 sm:pt-8 sm:pb-7 text-white"
        style={{
          background:
            'radial-gradient(85% 110% at 50% 0%, #3730A3 0%, #241763 45%, #120D2B 82%, #0B0C14 100%)',
        }}
      >
        {/* Subtle Admin trigger in top-right corner */}
        <button
          type="button"
          onClick={() => openAmbassadorModal('admin')}
          data-testid="leaderboard-admin-review-btn"
          className="absolute top-3.5 right-3.5 z-20 inline-flex h-7 items-center rounded-lg border border-white/15 bg-white/10 px-2.5 text-[11px] font-bold text-white/85 hover:bg-white/20 transition-colors cursor-pointer whitespace-nowrap"
        >
          Admin
        </button>

        {/* Orbiting ambassador avatars cleanly framing the corners with zero text overlap */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {heroOrbitAvatars[0] ? (
            <div
              className="absolute left-3.5 top-3.5 sm:left-10 sm:top-5 flex size-8 sm:size-10 items-center justify-center rounded-full border-2 border-white/20 text-[10px] sm:text-[11px] font-extrabold text-white shadow-lg opacity-85"
              style={{ background: heroOrbitAvatars[0].avatarBg }}
            >
              {heroOrbitAvatars[0].initials}
            </div>
          ) : null}
          {heroOrbitAvatars[1] ? (
            <div
              className="hidden sm:flex absolute right-12 top-12 size-10 items-center justify-center rounded-full border-2 border-white/20 text-[11px] font-extrabold text-white shadow-lg opacity-85"
              style={{ background: heroOrbitAvatars[1].avatarBg }}
            >
              {heroOrbitAvatars[1].initials}
            </div>
          ) : null}
          {heroOrbitAvatars[2] ? (
            <div
              className="hidden sm:flex absolute left-16 bottom-6 size-9 items-center justify-center rounded-full border-2 border-white/20 text-[10px] font-extrabold text-white shadow-lg opacity-75"
              style={{ background: heroOrbitAvatars[2].avatarBg }}
            >
              {heroOrbitAvatars[2].initials}
            </div>
          ) : null}
          <div className="absolute left-4 bottom-4 sm:left-[22%] sm:bottom-5 flex size-7 items-center justify-center rounded-full bg-[#7A12F5]/85 p-1.5 shadow-[0_0_18px_rgba(122,18,245,0.55)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/oknexus-logo-white.png"
              alt=""
              className="size-full object-contain"
            />
          </div>
          {heroOrbitAvatars[4] ? (
            <div
              className="absolute right-4 bottom-4 sm:right-[22%] sm:bottom-5 flex size-7 sm:size-8 items-center justify-center rounded-full border border-white/20 text-[9px] sm:text-[10px] font-extrabold text-white opacity-85"
              style={{ background: heroOrbitAvatars[4].avatarBg }}
            >
              {heroOrbitAvatars[4].initials}
            </div>
          ) : null}
          <div className="hidden sm:flex absolute right-10 bottom-6 size-9 items-center justify-center rounded-full border border-[#7A12F5]/60 bg-[#1B133D] text-[#C4B5FD] shadow-lg">
            <Crown className="size-4" />
          </div>
        </div>

        {/* Center Title & Single Primary Program CTA */}
        <div className="relative z-10 flex flex-col items-center text-center pt-4 sm:pt-2 px-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#C4B5FD]">
            <span>Top Ambassador Program</span>
            <span aria-hidden="true">·</span>
            <span>{openSlots} Founding slots left</span>
          </div>

          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Leaderboard
          </h1>

          <p className="mt-1 max-w-sm text-xs text-white/75 leading-relaxed">
            Verified OKNexus Ambassadors ranked by cash commissions, $OKN allocations, and sales volume.
          </p>

          {/* Single Dominant Primary CTA */}
          <div className="mt-4 flex items-center justify-center">
            {isApproved ? (
              <Link
                href="/app/ambassador-lounge"
                data-testid="leaderboard-open-lounge-btn"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#7A12F5] px-4.5 text-xs font-extrabold text-white shadow-[0_6px_20px_rgba(122,18,245,0.45)] hover:bg-[#8C38F7] transition-all whitespace-nowrap"
              >
                <AmbassadorVerifiedBadge size="xs" />
                <span>Open Ambassador Lounge</span>
                <ArrowRight className="size-3.5" />
              </Link>
            ) : isPending ? (
              <button
                type="button"
                onClick={() => openAmbassadorModal('apply')}
                data-testid="leaderboard-pending-btn"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-4.5 text-xs font-extrabold text-[#FDE68A] hover:bg-[#F59E0B]/25 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Clock className="size-3.5" />
                <span>Application Pending</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAmbassadorModal('apply')}
                data-testid="leaderboard-become-ambassador-btn"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#7A12F5] px-4.5 text-xs font-extrabold text-white shadow-[0_6px_20px_rgba(122,18,245,0.48)] hover:bg-[#8C38F7] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="size-3.5" />
                <span>Become an Ambassador</span>
                <ArrowRight className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. FOMO-STYLE HORIZONTAL UNDERLINE TABS
         ===================================================================== */}
      <div
        role="tablist"
        aria-label="Ambassador leaderboard categories"
        className="grid grid-cols-3 border-x border-b border-[var(--line)] bg-[var(--s1)]"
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
                'relative flex h-12 items-center justify-center text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap',
                active
                  ? 'text-[var(--tx)]'
                  : 'text-[var(--mut)] hover:text-[var(--tx)]',
              )}
            >
              <span>{tab.label}</span>
              {active ? (
                <span className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#7A12F5]" />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          3. MAIN LEADERBOARD SURFACE (TIMEFRAMES + YOUR RANK + RANKED LIST)
         ===================================================================== */}
      <section className="rounded-b-[28px] border border-t-0 border-[var(--line)] bg-[var(--s1)] px-3.5 py-4 sm:px-6 sm:py-5 space-y-4">
        {/* Timeframe Selector Bar + Tier Filter (Fomo exact rhythm) */}
        <div className="flex items-center justify-between gap-2">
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
                    'h-8 rounded-lg px-3 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap',
                    active
                      ? 'bg-[var(--s2)] text-[var(--tx)] border border-[var(--line)]'
                      : 'text-[var(--mut)] hover:text-[var(--tx)]',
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
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--s2)] px-2.5 text-xs font-bold text-[var(--mut)] hover:text-[var(--tx)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="size-3.5" />
            <span>
              {tierFilter === 'all'
                ? 'All Tiers'
                : AMBASSADOR_TIER_CATALOG[tierFilter].shortLabel}
            </span>
          </button>
        </div>

        {/* Fomo-Style "Your rank" Elevated Card */}
        <div
          data-testid="leaderboard-your-rank-card"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--s2)] px-3.5 py-3.5 sm:px-5 sm:py-4"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative flex size-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7A12F5] to-[#2563EB] text-sm font-extrabold text-white shadow-sm">
              {userInitials}
              {isApproved ? (
                <span className="absolute -right-0.5 -bottom-0.5">
                  <AmbassadorVerifiedBadge variant="avatar-corner" size="xs" />
                </span>
              ) : null}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-[var(--mut)] whitespace-nowrap">Your rank</span>
                {isApproved ? (
                  <span className="text-[11px] font-bold text-[#7A12F5] dark:text-[#C4B5FD] truncate">
                    · {AMBASSADOR_TIER_CATALOG[ambassador.performance.tier].shortLabel} ({ambassador.performance.commissionRatePct}%)
                  </span>
                ) : isPending ? (
                  <span className="text-[11px] font-bold text-[#F59E0B] whitespace-nowrap">· Pending</span>
                ) : null}
              </div>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="text-lg sm:text-xl font-black tracking-tight tabular-nums text-[#7A12F5] dark:text-[#A78BFA] whitespace-nowrap">
                  #{myRankedRow ? myRankedRow.rank : '—'}
                </span>
                {!isApproved ? (
                  <button
                    type="button"
                    onClick={() => openAmbassadorModal('apply')}
                    className="text-xs font-bold text-[#7A12F5] dark:text-[#C4B5FD] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    {isPending ? 'View status' : 'Apply now →'}
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="text-right">
              <div className="text-lg sm:text-xl font-black tracking-tight tabular-nums text-[var(--tx)]">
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
              className="flex size-10 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--s1)] text-[var(--mut)] hover:text-[var(--tx)] hover:border-[#7A12F5]/50 transition-colors cursor-pointer"
            >
              <Share2 className="size-4" />
            </button>
          </div>
        </div>

        {/* Fomo-Style Ranked Ambassador Rows */}
        <div
          data-testid="ambassador-leaderboard-list"
          className="divide-y divide-[var(--line)]/60"
        >
          {rankedRows.map((row) => {
            const isFollowing = hydrated && ambassador.followedIds.includes(row.id);
            const isExpanded = expandedId === row.id;
            const rankColor =
              row.rank === 1
                ? 'text-[#F59E0B]'
                : row.rank === 2
                  ? 'text-[#94A3B8] dark:text-[#CBD5E1]'
                  : row.rank === 3
                    ? 'text-[#D97706]'
                    : 'text-[var(--mut)]';

            const primaryMetric =
              activeTab === 'okn'
                ? `+${formatCompactOkn(row.displayOkn)}`
                : activeTab === 'volume'
                  ? formatUsd(row.displayVolumeUsd, { compact: true })
                  : formatUsd(row.displayCashUsd, { signed: true });

            return (
              <div
                key={row.id}
                className={cn(
                  'py-3.5 transition-colors',
                  row.isCurrentUser && 'rounded-xl bg-[#7A12F5]/6 px-2.5 -mx-2.5',
                )}
              >
                <div className="flex items-center justify-between gap-2.5 sm:gap-4">
                  {/* Left: Rank # + Avatar with Purple Verification Checkmark + Name & Follow */}
                  <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                    <span
                      className={cn(
                        'w-6 sm:w-7 shrink-0 text-sm sm:text-base font-extrabold tabular-nums',
                        rankColor,
                      )}
                    >
                      {row.rank}.
                    </span>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : row.id)}
                      aria-label={`Inspect ${row.name} metrics`}
                      className="relative flex size-10 sm:size-12 shrink-0 items-center justify-center rounded-full text-xs sm:text-sm font-extrabold text-white shadow-sm cursor-pointer hover:scale-[1.03] transition-transform ring-1 ring-white/15"
                      style={{ background: row.avatarBg }}
                    >
                      <span>{row.initials}</span>
                    </button>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : row.id)}
                          className="truncate text-sm sm:text-[15px] font-extrabold text-[var(--tx)] hover:text-[#7A12F5] dark:hover:text-[#C4B5FD] transition-colors cursor-pointer text-left"
                        >
                          {row.name}
                        </button>
                        <AmbassadorVerifiedBadge size="xs" />
                        {row.isCurrentUser ? (
                          <span className="text-[11px] font-bold text-[#7A12F5] dark:text-[#C4B5FD] shrink-0">
                            (You)
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-1 flex items-center gap-2">
                        {!row.isCurrentUser ? (
                          <button
                            type="button"
                            onClick={() => toggleFollowAmbassador(row.id)}
                            className={cn(
                              'inline-flex h-6 items-center rounded-md border px-2 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0',
                              isFollowing
                                ? 'border-[#7A12F5]/40 bg-[#7A12F5]/15 text-[#7A12F5] dark:text-[#C4B5FD]'
                                : 'border-[var(--line)] bg-[var(--s2)] text-[var(--mut)] hover:text-[var(--tx)]',
                            )}
                          >
                            {isFollowing ? 'Following' : 'Follow'}
                          </button>
                        ) : null}

                        <span className="text-[11px] font-semibold text-[var(--mut)] whitespace-nowrap">
                          <span className="hidden sm:inline">
                            {AMBASSADOR_TIER_CATALOG[row.tier].shortLabel} ·{' '}
                          </span>
                          {row.commissionRatePct}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Vivid Emerald Metric + Mini Channel / Token Stack */}
                  <div className="flex flex-col items-end shrink-0">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : row.id)}
                      className="flex items-center gap-1 text-right cursor-pointer"
                    >
                      <span
                        className={cn(
                          'text-sm sm:text-base font-extrabold tracking-tight tabular-nums',
                          activeTab === 'okn'
                            ? 'text-[#7A12F5] dark:text-[#C4B5FD]'
                            : 'text-[#16A34A] dark:text-[#22C55E]',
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

                    {/* Fomo-inspired right-aligned mini channel badge cluster + buyer count */}
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <div className="flex items-center -space-x-1">
                        {row.channels.slice(0, 3).map((ch) => (
                          <span
                            key={ch}
                            className={cn(
                              'flex size-5 items-center justify-center rounded-full border text-[8px] font-black',
                              CHANNEL_BADGE_TONE[ch] ?? 'bg-[var(--s2)] text-[var(--tx)] border-[var(--line)]',
                            )}
                          >
                            {ch}
                          </span>
                        ))}
                      </div>
                      <span className="text-[11px] font-semibold text-[var(--mut)] tabular-nums">
                        {row.displayBuyers} buyers
                      </span>
                    </div>
                  </div>
                </div>

                {/* Expandable Transparent Metrics Breakdown */}
                {isExpanded ? (
                  <div className="mt-3 ml-0 sm:ml-9 grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-xl border border-[var(--line)] bg-[var(--s2)] p-3 text-xs">
                    <div>
                      <div className="text-[11px] text-[var(--mut)]">Sales Generated</div>
                      <div className="mt-0.5 font-extrabold tabular-nums text-[var(--tx)]">
                        {formatUsd(row.displayVolumeUsd, { compact: true })}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[var(--mut)]">Cash Earned ({row.commissionRatePct}%)</div>
                      <div className="mt-0.5 font-extrabold tabular-nums text-[#2FBD8E]">
                        {formatUsd(row.displayCashUsd)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[var(--mut)]">$OKN Allocation</div>
                      <div className="mt-0.5 font-extrabold tabular-nums text-[#7A12F5] dark:text-[#C4B5FD]">
                        {formatCompactOkn(row.displayOkn)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[var(--mut)]">Conversion Rate</div>
                      <div className="mt-0.5 font-extrabold tabular-nums text-[var(--tx)]">
                        {row.conversionRatePct.toFixed(1)}% · {row.handle}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          4. THREE-PILLAR AMBASSADOR ADVANTAGE FOOTER CTA
         ===================================================================== */}
      <section className="mt-6 rounded-[24px] border border-[var(--line)] bg-[var(--s1)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#7A12F5] dark:text-[#C4B5FD]">
              OKNexus Top Ambassador Program
            </p>
            <h2 className="mt-1 text-lg sm:text-xl font-extrabold tracking-tight text-[var(--tx)] text-balance">
              Cash today. $OKN allocation for long-term upside. Verified status.
            </h2>
          </div>

          {!isApproved ? (
            <button
              type="button"
              onClick={() => openAmbassadorModal('apply')}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#7A12F5] px-5 text-xs sm:text-sm font-extrabold text-white shadow-sm hover:bg-[#8C38F7] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{isPending ? 'Check Application Status' : 'Become an Ambassador'}</span>
              <ArrowRight className="size-4" />
            </button>
          ) : (
            <Link
              href="/app/ambassador-lounge"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#7A12F5] px-5 text-xs sm:text-sm font-extrabold text-white shadow-sm hover:bg-[#8C38F7] transition-colors whitespace-nowrap"
            >
              <span>Enter Ambassador Lounge</span>
              <ArrowRight className="size-4" />
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 border-t border-[var(--line)]">
          {AMBASSADOR_THREE_PILLARS.map((pillar) => (
            <div key={pillar.key} className="pt-3 space-y-1">
              <div className="text-xs font-black tracking-wider text-[#7A12F5] dark:text-[#C4B5FD]">
                {pillar.label}
              </div>
              <div className="text-sm font-extrabold text-[var(--tx)]">{pillar.headline}</div>
              <p className="text-xs leading-relaxed text-[var(--mut)]">{pillar.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
