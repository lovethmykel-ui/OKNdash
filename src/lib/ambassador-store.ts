'use client';

/**
 * lib/ambassador-store.ts — SSR-safe reactive state store for the OKNexus
 * Top Ambassador Program (application status, purple verification checkmark,
 * dynamic Ambassador Lounge menu access, weekly stablecoin withdrawals,
 * followed creators, and admin approval queue).
 */
import { useSyncExternalStore } from 'react';
import {
  SEED_ADMIN_APPLICATIONS,
  SEED_AMBASSADOR_LEADERBOARD,
  calculateCommissionUsd,
  evaluateFraudRisk,
  type AmbassadorApplication,
  type AmbassadorApplicationInput,
  type AmbassadorLeaderboardEntry,
  type AmbassadorPerformanceSnapshot,
  type AmbassadorStatus,
  type AmbassadorTier,
  type AmbassadorWithdrawal,
} from './ambassador';

const STORAGE_KEY = 'okn_ambassador_program_v1';
const MODAL_EVENT = 'okn:ambassador-modal-open';

export interface AmbassadorStoreState {
  status: AmbassadorStatus;
  currentApplicationId: string | null;
  applications: AmbassadorApplication[];
  leaderboard: AmbassadorLeaderboardEntry[];
  followedIds: string[];
  performance: AmbassadorPerformanceSnapshot;
  withdrawals: AmbassadorWithdrawal[];
}

const DEFAULT_PERFORMANCE: AmbassadorPerformanceSnapshot = {
  tier: 'apex',
  commissionRatePct: 18,
  totalSalesGeneratedUsd: 124600,
  totalCashEarnedUsd: 22428,
  pendingVerificationUsd: 3180,
  availableToWithdrawUsd: 4820,
  withdrawnToDateUsd: 14428,
  oknAllocated: 185000,
  oknVestedMonthsElapsed: 3,
  oknVestingTotalMonths: 12,
  oknCliffMonths: 1,
  verifiedBuyers: 68,
  totalClicks: 4920,
  conversionRatePct: 13.8,
  leaderboardRank: 11,
  customOfferNote:
    'Personalized Top Ambassador offer: 18% direct cash commission + 185,000 $OKN performance allocation with weekly Monday USDT/USDC payouts.',
};

const DEFAULT_WITHDRAWALS: AmbassadorWithdrawal[] = [
  {
    id: 'wd-101',
    asset: 'USDT',
    amountUsd: 5420,
    wallet: '0xAb3F...6B5c',
    status: 'paid',
    requestedAt: '2026-11-23T10:15:00.000Z',
    txHash: '0x9b4f...c81e',
  },
  {
    id: 'wd-102',
    asset: 'USDC',
    amountUsd: 4890,
    wallet: '0xAb3F...6B5c',
    status: 'paid',
    requestedAt: '2026-11-16T09:40:00.000Z',
    txHash: '0x3a1c...e92d',
  },
  {
    id: 'wd-103',
    asset: 'USDT',
    amountUsd: 4118,
    wallet: '0xAb3F...6B5c',
    status: 'paid',
    requestedAt: '2026-11-09T11:05:00.000Z',
    txHash: '0x7d2e...4b10',
  },
];

const INITIAL_STATE: AmbassadorStoreState = {
  status: 'none',
  currentApplicationId: null,
  applications: [...SEED_ADMIN_APPLICATIONS],
  leaderboard: [...SEED_AMBASSADOR_LEADERBOARD],
  followedIds: ['amb-solace'],
  performance: DEFAULT_PERFORMANCE,
  withdrawals: DEFAULT_WITHDRAWALS,
};

let state: AmbassadorStoreState = INITIAL_STATE;
let hydratedFromStorage = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function persist() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota/private-mode errors
  }
}

function hydrateOnce() {
  if (hydratedFromStorage || typeof window === 'undefined') return;
  hydratedFromStorage = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<AmbassadorStoreState>;
    if (parsed && typeof parsed === 'object') {
      state = {
        ...INITIAL_STATE,
        ...parsed,
        applications: Array.isArray(parsed.applications)
          ? parsed.applications
          : INITIAL_STATE.applications,
        leaderboard: Array.isArray(parsed.leaderboard)
          ? parsed.leaderboard.map((row) => {
              const seedMatch = SEED_AMBASSADOR_LEADERBOARD.find((s) => s.id === row.id);
              return {
                ...row,
                avatarSrc:
                  row.avatarSrc ||
                  seedMatch?.avatarSrc ||
                  (row.isCurrentUser ? '/ambassador-kit/avatars/user.jpg' : undefined),
              };
            })
          : INITIAL_STATE.leaderboard,
        followedIds: Array.isArray(parsed.followedIds)
          ? parsed.followedIds
          : INITIAL_STATE.followedIds,
        performance: parsed.performance
          ? { ...DEFAULT_PERFORMANCE, ...parsed.performance }
          : DEFAULT_PERFORMANCE,
        withdrawals: Array.isArray(parsed.withdrawals)
          ? parsed.withdrawals
          : DEFAULT_WITHDRAWALS,
      };
    }
  } catch {
    state = INITIAL_STATE;
  }
}

function subscribe(listener: () => void) {
  hydrateOnce();
  listeners.add(listener);

  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      hydratedFromStorage = false;
      hydrateOnce();
      emit();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

function getSnapshot(): AmbassadorStoreState {
  hydrateOnce();
  return state;
}

function getServerSnapshot(): AmbassadorStoreState {
  return INITIAL_STATE;
}

export function useAmbassadorState(): AmbassadorStoreState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function submitAmbassadorApplication(
  input: AmbassadorApplicationInput,
  identity: { userId: string; handle: string },
): AmbassadorApplication {
  hydrateOnce();
  const risk = evaluateFraudRisk(input);
  const recommendedTier: AmbassadorTier =
    input.audienceReach === '100K+'
      ? 'founding'
      : input.audienceReach === '25K – 100K'
        ? 'apex'
        : 'elite';
  const recommendedRate =
    recommendedTier === 'founding' ? 20 : recommendedTier === 'apex' ? 18 : 15;
  const recommendedOkn =
    recommendedTier === 'founding' ? 250000 : recommendedTier === 'apex' ? 185000 : 75000;

  const app: AmbassadorApplication = {
    ...input,
    id: `app-user-${Date.now()}`,
    userId: identity.userId,
    handle: identity.handle.startsWith('@') ? identity.handle : `@${identity.handle}`,
    status: 'pending',
    submittedAt: new Date().toISOString(),
    tier: recommendedTier,
    commissionRatePct: recommendedRate,
    oknAllocation: recommendedOkn,
    fraudScore: risk.score,
    fraudLevel: risk.level,
    fraudFlags: risk.flags,
    isCurrentUser: true,
  };

  // Replace any prior application by the current user
  const withoutOldUserApps = state.applications.filter((a) => !a.isCurrentUser);
  state = {
    ...state,
    status: 'pending',
    currentApplicationId: app.id,
    applications: [app, ...withoutOldUserApps],
  };
  persist();
  emit();
  return app;
}

export function approveAmbassadorApplication(
  applicationId: string,
  offer: {
    tier: AmbassadorTier;
    commissionRatePct: number;
    oknAllocation: number;
    adminNote?: string;
  },
): void {
  hydrateOnce();
  const target = state.applications.find((a) => a.id === applicationId);
  if (!target) return;

  const clampedRate = Math.min(20, Math.max(10, Math.round(offer.commissionRatePct)));
  const safeOkn = Math.max(10000, Math.round(offer.oknAllocation));

  const updatedApps = state.applications.map((a) =>
    a.id === applicationId
      ? {
          ...a,
          status: 'approved' as const,
          reviewedAt: new Date().toISOString(),
          tier: offer.tier,
          commissionRatePct: clampedRate,
          oknAllocation: safeOkn,
          adminNote: offer.adminNote?.trim() || a.adminNote,
        }
      : a,
  );

  const initials = target.fullName
    .split(/\s+/)
    .map((p) => p[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'AM';

  const channels: ('X' | 'TG' | 'YT' | 'DC' | 'WA')[] = [];
  if (target.xUrl.trim()) channels.push('X');
  if (target.telegramUrl.trim()) channels.push('TG');
  if (target.youtubeOrTiktokUrl.trim()) channels.push('YT');
  if (target.discordUrl.trim()) channels.push('DC');
  if (target.whatsappUrl.trim()) channels.push('WA');
  if (channels.length === 0) channels.push('X');

  const isMine = Boolean(target.isCurrentUser || target.id === state.currentApplicationId);
  const volumeUsd = isMine ? DEFAULT_PERFORMANCE.totalSalesGeneratedUsd : 82400;
  const cashUsd = calculateCommissionUsd(volumeUsd, clampedRate);

  const newEntry: AmbassadorLeaderboardEntry = {
    id: isMine ? 'amb-current-user' : `amb-${target.id}`,
    name: target.fullName,
    handle: target.handle,
    initials,
    avatarBg: 'linear-gradient(135deg, #7A12F5 0%, #9333EA 50%, #3B82F6 100%)',
    avatarSrc: isMine ? '/ambassador-kit/avatars/user.jpg' : '/ambassador-kit/avatars/elena.jpg',
    tier: offer.tier,
    commissionRatePct: clampedRate,
    verifiedBuyers: isMine ? DEFAULT_PERFORMANCE.verifiedBuyers : 41,
    conversionRatePct: isMine ? DEFAULT_PERFORMANCE.conversionRatePct : 12.4,
    totalVolumeUsd: volumeUsd,
    cashEarnedUsd: cashUsd,
    oknAllocated: safeOkn,
    channels,
    isCurrentUser: isMine,
  };

  const nextLeaderboard = [
    ...state.leaderboard.filter((row) => row.id !== newEntry.id),
    newEntry,
  ];

  const nextPerformance: AmbassadorPerformanceSnapshot = isMine
    ? {
        ...state.performance,
        tier: offer.tier,
        commissionRatePct: clampedRate,
        totalCashEarnedUsd: cashUsd,
        oknAllocated: safeOkn,
        customOfferNote:
          offer.adminNote?.trim() ||
          `Approved ${offer.tier.toUpperCase()} Top Ambassador offer: ${clampedRate}% cash commission + ${safeOkn.toLocaleString('en-US')} $OKN allocation.`,
      }
    : state.performance;

  state = {
    ...state,
    status: isMine ? 'approved' : state.status,
    applications: updatedApps,
    leaderboard: nextLeaderboard,
    performance: nextPerformance,
  };
  persist();
  emit();
}

export function rejectAmbassadorApplication(applicationId: string, reason?: string): void {
  hydrateOnce();
  const target = state.applications.find((a) => a.id === applicationId);
  if (!target) return;

  const isMine = Boolean(target.isCurrentUser || target.id === state.currentApplicationId);
  const updatedApps = state.applications.map((a) =>
    a.id === applicationId
      ? {
          ...a,
          status: 'rejected' as const,
          reviewedAt: new Date().toISOString(),
          adminNote: reason?.trim() || 'Application requires stronger community verification.',
        }
      : a,
  );

  state = {
    ...state,
    status: isMine ? 'rejected' : state.status,
    applications: updatedApps,
  };
  persist();
  emit();
}

export function toggleFollowAmbassador(id: string): void {
  hydrateOnce();
  const exists = state.followedIds.includes(id);
  const nextFollowed = exists
    ? state.followedIds.filter((item) => item !== id)
    : [...state.followedIds, id];
  state = { ...state, followedIds: nextFollowed };
  persist();
  emit();
}

export function requestStablecoinWithdrawal(input: {
  amountUsd: number;
  asset: 'USDT' | 'USDC' | 'BNB';
  wallet: string;
}): { ok: boolean; error?: string; withdrawal?: AmbassadorWithdrawal } {
  hydrateOnce();
  const amount = Math.round(input.amountUsd * 100) / 100;
  if (!Number.isFinite(amount) || amount < 50) {
    return { ok: false, error: 'Minimum weekly withdrawal is $50.00.' };
  }
  if (amount > state.performance.availableToWithdrawUsd) {
    return { ok: false, error: 'Amount exceeds your available withdrawable balance.' };
  }
  if (!input.wallet.trim() || input.wallet.trim().length < 10) {
    return { ok: false, error: 'Enter a valid payout wallet address.' };
  }

  const withdrawal: AmbassadorWithdrawal = {
    id: `wd-${Date.now().toString().slice(-5)}`,
    asset: input.asset,
    amountUsd: amount,
    wallet:
      input.wallet.trim().length > 14
        ? `${input.wallet.trim().slice(0, 6)}...${input.wallet.trim().slice(-4)}`
        : input.wallet.trim(),
    status: 'scheduled',
    requestedAt: new Date().toISOString(),
  };

  state = {
    ...state,
    performance: {
      ...state.performance,
      availableToWithdrawUsd:
        Math.round((state.performance.availableToWithdrawUsd - amount) * 100) / 100,
      withdrawnToDateUsd:
        Math.round((state.performance.withdrawnToDateUsd + amount) * 100) / 100,
    },
    withdrawals: [withdrawal, ...state.withdrawals],
  };
  persist();
  emit();
  return { ok: true, withdrawal };
}

export type AmbassadorModalMode = 'apply' | 'admin';

export function openAmbassadorModal(mode: AmbassadorModalMode = 'apply'): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(MODAL_EVENT, { detail: { mode } }));
}

export function subscribeAmbassadorModal(
  handler: (mode: AmbassadorModalMode) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (event: Event) => {
    const custom = event as CustomEvent<{ mode?: AmbassadorModalMode }>;
    handler(custom.detail?.mode ?? 'apply');
  };
  window.addEventListener(MODAL_EVENT, listener);
  return () => window.removeEventListener(MODAL_EVENT, listener);
}
