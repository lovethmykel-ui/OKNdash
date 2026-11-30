'use client';

/**
 * components/ambassador/ambassador-program-modal.tsx
 *
 * Unified modal for:
 *  1. Ambassador Program Onboarding:
 *       Step 1: Full Program Vision, 3-Pillar Advantage, All 9 Rewards, & Scroll-Gated Terms and Conditions
 *       Step 2: Creator Application Form (Social profiles, Telegram/WhatsApp/Discord community links, email, pitch)
 *       Step 3: Pending Application Confirmation
 *  2. Program Admin Review Console:
 *       Automated program totals, anti-fraud risk screening, personalized tier/commission/$OKN offer composer,
 *       and one-click Approve (unlocks Purple Verification Checkmark + Ambassador Lounge menu) or Reject.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MessageCircle,
  Send,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Link } from '@/i18n/navigation';
import { useMe } from '@/lib/hooks/use-me';
import {
  AMBASSADOR_REWARDS_LIST,
  AMBASSADOR_TERMS_SECTIONS,
  AMBASSADOR_THREE_PILLARS,
  AMBASSADOR_TIER_CATALOG,
  FOUNDING_SLOTS_FILLED,
  FOUNDING_SLOTS_TOTAL,
  calculateProgramAdminTotals,
  formatCompactOkn,
  formatUsd,
  validateAmbassadorApplication,
  type AmbassadorApplication,
  type AmbassadorApplicationInput,
  type AmbassadorTier,
} from '@/lib/ambassador';
import {
  approveAmbassadorApplication,
  rejectAmbassadorApplication,
  submitAmbassadorApplication,
  subscribeAmbassadorModal,
  useAmbassadorState,
  type AmbassadorModalMode,
} from '@/lib/ambassador-store';
import { AmbassadorVerifiedBadge } from './verified-badge';
import { cn } from '@/lib/utils';

type OnboardingStep = 'terms' | 'form' | 'submitted';

const INITIAL_FORM: AmbassadorApplicationInput = {
  fullName: '',
  email: '',
  xUrl: '',
  youtubeOrTiktokUrl: '',
  telegramUrl: '',
  discordUrl: '',
  whatsappUrl: '',
  audienceReach: '25K – 100K',
  message: '',
};

export function AmbassadorProgramModal() {
  const { data: meData } = useMe();
  const ambassador = useAmbassadorState();

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AmbassadorModalMode>('apply');
  const [step, setStep] = useState<OnboardingStep>('terms');

  // Scroll-to-end terms gate state
  const termsScrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [hasReachedTermsEnd, setHasReachedTermsEnd] = useState(false);

  // Application form state
  const [form, setForm] = useState<AmbassadorApplicationInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Admin offer draft state keyed by application id
  const [offerDrafts, setOfferDrafts] = useState<
    Record<string, { tier: AmbassadorTier; rate: number; okn: number; note: string }>
  >({});

  const user = meData?.user;

  useEffect(() => {
    return subscribeAmbassadorModal((requestedMode) => {
      setMode(requestedMode);
      setErrors({});
      if (requestedMode === 'apply') {
        if (ambassador.status === 'pending' || ambassador.status === 'approved') {
          setStep('submitted');
        } else {
          setStep('terms');
          setScrollProgress(0);
          setHasReachedTermsEnd(false);
        }
        setForm((prev) => ({
          ...prev,
          fullName:
            prev.fullName ||
            [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
            user?.username ||
            'Alex Morgan',
          email: prev.email || user?.email || 'alex.morgan@example.com',
        }));
      }
      setOpen(true);
    });
  }, [ambassador.status, user?.firstName, user?.lastName, user?.username, user?.email]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const handleTermsScroll = () => {
    const el = termsScrollRef.current;
    if (!el) return;
    const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
    const ratio = Math.min(1, Math.max(0, el.scrollTop / maxScroll));
    setScrollProgress(Math.round(ratio * 100));
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 28) {
      setHasReachedTermsEnd(true);
      setScrollProgress(100);
    }
  };

  const handleAcceptTerms = () => {
    if (!hasReachedTermsEnd) return;
    setStep('form');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateAmbassadorApplication(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      toast.error('Please review the highlighted fields before submitting.');
      return;
    }

    setErrors({});
    submitAmbassadorApplication(form, {
      userId: user?.id ?? '00000000-0000-0000-0000-000000000000',
      handle: user?.username ? `@${user.username}` : '@okndev',
    });
    setStep('submitted');
    toast.success(
      'Application submitted successfully! Your OKNexus Top Ambassador application is now under review.',
    );
  };

  const currentUserApp = useMemo(
    () =>
      ambassador.applications.find(
        (app) => app.isCurrentUser || app.id === ambassador.userApplicationId,
      ) ?? null,
    [ambassador.applications, ambassador.userApplicationId],
  );

  const handleInstantApproveCurrentUser = () => {
    const targetAppId = currentUserApp?.id ?? ambassador.userApplicationId;
    if (targetAppId) {
      approveAmbassadorApplication(targetAppId, {
        tier: currentUserApp?.tier ?? 'apex',
        commissionRatePct: currentUserApp?.commissionRatePct ?? 18,
        oknAllocation: currentUserApp?.oknAllocation ?? 185_000,
        adminNote:
          'Verified founding creator channels — approved for 18% cash commission + 185,000 $OKN performance pool.',
      });
    }
    toast.success(
      'Congratulations! Your Ambassador application is approved — Purple Verification Checkmark & Ambassador Lounge are now active.',
    );
  };

  const adminTotals = useMemo(
    () => calculateProgramAdminTotals(ambassador.applications, ambassador.leaderboard),
    [ambassador.applications, ambassador.leaderboard],
  );

  const getDraft = (app: AmbassadorApplication) =>
    offerDrafts[app.id] ?? {
      tier: app.tier,
      rate: app.commissionRatePct,
      okn: app.oknAllocation,
      note: app.adminNote ?? '',
    };

  const updateDraft = (
    app: AmbassadorApplication,
    patch: Partial<{ tier: AmbassadorTier; rate: number; okn: number; note: string }>,
  ) => {
    const current = getDraft(app);
    setOfferDrafts((prev) => ({
      ...prev,
      [app.id]: { ...current, ...patch },
    }));
  };

  const handleApprove = (app: AmbassadorApplication) => {
    const draft = getDraft(app);
    approveAmbassadorApplication(app.id, {
      tier: draft.tier,
      commissionRatePct: draft.rate,
      oknAllocation: draft.okn,
      adminNote: draft.note,
    });
    toast.success(
      app.isCurrentUser
        ? 'Approved! Your Purple Verification Checkmark and Ambassador Lounge are now unlocked.'
        : `Approved ${app.fullName} as ${AMBASSADOR_TIER_CATALOG[draft.tier].label}.`,
    );
  };

  const handleReject = (app: AmbassadorApplication) => {
    rejectAmbassadorApplication(app.id);
    toast.info(`Marked ${app.fullName}'s application as declined.`);
  };

  const remainingFoundingSlots = Math.max(0, FOUNDING_SLOTS_TOTAL - FOUNDING_SLOTS_FILLED);

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ambassador-modal-title"
          data-testid="ambassador-program-modal"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Modal Shell */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[26px] sm:rounded-[26px] border border-[var(--line)] bg-[var(--s1)] text-[var(--tx)] shadow-2xl"
          >
            {/* Top Header — Crisp, never truncated on mobile */}
            <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--s1)] px-5 py-3.5 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <AmbassadorVerifiedBadge size="sm" />
                  <h2
                    id="ambassador-modal-title"
                    className="text-base sm:text-lg font-extrabold tracking-tight text-[var(--tx)]"
                  >
                    {mode === 'admin'
                      ? 'Ambassador Program Admin'
                      : step === 'terms'
                        ? 'Top Ambassador Program'
                        : step === 'form'
                          ? 'Creator Application'
                          : ambassador.status === 'approved'
                            ? 'Ambassador Approved'
                            : 'Application Received'}
                  </h2>
                </div>
                <p className="mt-0.5 text-xs font-medium text-[var(--mut)]">
                  {mode === 'admin'
                    ? 'Automated payouts, anti-fraud screening & personalized partner offers'
                    : step === 'terms'
                      ? `Founding cohort · ${remainingFoundingSlots} of ${FOUNDING_SLOTS_TOTAL} slots open`
                      : step === 'form'
                        ? 'Link your social profiles, community channels & growth plan'
                        : ambassador.status === 'approved'
                          ? 'Purple Verification Checkmark & Ambassador Lounge unlocked'
                          : 'Logged for partnership verification & personalized offer'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close modal"
                className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--s2)] text-[var(--mut)] hover:text-[var(--tx)] transition-colors cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* ==================== MODE 1: APPLY (T&C -> FORM -> SUBMITTED) ==================== */}
            {mode === 'apply' && step === 'terms' ? (
              <>
                {/* Reading Progress Bar */}
                <div className="h-1 w-full bg-[var(--s2)] shrink-0">
                  <div
                    className="h-full bg-gradient-to-r from-[#7A12F5] to-[#10B981] transition-all duration-150"
                    style={{ width: `${scrollProgress}%` }}
                  />
                </div>

                <div
                  ref={termsScrollRef}
                  onScroll={handleTermsScroll}
                  data-testid="ambassador-terms-scroll"
                  className="flex-1 overflow-y-auto px-5 py-5 space-y-5"
                >
                  {/* Signature Royal Purple Hero Card (Matches Home & Leaderboard Aesthetic) */}
                  <div className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#7A12F5] via-[#660CD9] to-[#4A00A8] p-5 text-white shadow-lg">
                    <div className="relative z-10 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider text-white">
                          <span>OKNexus Founding Cohort</span>
                        </span>
                        <span className="rounded-full bg-[#10B981]/25 border border-[#10B981]/40 px-2.5 py-0.5 text-[11px] font-extrabold text-[#4EEDB2]">
                          {remainingFoundingSlots} Slots Open
                        </span>
                      </div>

                      <div>
                        <h3 className="text-lg sm:text-2xl font-extrabold tracking-tight leading-snug text-white">
                          You create the impact. You keep the rewards.
                        </h3>
                        <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#E9DAFF]">
                          We build long-term partnerships with creators and community leaders who
                          shape the growth of the OKNexus ecosystem — combining immediate cash
                          commissions with vested $OKN token allocations.
                        </p>
                      </div>

                      {/* Integrated 3-Metric Glass Strip */}
                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <div className="rounded-xl border border-white/15 bg-black/25 px-2.5 py-2 backdrop-blur-sm">
                          <div className="text-xs sm:text-sm font-black text-[#4EEDB2]">
                            Up to 20%
                          </div>
                          <div className="text-[10px] font-semibold text-white/80">
                            Cash Commission
                          </div>
                        </div>
                        <div className="rounded-xl border border-white/15 bg-black/25 px-2.5 py-2 backdrop-blur-sm">
                          <div className="text-xs sm:text-sm font-black text-white">
                            Weekly
                          </div>
                          <div className="text-[10px] font-semibold text-white/80">
                            USDT / USDC Payout
                          </div>
                        </div>
                        <div className="rounded-xl border border-white/15 bg-black/25 px-2.5 py-2 backdrop-blur-sm">
                          <div className="text-xs sm:text-sm font-black text-white">
                            $OKN Pool
                          </div>
                          <div className="text-[10px] font-semibold text-white/80">
                            Milestone Bonuses
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* The 3-Pillar Competitive Advantage — Editorial Cards */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold tracking-wider text-[var(--mut)] uppercase">
                        Why Creators Choose OKNexus
                      </h4>
                      <span className="text-[11px] font-bold text-[#7A12F5] dark:text-[#C4B5FD]">
                        3-Pillar Model
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {AMBASSADOR_THREE_PILLARS.map((pillar, idx) => {
                        const badgeColors = [
                          'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30',
                          'bg-[#7A12F5]/15 text-[#7A12F5] dark:text-[#C4B5FD] border-[#7A12F5]/30',
                          'bg-[#0EA5E9]/15 text-[#0EA5E9] border-[#0EA5E9]/30',
                        ];
                        return (
                          <div
                            key={pillar.key}
                            className="rounded-2xl border border-[var(--line)] bg-[var(--s2)]/75 p-3.5 flex flex-col justify-between gap-2 shadow-2xs"
                          >
                            <div className="space-y-1.5">
                              <span
                                className={cn(
                                  'inline-flex items-center rounded-lg border px-2 py-0.5 text-[10px] font-black tracking-wider uppercase',
                                  badgeColors[idx % badgeColors.length],
                                )}
                              >
                                {pillar.label}
                              </span>
                              <div className="text-xs sm:text-sm font-extrabold text-[var(--tx)]">
                                {pillar.headline}
                              </div>
                            </div>
                            <p className="text-xs leading-relaxed text-[var(--mut)]">
                              {pillar.detail}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* All 9 Rewards Included */}
                  <div className="rounded-2xl border border-[var(--line)] bg-[var(--s2)]/50 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5">
                      <h4 className="text-xs sm:text-sm font-extrabold text-[var(--tx)]">
                        Your Partner Rewards Include
                      </h4>
                      <span className="rounded-full bg-[#7A12F5]/12 px-2.5 py-0.5 text-[11px] font-extrabold text-[#7A12F5] dark:text-[#C4B5FD] tabular-nums">
                        9 Verified Perks
                      </span>
                    </div>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {AMBASSADOR_REWARDS_LIST.map((reward) => (
                        <li
                          key={reward}
                          className="flex items-start gap-2 text-xs text-[var(--tx)]"
                        >
                          <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-[#10B981]/15 text-[#10B981]">
                            <Check className="size-2.5 stroke-[3]" />
                          </span>
                          <span className="leading-snug font-medium">{reward}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Program Terms & Conditions */}
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-extrabold tracking-wider text-[var(--mut)] uppercase">
                      Program Terms &amp; Conditions
                    </h4>
                    <div className="divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)] bg-[var(--s2)]/60">
                      {AMBASSADOR_TERMS_SECTIONS.map((sec) => (
                        <div key={sec.number} className="p-3.5 sm:p-4 space-y-1">
                          <div className="text-xs sm:text-sm font-extrabold text-[var(--tx)]">
                            {sec.number}. {sec.title}
                          </div>
                          <p className="text-xs leading-relaxed text-[var(--mut)]">{sec.body}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Bottom sentinel confirmation */}
                  <div className="rounded-xl border border-[#7A12F5]/30 bg-[#7A12F5]/10 px-4 py-3 text-xs font-semibold text-[var(--tx)] flex items-center gap-2.5">
                    <ShieldCheck className="size-4 shrink-0 text-[#7A12F5] dark:text-[#C4B5FD]" />
                    <span>
                      You have reached the end of the OKNexus Top Ambassador Program Terms. Click
                      Accept below to continue.
                    </span>
                  </div>
                </div>

                {/* Sticky Scroll-Gated Footer */}
                <div className="border-t border-[var(--line)] bg-[var(--s1)] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--mut)]">
                    {hasReachedTermsEnd ? (
                      <>
                        <CheckCircle2 className="size-4 text-[#2FBD8E] shrink-0" />
                        <span className="text-[var(--tx)]">
                          Terms reviewed — ready to accept
                        </span>
                      </>
                    ) : (
                      <>
                        <ArrowDown className="size-3.5 text-[#7A12F5] dark:text-[#C4B5FD] shrink-0" />
                        <span>Scroll to the end of terms to unlock Accept ({scrollProgress}%)</span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!hasReachedTermsEnd}
                    onClick={handleAcceptTerms}
                    data-testid="ambassador-accept-terms-btn"
                    className={cn(
                      'inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap shrink-0',
                      hasReachedTermsEnd
                        ? 'bg-[#7A12F5] text-white shadow-[0_6px_18px_rgba(122,18,245,0.4)] hover:bg-[#8C38F7] cursor-pointer active:scale-[0.98]'
                        : 'bg-[var(--s2)] text-[var(--mut)] border border-[var(--line)] cursor-not-allowed opacity-60',
                    )}
                  >
                    <span>Accept Terms &amp; Continue</span>
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </>
            ) : null}

            {/* ==================== STEP 2: APPLICATION FORM ==================== */}
            {mode === 'apply' && step === 'form' ? (
              <form onSubmit={handleFormSubmit} className="flex flex-1 flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
                  {/* Name + Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label htmlFor="amb-full-name" className="block text-xs font-bold text-[var(--tx)]">
                        Name or Creator Alias *
                      </label>
                      <input
                        id="amb-full-name"
                        type="text"
                        value={form.fullName}
                        onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                        placeholder="e.g. Alex Morgan"
                        className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3.5 text-sm font-medium text-[var(--tx)] outline-none focus:border-[#7A12F5]"
                      />
                      {errors.fullName ? (
                        <p className="text-[11px] font-semibold text-rose-500">{errors.fullName}</p>
                      ) : null}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="amb-email" className="block text-xs font-bold text-[var(--tx)]">
                        Contact Email *
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[var(--mut)]" />
                        <input
                          id="amb-email"
                          type="email"
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          placeholder="you@domain.com"
                          className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] pr-3.5 pl-10 text-sm font-medium text-[var(--tx)] outline-none focus:border-[#7A12F5]"
                        />
                      </div>
                      {errors.email ? (
                        <p className="text-[11px] font-semibold text-rose-500">{errors.email}</p>
                      ) : null}
                    </div>
                  </div>

                  {/* Audience Reach */}
                  <div className="space-y-1.5">
                    <label htmlFor="amb-reach" className="block text-xs font-bold text-[var(--tx)]">
                      Combined Audience &amp; Community Reach
                    </label>
                    <select
                      id="amb-reach"
                      value={form.audienceReach}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          audienceReach: e.target.value as AmbassadorApplicationInput['audienceReach'],
                        })
                      }
                      className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3.5 text-sm font-semibold text-[var(--tx)] outline-none focus:border-[#7A12F5]"
                    >
                      <option value="< 5K">Under 5,000 members / followers</option>
                      <option value="5K – 25K">5,000 – 25,000 members / followers</option>
                      <option value="25K – 100K">25,000 – 100,000 members / followers</option>
                      <option value="100K+">100,000+ members / followers (Founding Priority)</option>
                    </select>
                  </div>

                  {/* Social Media Profile Links */}
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[var(--tx)]">
                        Social Media &amp; Community Links
                      </span>
                      <span className="text-[11px] text-[var(--mut)]">At least one required</span>
                    </div>

                    {errors.links ? (
                      <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500">
                        {errors.links}
                      </div>
                    ) : null}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label htmlFor="amb-x-url" className="block text-[11px] font-bold text-[var(--mut)]">
                          X (Twitter) Profile
                        </label>
                        <input
                          id="amb-x-url"
                          type="text"
                          value={form.xUrl}
                          onChange={(e) => setForm({ ...form, xUrl: e.target.value })}
                          placeholder="https://x.com/yourhandle"
                          className="h-10 w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3 text-xs font-medium text-[var(--tx)] outline-none focus:border-[#7A12F5]"
                        />
                        {errors.xUrl ? (
                          <p className="text-[11px] text-rose-500">{errors.xUrl}</p>
                        ) : null}
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="amb-video-url" className="block text-[11px] font-bold text-[var(--mut)]">
                          YouTube / TikTok / Instagram
                        </label>
                        <input
                          id="amb-video-url"
                          type="text"
                          value={form.youtubeOrTiktokUrl}
                          onChange={(e) => setForm({ ...form, youtubeOrTiktokUrl: e.target.value })}
                          placeholder="https://youtube.com/@channel"
                          className="h-10 w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3 text-xs font-medium text-[var(--tx)] outline-none focus:border-[#7A12F5]"
                        />
                        {errors.youtubeOrTiktokUrl ? (
                          <p className="text-[11px] text-rose-500">{errors.youtubeOrTiktokUrl}</p>
                        ) : null}
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="amb-telegram-url" className="block text-[11px] font-bold text-[var(--mut)]">
                          Telegram Channel / Group
                        </label>
                        <input
                          id="amb-telegram-url"
                          type="text"
                          value={form.telegramUrl}
                          onChange={(e) => setForm({ ...form, telegramUrl: e.target.value })}
                          placeholder="https://t.me/yourcommunity"
                          className="h-10 w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3 text-xs font-medium text-[var(--tx)] outline-none focus:border-[#7A12F5]"
                        />
                        {errors.telegramUrl ? (
                          <p className="text-[11px] text-rose-500">{errors.telegramUrl}</p>
                        ) : null}
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="amb-discord-url" className="block text-[11px] font-bold text-[var(--mut)]">
                          Discord Server
                        </label>
                        <input
                          id="amb-discord-url"
                          type="text"
                          value={form.discordUrl}
                          onChange={(e) => setForm({ ...form, discordUrl: e.target.value })}
                          placeholder="https://discord.gg/yourserver"
                          className="h-10 w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3 text-xs font-medium text-[var(--tx)] outline-none focus:border-[#7A12F5]"
                        />
                        {errors.discordUrl ? (
                          <p className="text-[11px] text-rose-500">{errors.discordUrl}</p>
                        ) : null}
                      </div>

                      <div className="space-y-1 sm:col-span-2">
                        <label htmlFor="amb-whatsapp-url" className="block text-[11px] font-bold text-[var(--mut)]">
                          WhatsApp Channel / Community
                        </label>
                        <input
                          id="amb-whatsapp-url"
                          type="text"
                          value={form.whatsappUrl}
                          onChange={(e) => setForm({ ...form, whatsappUrl: e.target.value })}
                          placeholder="https://whatsapp.com/channel/..."
                          className="h-10 w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3 text-xs font-medium text-[var(--tx)] outline-none focus:border-[#7A12F5]"
                        />
                        {errors.whatsappUrl ? (
                          <p className="text-[11px] text-rose-500">{errors.whatsappUrl}</p>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {/* Brief Message / Pitch */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="amb-message" className="block text-xs font-bold text-[var(--tx)]">
                        Brief Message &amp; Growth Plan *
                      </label>
                      <span className="text-[11px] text-[var(--mut)] tabular-nums">
                        {form.message.trim().length} / 1000
                      </span>
                    </div>
                    <textarea
                      id="amb-message"
                      rows={3}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Tell us about your audience, engagement, and how you plan to introduce $OKN and OKNexus to your community..."
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] p-3 text-xs sm:text-sm font-medium text-[var(--tx)] outline-none focus:border-[#7A12F5] resize-none"
                    />
                    {errors.message ? (
                      <p className="text-[11px] font-semibold text-rose-500">{errors.message}</p>
                    ) : null}
                  </div>
                </div>

                <div className="border-t border-[var(--line)] bg-[var(--s1)] px-5 py-3.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep('terms')}
                    className="h-10 rounded-xl border border-[var(--line)] bg-[var(--s2)] px-4 text-xs font-bold text-[var(--tx)] hover:bg-[var(--line)]/50 transition-colors cursor-pointer"
                  >
                    Back to Terms
                  </button>
                  <button
                    type="submit"
                    data-testid="ambassador-submit-application-btn"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#7A12F5] px-5 text-xs sm:text-sm font-extrabold text-white shadow-[0_6px_18px_rgba(122,18,245,0.4)] hover:bg-[#8C38F7] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Send className="size-4" />
                    <span>Submit Application</span>
                  </button>
                </div>
              </form>
            ) : null}

            {/* ==================== STEP 3: SUBMISSION SUCCESS & OFFICIAL APPROVAL MESSAGE ==================== */}
            {mode === 'apply' && step === 'submitted' ? (
              <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
                {ambassador.status === 'approved' ? (
                  /* -------------------- OFFICIAL APPROVAL MESSAGE -------------------- */
                  <div
                    data-testid="ambassador-approval-message-card"
                    className="space-y-4"
                  >
                    <div className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#7A12F5] via-[#660CD9] to-[#4A00A8] p-5 text-white shadow-lg">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-extrabold text-[#4EEDB2]">
                          <CheckCircle2 className="size-3.5" />
                          <span>Official Approval Confirmed</span>
                        </span>
                        <AmbassadorVerifiedBadge size="sm" />
                      </div>

                      <h3 className="mt-3 text-lg sm:text-xl font-extrabold tracking-tight text-white">
                        Congratulations,{' '}
                        {currentUserApp?.fullName || form.fullName || 'Top Ambassador'}!
                      </h3>

                      <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#E9DAFF]">
                        Your application to the OKNexus Top Ambassador Program is officially
                        approved. Your Purple Verification Checkmark is now live across your profile
                        and leaderboard, and the Ambassador Lounge is unlocked.
                      </p>
                    </div>

                    {/* 3-Box Bento Partner Offer Grid */}
                    <div className="grid grid-cols-3 gap-2.5 text-left">
                      <div className="rounded-2xl border border-[var(--line)] bg-[var(--s2)] p-3">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--mut)]">
                          Partner Tier
                        </div>
                        <div className="mt-1 flex items-center gap-1 text-xs sm:text-sm font-extrabold text-[var(--tx)]">
                          <span>
                            {AMBASSADOR_TIER_CATALOG[ambassador.performance.tier].shortLabel}
                          </span>
                          <AmbassadorVerifiedBadge size="xs" />
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[var(--line)] bg-[var(--s2)] p-3">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--mut)]">
                          Cash Rate
                        </div>
                        <div className="mt-1 text-xs sm:text-sm font-extrabold text-[#10B981] tabular-nums">
                          {ambassador.performance.commissionRatePct}% Commission
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[var(--line)] bg-[var(--s2)] p-3">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--mut)]">
                          Token Pool
                        </div>
                        <div className="mt-1 text-xs sm:text-sm font-extrabold text-[#7A12F5] dark:text-[#C4B5FD] tabular-nums">
                          {formatCompactOkn(ambassador.performance.oknAllocated)}
                        </div>
                      </div>
                    </div>

                    {/* Unlocked Benefits Checklist */}
                    <div className="rounded-2xl border border-[var(--line)] bg-[var(--s2)]/60 p-3.5 space-y-2 text-xs text-[var(--tx)]">
                      <div className="flex items-center gap-2 font-semibold">
                        <CheckCircle2 className="size-4 text-[#10B981] shrink-0" />
                        <span>Purple Verification Checkmark active on Profile &amp; Leaderboard</span>
                      </div>
                      <div className="flex items-center gap-2 font-semibold">
                        <CheckCircle2 className="size-4 text-[#10B981] shrink-0" />
                        <span>Ambassador Lounge unlocked in your navigation menu</span>
                      </div>
                      <div className="flex items-center gap-2 font-semibold">
                        <CheckCircle2 className="size-4 text-[#10B981] shrink-0" />
                        <span>Weekly Monday USDT/USDC/BNB stablecoin payouts enabled</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setOpen(false)}
                        className="inline-flex h-11 items-center rounded-xl border border-[var(--line)] bg-[var(--s2)] px-4 text-xs sm:text-sm font-bold text-[var(--tx)] hover:bg-[var(--line)]/50 transition-colors cursor-pointer"
                      >
                        Close
                      </button>
                      <Link
                        href="/app/ambassador-lounge"
                        onClick={() => setOpen(false)}
                        data-testid="ambassador-enter-lounge-btn"
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#7A12F5] to-[#8C38F7] px-5 text-xs sm:text-sm font-extrabold text-white shadow-[0_6px_18px_rgba(122,18,245,0.4)] hover:brightness-110 transition-all"
                      >
                        <span>Enter Ambassador Lounge</span>
                        <ArrowRight className="size-4" />
                      </Link>
                    </div>
                  </div>
                ) : (
                  /* -------------------- APPLICATION SUBMITTED SUCCESS MESSAGE -------------------- */
                  <div
                    data-testid="ambassador-submission-success-card"
                    className="space-y-4"
                  >
                    {/* Hero Confirmation Banner — Clean layout with zero top clipping or wrapped badge collision */}
                    <div className="relative overflow-hidden rounded-[22px] border border-[#7A12F5]/25 bg-gradient-to-br from-[#7A12F5]/[0.09] via-[var(--s2)] to-[var(--s2)] p-4 sm:p-5 text-left">
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/15 border border-[#10B981]/35 px-3 py-1 text-[11px] font-extrabold text-[#10B981]">
                          <CheckCircle2 className="size-3.5" />
                          <span>Submitted Successfully</span>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2.5 py-1 text-[11px] font-extrabold text-[#F59E0B]">
                          <Clock className="size-3" />
                          <span>Pending Review</span>
                        </span>
                      </div>

                      <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-[var(--tx)]">
                        Thank you for applying,{' '}
                        {currentUserApp?.fullName || form.fullName || 'Creator'}!
                      </h3>
                      <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[var(--mut)]">
                        Your OKNexus Top Ambassador application and social channel links are logged.
                        Our partnership desk is preparing your personalized cash commission and $OKN
                        allocation offer.
                      </p>
                    </div>

                    {/* 2x2 Bento Receipt Grid — Stacked label + value in each card so zero horizontal collisions occur */}
                    <div className="grid grid-cols-2 gap-2.5 text-left">
                      <div className="rounded-2xl border border-[var(--line)] bg-[var(--s2)] p-3">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--mut)]">
                          Applicant
                        </div>
                        <div className="mt-1 text-xs sm:text-sm font-extrabold text-[var(--tx)] truncate">
                          {currentUserApp?.fullName || form.fullName}
                        </div>
                        <div className="text-[11px] font-medium text-[var(--mut)] truncate">
                          {currentUserApp?.email || form.email}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[var(--line)] bg-[var(--s2)] p-3">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--mut)]">
                          Community Reach
                        </div>
                        <div className="mt-1 text-xs sm:text-sm font-extrabold text-[var(--tx)]">
                          {currentUserApp?.audienceReach || form.audienceReach}
                        </div>
                        <div className="text-[11px] font-medium text-[#10B981]">
                          Verified Channels Linked
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[var(--line)] bg-[var(--s2)] p-3">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--mut)]">
                          Target Compensation
                        </div>
                        <div className="mt-1 text-xs sm:text-sm font-extrabold text-[#7A12F5] dark:text-[#C4B5FD]">
                          Up to 20% Cash + $OKN
                        </div>
                        <div className="text-[11px] font-medium text-[var(--mut)]">
                          Weekly USDT/USDC Payouts
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[var(--line)] bg-[var(--s2)] p-3">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--mut)]">
                          Unlocks on Approval
                        </div>
                        <div className="mt-1 flex items-center gap-1 text-xs sm:text-sm font-extrabold text-[var(--tx)]">
                          <span>Purple Badge</span>
                          <AmbassadorVerifiedBadge size="xs" />
                        </div>
                        <div className="text-[11px] font-medium text-[var(--mut)]">
                          + Ambassador Lounge
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setStep('form')}
                        className="inline-flex h-10 items-center rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3.5 text-xs font-bold text-[var(--mut)] hover:text-[var(--tx)] transition-colors cursor-pointer"
                      >
                        Edit Application
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleInstantApproveCurrentUser}
                          data-testid="ambassador-instant-approve-btn"
                          className="inline-flex h-10 sm:h-11 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7A12F5] to-[#8C38F7] px-4 text-xs sm:text-sm font-extrabold text-white shadow-[0_6px_18px_rgba(122,18,245,0.35)] hover:brightness-110 transition-all cursor-pointer"
                        >
                          <CheckCircle2 className="size-4" />
                          <span>Verify &amp; Preview Approval</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpen(false)}
                          className="inline-flex h-10 sm:h-11 items-center rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3.5 text-xs sm:text-sm font-bold text-[var(--tx)] hover:bg-[var(--line)]/50 transition-colors cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            {/* ==================== MODE 2: ADMIN REVIEW & AUTOMATED PROGRAM MANAGER ==================== */}
            {mode === 'admin' ? (
              <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
                {/* Automated Program Rollup Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--s2)] p-3">
                    <div className="text-[11px] font-semibold text-[var(--mut)]">Active Ambassadors</div>
                    <div className="mt-1 text-lg font-extrabold text-[var(--tx)] tabular-nums">
                      {adminTotals.activeAmbassadors}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--s2)] p-3">
                    <div className="text-[11px] font-semibold text-[var(--mut)]">Pending Review</div>
                    <div className="mt-1 text-lg font-extrabold text-[#F59E0B] tabular-nums">
                      {adminTotals.pendingApplications}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--s2)] p-3">
                    <div className="text-[11px] font-semibold text-[var(--mut)]">Auto Cash Ledger</div>
                    <div className="mt-1 text-lg font-extrabold text-[#2FBD8E] tabular-nums">
                      {formatUsd(adminTotals.totalCashCommissionsUsd, { compact: true })}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--s2)] p-3">
                    <div className="text-[11px] font-semibold text-[var(--mut)]">$OKN Allocated</div>
                    <div className="mt-1 text-lg font-extrabold text-[#7A12F5] dark:text-[#C4B5FD] tabular-nums">
                      {formatCompactOkn(adminTotals.totalOknAllocated)}
                    </div>
                  </div>
                </div>

                {/* Applications Review Queue */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[var(--tx)]">
                      Creator Applications &amp; Fraud Screening
                    </h3>
                    <span className="text-xs text-[var(--mut)]">
                      {adminTotals.flaggedApplications} flagged for fraud check
                    </span>
                  </div>

                  {ambassador.applications.map((app) => {
                    const draft = getDraft(app);
                    const channels = [
                      { label: 'X', url: app.xUrl },
                      { label: 'Video', url: app.youtubeOrTiktokUrl },
                      { label: 'Telegram', url: app.telegramUrl },
                      { label: 'Discord', url: app.discordUrl },
                      { label: 'WhatsApp', url: app.whatsappUrl },
                    ].filter((c) => c.url.trim().length > 0);

                    return (
                      <div
                        key={app.id}
                        data-testid={app.isCurrentUser ? 'admin-current-user-application' : `admin-app-${app.id}`}
                        className="rounded-2xl border border-[var(--line)] bg-[var(--s2)] p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-extrabold text-[var(--tx)]">
                                {app.fullName}
                              </span>
                              {app.status === 'approved' ? <AmbassadorVerifiedBadge size="xs" /> : null}
                              {app.isCurrentUser ? (
                                <span className="text-[11px] font-bold text-[#7A12F5] dark:text-[#C4B5FD]">
                                  · Your Account
                                </span>
                              ) : null}
                            </div>
                            <div className="mt-0.5 text-xs text-[var(--mut)] flex flex-wrap items-center gap-x-2">
                              <span>{app.handle}</span>
                              <span aria-hidden="true">·</span>
                              <span>{app.email}</span>
                              <span aria-hidden="true">·</span>
                              <span>Reach: {app.audienceReach}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 text-xs font-bold shrink-0">
                            <span
                              className={cn(
                                app.fraudLevel === 'high'
                                  ? 'text-rose-500'
                                  : app.fraudLevel === 'review'
                                    ? 'text-[#F59E0B]'
                                    : 'text-[#2FBD8E]',
                              )}
                            >
                              {app.fraudLevel === 'high'
                                ? `Fraud Risk ${app.fraudScore}/100`
                                : app.fraudLevel === 'review'
                                  ? `Review ${app.fraudScore}/100`
                                  : `Clean · ${app.fraudScore}/100`}
                            </span>
                            <span aria-hidden="true" className="text-[var(--mut)]">
                              ·
                            </span>
                            <span
                              className={cn(
                                app.status === 'approved'
                                  ? 'text-[#2FBD8E]'
                                  : app.status === 'rejected'
                                    ? 'text-rose-500'
                                    : 'text-[#F59E0B]',
                              )}
                            >
                              {app.status === 'approved'
                                ? 'Approved'
                                : app.status === 'rejected'
                                  ? 'Declined'
                                  : 'Pending'}
                            </span>
                          </div>
                        </div>

                        <p className="text-xs leading-relaxed text-[var(--tx)]/90">{app.message}</p>

                        {/* Channels row */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--mut)]">
                          {channels.map((ch) => (
                            <span key={ch.label} className="inline-flex items-center gap-1 font-medium">
                              <Globe className="size-3 text-[#7A12F5] dark:text-[#C4B5FD]" />
                              <strong className="text-[var(--tx)]">{ch.label}:</strong>
                              <span className="max-w-[160px] truncate">{ch.url}</span>
                            </span>
                          ))}
                        </div>

                        {/* Fraud flags if present */}
                        {app.fraudFlags.length > 0 ? (
                          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-500 space-y-0.5">
                            <div className="flex items-center gap-1.5 font-extrabold">
                              <ShieldAlert className="size-3.5" />
                              <span>Automated Anti-Fraud Alert</span>
                            </div>
                            {app.fraudFlags.map((flag) => (
                              <div key={flag}>• {flag}</div>
                            ))}
                          </div>
                        ) : null}

                        {/* Personalized Offer Controls & Approval Actions */}
                        {app.status === 'pending' ? (
                          <div className="pt-2 border-t border-[var(--line)] space-y-3">
                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <label className="block text-[10px] font-bold text-[var(--mut)] mb-1">
                                  Assigned Tier
                                </label>
                                <select
                                  value={draft.tier}
                                  onChange={(e) => {
                                    const nextTier = e.target.value as AmbassadorTier;
                                    updateDraft(app, {
                                      tier: nextTier,
                                      rate: AMBASSADOR_TIER_CATALOG[nextTier].defaultRatePct,
                                      okn: AMBASSADOR_TIER_CATALOG[nextTier].defaultOkn,
                                    });
                                  }}
                                  className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--s1)] px-2 text-xs font-bold text-[var(--tx)] outline-none"
                                >
                                  <option value="elite">Elite</option>
                                  <option value="apex">Apex</option>
                                  <option value="founding">Founding</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold text-[var(--mut)] mb-1">
                                  Cash Rate (%)
                                </label>
                                <input
                                  type="number"
                                  min={10}
                                  max={20}
                                  value={draft.rate}
                                  onChange={(e) =>
                                    updateDraft(app, { rate: Number(e.target.value) || 15 })
                                  }
                                  className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--s1)] px-2.5 text-xs font-bold tabular-nums text-[var(--tx)] outline-none"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold text-[var(--mut)] mb-1">
                                  $OKN Allocation
                                </label>
                                <input
                                  type="number"
                                  step={5000}
                                  min={10000}
                                  value={draft.okn}
                                  onChange={(e) =>
                                    updateDraft(app, { okn: Number(e.target.value) || 50000 })
                                  }
                                  className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--s1)] px-2.5 text-xs font-bold tabular-nums text-[var(--tx)] outline-none"
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleReject(app)}
                                className="h-9 rounded-xl border border-[var(--line)] bg-[var(--s1)] px-3.5 text-xs font-bold text-[var(--mut)] hover:text-rose-500 transition-colors cursor-pointer"
                              >
                                Decline
                              </button>
                              <button
                                type="button"
                                onClick={() => handleApprove(app)}
                                data-testid={
                                  app.isCurrentUser
                                    ? 'admin-approve-current-user-btn'
                                    : `admin-approve-${app.id}`
                                }
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#7A12F5] px-4 text-xs font-extrabold text-white shadow-xs hover:bg-[#8C38F7] transition-colors cursor-pointer"
                              >
                                <Check className="size-3.5 stroke-[2.8]" />
                                <span>Approve &amp; Verify</span>
                              </button>
                            </div>
                          </div>
                        ) : app.status === 'approved' ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--line)] text-xs">
                            <span className="font-semibold text-[var(--mut)]">
                              Offer: <strong className="text-[var(--tx)]">{draft.rate}% Cash</strong> ·{' '}
                              <strong className="text-[#7A12F5] dark:text-[#C4B5FD]">
                                {draft.okn.toLocaleString('en-US')} $OKN
                              </strong>
                            </span>
                            {app.isCurrentUser ? (
                              <Link
                                href="/app/ambassador-lounge"
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center gap-1 font-extrabold text-[#7A12F5] dark:text-[#C4B5FD] hover:underline"
                              >
                                <span>Open Ambassador Lounge</span>
                                <ExternalLink className="size-3" />
                              </Link>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
