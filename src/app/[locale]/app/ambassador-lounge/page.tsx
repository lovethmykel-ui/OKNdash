'use client';

/**
 * /app/ambassador-lounge — Dedicated OKNexus Top Ambassador Lounge.
 *
 * Dynamically added to the navigation menu upon Admin Approval.
 * Embodies the Fundamental Rule:
 *   Every ambassador sees what they generated, earned, pending verification,
 *   available to withdraw, $OKN allocated & vested, and exact remaining volume
 *   to unlock their next reward — paired with Recharts analytics, weekly
 *   stablecoin withdrawal controls, and official downloadable marketing creatives.
 */
import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownToLine,
  ArrowRight,
  Check,
  Clock,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Lock,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { Link } from '@/i18n/navigation';
import { useMe } from '@/lib/hooks/use-me';
import { useHydrated } from '@/lib/hooks/use-hydrated';
import { openShareCard } from '@/components/share/share-card-modal';
import { AmbassadorVerifiedBadge } from '@/components/ambassador/verified-badge';
import {
  AMBASSADOR_MARKETING_ASSETS,
  AMBASSADOR_TIER_CATALOG,
  calculateNextMilestone,
  calculateVestingSummary,
  formatCompactOkn,
  formatUsd,
  type CreativeCategory,
} from '@/lib/ambassador';
import {
  openAmbassadorModal,
  requestStablecoinWithdrawal,
  useAmbassadorState,
} from '@/lib/ambassador-store';
import { cn } from '@/lib/utils';

const EARNINGS_SERIES: Record<
  '7d' | '30d' | '90d',
  { label: string; volume: number; commission: number }[]
> = {
  '7d': [
    { label: 'Mon', volume: 4200, commission: 756 },
    { label: 'Tue', volume: 6850, commission: 1233 },
    { label: 'Wed', volume: 5400, commission: 972 },
    { label: 'Thu', volume: 9100, commission: 1638 },
    { label: 'Fri', volume: 7900, commission: 1422 },
    { label: 'Sat', volume: 11200, commission: 2016 },
    { label: 'Sun', volume: 10450, commission: 1881 },
  ],
  '30d': [
    { label: 'Wk 1', volume: 22400, commission: 4032 },
    { label: 'Wk 2', volume: 28900, commission: 5202 },
    { label: 'Wk 3', volume: 34200, commission: 6156 },
    { label: 'Wk 4', volume: 39100, commission: 7038 },
  ],
  '90d': [
    { label: 'Sep', volume: 28500, commission: 5130 },
    { label: 'Oct', volume: 44800, commission: 8064 },
    { label: 'Nov', volume: 51300, commission: 9234 },
  ],
};

const CHANNEL_ATTRIBUTION = [
  { channel: 'X', sales: 48200, buyers: 27 },
  { channel: 'Telegram', sales: 36900, buyers: 21 },
  { channel: 'YouTube', sales: 21400, buyers: 11 },
  { channel: 'Discord', sales: 11800, buyers: 6 },
  { channel: 'WhatsApp', sales: 6300, buyers: 3 },
];

const MEDIA_TABS: { key: CreativeCategory; label: string }[] = [
  { key: 'all', label: 'All Creatives' },
  { key: 'flyers', label: 'Flyers' },
  { key: 'videos', label: 'Short-Form Videos' },
  { key: 'banners', label: 'Ad Banners' },
  { key: 'brand', label: 'Brand Logos' },
];

export default function AmbassadorLoungePage() {
  const hydrated = useHydrated();
  const { data: meData } = useMe();
  const ambassador = useAmbassadorState();

  const [chartWindow, setChartWindow] = useState<'7d' | '30d' | '90d'>('7d');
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
    'Alex Morgan';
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
      <div className="mx-auto max-w-2xl py-10">
        <section className="rounded-[26px] border border-[var(--line)] bg-[var(--s1)] p-6 sm:p-8 text-center space-y-5">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-[#7A12F5]/30 bg-[#7A12F5]/12 text-[#7A12F5] dark:text-[#C4B5FD]">
            {isPending ? <Clock className="size-7" /> : <Lock className="size-7" />}
          </div>
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--tx)]">
              {isPending ? 'Ambassador Lounge Unlocks Upon Approval' : 'Exclusive to Approved Top Ambassadors'}
            </h1>
            <p className="mx-auto max-w-md text-xs sm:text-sm leading-relaxed text-[var(--mut)]">
              {isPending
                ? 'Your application is currently pending admin review. Once approved, you receive the Purple Verification Checkmark and full access to analytics, weekly payouts, and official marketing creatives.'
                : 'Apply to the OKNexus Top Ambassador Program to earn up to 20% cash commissions, performance-based $OKN token allocations, and unlock your dedicated Ambassador Lounge.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => openAmbassadorModal(isPending ? 'admin' : 'apply')}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#7A12F5] px-5 text-xs sm:text-sm font-extrabold text-white shadow-sm hover:bg-[#8C38F7] transition-colors cursor-pointer"
            >
              <span>{isPending ? 'Review in Program Admin' : 'Become an Ambassador'}</span>
              <ArrowRight className="size-4" />
            </button>
            <Link
              href="/app/leaderboard"
              className="inline-flex h-11 items-center rounded-xl border border-[var(--line)] bg-[var(--s2)] px-4 text-xs sm:text-sm font-bold text-[var(--tx)] hover:bg-[var(--line)]/50 transition-colors"
            >
              View Ambassador Leaderboard
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-14" data-testid="ambassador-lounge-page">
      {/* =====================================================================
          1. VERIFIED AMBASSADOR IDENTITY & TRACKING HERO
         ===================================================================== */}
      <section
        className="relative overflow-hidden rounded-[26px] border border-[#7A12F5]/30 p-5 sm:p-7 text-white shadow-lg"
        style={{
          background:
            'linear-gradient(135deg, #2A1263 0%, #1B1045 50%, #0D0E18 100%)',
        }}
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#C4B5FD]">
              <span>Ambassador Lounge</span>
              <span aria-hidden="true">·</span>
              <span>{tierMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{perf.commissionRatePct}% Cash Commission</span>
            </div>

            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white truncate">
                {displayName}
              </h1>
              <AmbassadorVerifiedBadge size="md" />
            </div>

            <p className="max-w-2xl text-xs sm:text-sm text-white/80 leading-relaxed">
              {perf.customOfferNote}
            </p>

            {/* Personal Tracking Link Bar */}
            <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-xl">
              <input
                type="text"
                readOnly
                value={referralLink}
                aria-label="Your verified ambassador tracking link"
                className="h-10 flex-1 rounded-xl border border-white/15 bg-black/30 px-3.5 font-mono text-xs font-semibold text-white outline-none select-all"
              />
              <button
                type="button"
                onClick={() => void copyReferralLink()}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-extrabold text-[#4C1D95] hover:bg-purple-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedLink ? <Check className="size-3.5 text-[#10B981]" /> : <Copy className="size-3.5" />}
                <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>

          {/* Right Quick Actions */}
          <div className="flex flex-wrap lg:flex-col items-stretch gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                openShareCard('referrals', 'button', {
                  badgeLabel: tierMeta.label,
                  headlineValue: formatUsd(perf.totalCashEarnedUsd),
                  deltaLabel: `${perf.commissionRatePct}% Cash · ${formatCompactOkn(perf.oknAllocated)}`,
                  subMetrics: [
                    { label: 'Sales Volume', value: formatUsd(perf.totalSalesGeneratedUsd, { compact: true }) },
                    { label: 'Buyers', value: `${perf.verifiedBuyers} verified`, tone: 'emerald' },
                    { label: '$OKN Vested', value: formatCompactOkn(vesting.unlockedOkn), tone: 'purple' },
                  ],
                  shareSummary: `Verified ${tierMeta.label} at @OKNexus (${handle}) — ${formatUsd(perf.totalCashEarnedUsd)} earned + ${formatCompactOkn(perf.oknAllocated)} allocated!`,
                })
              }
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#7A12F5] px-4 text-xs font-extrabold text-white shadow-sm hover:bg-[#8C38F7] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="size-3.5" />
              <span>Share Ambassador Card</span>
            </button>

            <button
              type="button"
              onClick={() => openAmbassadorModal('admin')}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 text-xs font-bold text-white hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="size-3.5" />
              <span>Program Admin</span>
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. FUNDAMENTAL RULE: 6 TRANSPARENT AMBASSADOR METRICS
         ===================================================================== */}
      <section aria-label="Ambassador reward transparency" className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--s1)] p-4 sm:p-5">
          <div className="text-xs font-semibold text-[var(--mut)]">Sales Generated</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums text-[var(--tx)]">
            {formatUsd(perf.totalSalesGeneratedUsd)}
          </div>
          <div className="mt-1 text-[11px] font-semibold text-[var(--mut)] tabular-nums">
            {perf.verifiedBuyers} verified buyers · {perf.conversionRatePct}% conv.
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--s1)] p-4 sm:p-5">
          <div className="text-xs font-semibold text-[var(--mut)]">Total Cash Earned</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums text-[#2FBD8E]">
            {formatUsd(perf.totalCashEarnedUsd)}
          </div>
          <div className="mt-1 text-[11px] font-semibold text-[var(--mut)] tabular-nums">
            {perf.commissionRatePct}% verified cash commission
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--s1)] p-4 sm:p-5">
          <div className="text-xs font-semibold text-[var(--mut)]">Pending Verification</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums text-[#F59E0B]">
            {formatUsd(perf.pendingVerificationUsd)}
          </div>
          <div className="mt-1 text-[11px] font-semibold text-[var(--mut)]">
            7-day anti-fraud settlement window
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--s1)] p-4 sm:p-5">
          <div className="text-xs font-semibold text-[var(--mut)]">Available to Withdraw</div>
          <div
            data-testid="lounge-available-withdraw"
            className="mt-1.5 text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums text-[var(--tx)]"
          >
            {formatUsd(perf.availableToWithdrawUsd)}
          </div>
          <div className="mt-1 text-[11px] font-semibold text-[#2FBD8E]">
            Ready for Monday USDT / USDC payout
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--s1)] p-4 sm:p-5">
          <div className="text-xs font-semibold text-[var(--mut)]">$OKN Token Allocation</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums text-[#7A12F5] dark:text-[#C4B5FD]">
            {perf.oknAllocated.toLocaleString('en-US')} $OKN
          </div>
          <div className="mt-1 text-[11px] font-semibold text-[var(--mut)] tabular-nums">
            {vesting.unlockedOkn.toLocaleString('en-US')} vested ({vesting.progressPct}%) ·{' '}
            {vesting.monthlyUnlockOkn.toLocaleString('en-US')}/mo
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--s1)] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--mut)]">Next Milestone Unlock</span>
            <span className="text-[11px] font-extrabold tabular-nums text-[#7A12F5] dark:text-[#C4B5FD]">
              {milestone.progressPct}%
            </span>
          </div>
          <div className="mt-1.5 text-base sm:text-lg font-extrabold tracking-tight tabular-nums text-[var(--tx)]">
            {milestone.isMaxTier
              ? 'Max Tier Unlocked (20%)'
              : `${formatUsd(milestone.remainingUsd, { compact: true })} to ${milestone.label}`}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--s2)]">
            <div
              className="h-full rounded-full bg-[#7A12F5]"
              style={{ width: `${milestone.progressPct}%` }}
            />
          </div>
          <div className="mt-1.5 text-[11px] font-semibold text-[var(--mut)]">
            Unlocks +{milestone.bonusOkn.toLocaleString('en-US')} $OKN bonus · {milestone.nextCommissionPct}% tier
          </div>
        </div>
      </section>

      {/* =====================================================================
          3. PERFORMANCE CHARTS (EARNINGS TREND + CHANNEL ATTRIBUTION)
         ===================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Earnings & Volume Area Chart */}
        <div className="lg:col-span-7 rounded-[24px] border border-[var(--line)] bg-[var(--s1)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[var(--tx)]">
                Cash Commissions &amp; Sales Volume
              </h2>
              <p className="text-xs text-[var(--mut)]">
                Verified referral conversions tracked in real time
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--s2)] p-1">
              {(['7d', '30d', '90d'] as const).map((win) => (
                <button
                  key={win}
                  type="button"
                  onClick={() => setChartWindow(win)}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-extrabold uppercase transition-colors cursor-pointer',
                    chartWindow === win
                      ? 'bg-[#7A12F5] text-white'
                      : 'text-[var(--mut)] hover:text-[var(--tx)]',
                  )}
                >
                  {win}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={EARNINGS_SERIES[chartWindow]} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="ambCommFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7A12F5" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#7A12F5" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ambVolFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2FBD8E" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#2FBD8E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 11, fontWeight: 600 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#11131C',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: 12,
                    fontSize: 12,
                    color: '#fff',
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    formatUsd(Number(value) || 0),
                    name === 'commission' ? 'Cash Commission' : 'Sales Volume',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="volume"
                  stroke="#2FBD8E"
                  strokeWidth={2}
                  fill="url(#ambVolFill)"
                />
                <Area
                  type="monotone"
                  dataKey="commission"
                  stroke="#7A12F5"
                  strokeWidth={2.5}
                  fill="url(#ambCommFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Channel Attribution Bar Chart */}
        <div className="lg:col-span-5 rounded-[24px] border border-[var(--line)] bg-[var(--s1)] p-5 space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-[var(--tx)]">
              Sales by Community Channel
            </h2>
            <p className="text-xs text-[var(--mut)]">
              Attributed presale purchases across your linked channels
            </p>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={CHANNEL_ATTRIBUTION} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" vertical={false} />
                <XAxis
                  dataKey="channel"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 11, fontWeight: 600 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#11131C',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: 12,
                    fontSize: 12,
                    color: '#fff',
                  }}
                  formatter={(value: unknown) => [formatUsd(Number(value) || 0), 'Verified Sales']}
                />
                <Bar dataKey="sales" fill="#7A12F5" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* =====================================================================
          4. WEEKLY STABLECOIN WITHDRAWALS & PAYOUT LEDGER
         ===================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Request Withdrawal Form */}
        <form
          onSubmit={handleWithdrawSubmit}
          className="lg:col-span-5 rounded-[24px] border border-[var(--line)] bg-[var(--s1)] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[var(--tx)]">
                Weekly Stablecoin Withdrawal
              </h2>
              <p className="text-xs text-[var(--mut)]">
                Processed every Monday directly to your bound BEP-20 wallet
              </p>
            </div>
            <Wallet className="size-5 text-[#7A12F5] dark:text-[#C4B5FD] shrink-0" />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['USDT', 'USDC', 'BNB'] as const).map((asset) => (
              <button
                key={asset}
                type="button"
                onClick={() => setWithdrawAsset(asset)}
                className={cn(
                  'h-10 rounded-xl border text-xs font-extrabold transition-colors cursor-pointer',
                  withdrawAsset === asset
                    ? 'border-[#7A12F5] bg-[#7A12F5]/15 text-[#7A12F5] dark:text-[#C4B5FD]'
                    : 'border-[var(--line)] bg-[var(--s2)] text-[var(--mut)] hover:text-[var(--tx)]',
                )}
              >
                {asset}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="amb-withdraw-amount" className="font-bold text-[var(--tx)]">
                Amount (USD)
              </label>
              <button
                type="button"
                onClick={() => setWithdrawAmount(String(perf.availableToWithdrawUsd))}
                className="font-extrabold text-[#7A12F5] dark:text-[#C4B5FD] hover:underline cursor-pointer tabular-nums"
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
              className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3.5 text-sm font-bold tabular-nums text-[var(--tx)] outline-none focus:border-[#7A12F5]"
            />
          </div>

          <div className="space-y-1.5">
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
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#7A12F5] px-4 text-xs sm:text-sm font-extrabold text-white shadow-sm hover:bg-[#8C38F7] transition-colors cursor-pointer"
          >
            <ArrowDownToLine className="size-4" />
            <span>Request {withdrawAsset} Payout</span>
          </button>
        </form>

        {/* Payout History Ledger */}
        <div className="lg:col-span-7 rounded-[24px] border border-[var(--line)] bg-[var(--s1)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[var(--tx)]">Payout &amp; Vesting Ledger</h2>
              <p className="text-xs text-[var(--mut)]">
                Total settled to date: {formatUsd(perf.withdrawnToDateUsd)} · $OKN unlocked:{' '}
                {vesting.unlockedOkn.toLocaleString('en-US')}
              </p>
            </div>
            <Link
              href="/app/leaderboard"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#7A12F5] dark:text-[#C4B5FD] hover:underline shrink-0"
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
                  <div className="mt-0.5 text-[11px] text-[var(--mut)] font-mono">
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
                    wd.status === 'paid' ? 'text-[#2FBD8E]' : 'text-[#F59E0B]',
                  )}
                >
                  {wd.status === 'paid' ? 'Paid' : 'Scheduled · Mon'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          5. OFFICIAL OKNEXUS MARKETING MEDIA KIT & CREATIVE DOWNLOADS
         ===================================================================== */}
      <section
        aria-label="Marketing Creatives and Media Downloads"
        className="rounded-[24px] border border-[var(--line)] bg-[var(--s1)] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-[var(--tx)]">
              Marketing Media Kit &amp; Downloads
            </h2>
            <p className="text-xs sm:text-sm text-[var(--mut)]">
              Ready-to-publish OKNexus flyers, short-form vertical video packs, ad banners, and transparent brand logos.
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
                    'rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0',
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCreatives.map((asset) => {
            const isLogo = asset.category === 'brand';
            return (
              <article
                key={asset.id}
                data-testid={`media-asset-${asset.id}`}
                className="flex flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--s2)]"
              >
                {/* Visual Preview Frame */}
                <div className="relative h-52 w-full overflow-hidden bg-[#0B0C14] flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={asset.previewSrc}
                    alt={asset.title}
                    referrerPolicy="no-referrer"
                    className={cn(
                      isLogo
                        ? 'size-28 object-contain drop-shadow-[0_6px_22px_rgba(122,18,245,0.4)]'
                        : 'size-full object-cover',
                    )}
                  />
                  {/* Scrim for high-contrast overlay brand mark on flyers/banners/videos */}
                  {!isLogo ? (
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />
                  ) : null}

                  {/* Top-left OKNexus White Brand Lockup on campaign creatives */}
                  {!isLogo ? (
                    <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/brand/oknexus-logo-white.png"
                        alt=""
                        className="size-4 object-contain"
                      />
                      <span className="text-[11px] font-extrabold tracking-tight text-white">
                        OKNexus
                      </span>
                    </div>
                  ) : null}

                  {asset.isVideoPack ? (
                    <div className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                      <Film className="size-3.5 text-[#C4B5FD]" />
                      <span>{asset.durationLabel}</span>
                    </div>
                  ) : null}
                </div>

                {/* Metadata + Actions */}
                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div className="space-y-1">
                    <h3 className="text-sm font-extrabold text-[var(--tx)] leading-snug">
                      {asset.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[var(--mut)]">
                      <span>{asset.formatLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{asset.dimensions}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{asset.fileSize}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <a
                      href={asset.downloadSrc}
                      download={asset.downloadFilename}
                      onClick={() => toast.success(`Downloading ${asset.downloadFilename}`)}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#7A12F5] px-3 text-xs font-extrabold text-white hover:bg-[#8C38F7] transition-colors whitespace-nowrap"
                    >
                      <Download className="size-3.5" />
                      <span>Download</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => void copyCreativeCaption(asset.id, asset.captionTemplate)}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--s1)] px-3 text-xs font-bold text-[var(--tx)] hover:border-[#7A12F5]/50 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {copiedCaptionId === asset.id ? (
                        <>
                          <Check className="size-3.5 text-[#2FBD8E]" />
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
      </section>
    </div>
  );
}
