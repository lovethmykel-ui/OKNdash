/**
 * lib/ambassador.ts — Pure domain engine for the OKNexus Top Ambassador Program.
 *
 * Keeps all commission math, $OKN vesting schedules, milestone progression,
 * anti-fraud heuristics, application validation, leaderboard ranking, and admin
 * rollup calculations pure and unit-testable with zero DOM/React coupling.
 */

export type AmbassadorStatus = 'none' | 'pending' | 'approved' | 'rejected';
export type AmbassadorTier = 'founding' | 'apex' | 'elite';
export type LeaderboardTab = 'cash' | 'okn' | 'volume';
export type LeaderboardTimeframe = '24h' | '7d' | '30d' | 'all';
export type CreativeCategory = 'all' | 'flyers' | 'videos' | 'banners' | 'brand';

export interface AmbassadorSocialLinks {
  xUrl: string;
  youtubeOrTiktokUrl: string;
  telegramUrl: string;
  discordUrl: string;
  whatsappUrl: string;
}

export interface AmbassadorApplicationInput extends AmbassadorSocialLinks {
  fullName: string;
  email: string;
  audienceReach: '< 5K' | '5K – 25K' | '25K – 100K' | '100K+';
  message: string;
}

export interface AmbassadorApplication extends AmbassadorApplicationInput {
  id: string;
  userId: string;
  handle: string;
  status: Exclude<AmbassadorStatus, 'none'>;
  submittedAt: string;
  reviewedAt?: string;
  tier: AmbassadorTier;
  commissionRatePct: number;
  oknAllocation: number;
  adminNote?: string;
  fraudScore: number;
  fraudLevel: 'low' | 'review' | 'high';
  fraudFlags: string[];
  isCurrentUser?: boolean;
}

export interface AmbassadorLeaderboardEntry {
  id: string;
  name: string;
  handle: string;
  initials: string;
  avatarBg: string;
  avatarSrc?: string;
  tier: AmbassadorTier;
  commissionRatePct: number;
  verifiedBuyers: number;
  conversionRatePct: number;
  totalVolumeUsd: number;
  cashEarnedUsd: number;
  oknAllocated: number;
  channels: ('X' | 'TG' | 'YT' | 'DC' | 'WA')[];
  isCurrentUser?: boolean;
}

export interface RankedAmbassadorRow extends AmbassadorLeaderboardEntry {
  rank: number;
  displayCashUsd: number;
  displayOkn: number;
  displayVolumeUsd: number;
  displayBuyers: number;
}

export interface AmbassadorWithdrawal {
  id: string;
  asset: 'USDT' | 'USDC' | 'BNB';
  amountUsd: number;
  wallet: string;
  status: 'paid' | 'scheduled' | 'processing';
  requestedAt: string;
  txHash?: string;
}

export interface AmbassadorPerformanceSnapshot {
  tier: AmbassadorTier;
  commissionRatePct: number;
  totalSalesGeneratedUsd: number;
  totalCashEarnedUsd: number;
  pendingVerificationUsd: number;
  availableToWithdrawUsd: number;
  withdrawnToDateUsd: number;
  oknAllocated: number;
  oknVestedMonthsElapsed: number;
  oknVestingTotalMonths: number;
  oknCliffMonths: number;
  verifiedBuyers: number;
  totalClicks: number;
  conversionRatePct: number;
  leaderboardRank: number;
  customOfferNote: string;
}

export interface MarketingCreativeAsset {
  id: string;
  title: string;
  category: Exclude<CreativeCategory, 'all'>;
  formatLabel: string;
  dimensions: string;
  fileSize: string;
  previewSrc: string;
  downloadSrc: string;
  downloadFilename: string;
  aspectClass: string;
  captionTemplate: string;
  isVideoPack?: boolean;
  durationLabel?: string;
}

export const FOUNDING_SLOTS_TOTAL = 25;
export const FOUNDING_SLOTS_FILLED = 19;

export const AMBASSADOR_THREE_PILLARS = [
  {
    key: 'cash',
    label: 'CASH',
    headline: 'Immediate earning potential',
    detail: 'Up to 20% verified cash commission paid via weekly USDT, USDC, or BNB withdrawals.',
  },
  {
    key: 'okn',
    label: '$OKN',
    headline: 'Long-term reward allocation',
    detail: 'Performance-based $OKN token allocations plus major sales milestone token bonuses.',
  },
  {
    key: 'status',
    label: 'STATUS',
    headline: 'Exclusive recognition & access',
    detail: 'Official Top Ambassador purple verification checkmark, founding tier status, and direct team access.',
  },
] as const;

export const AMBASSADOR_REWARDS_LIST = [
  'Up to 20% cash commission on verified referral purchases.',
  'Weekly stablecoin withdrawals (USDT / USDC / BNB).',
  'Exclusive performance-based $OKN token allocations.',
  'Additional token bonuses for major sales milestones.',
  'Monthly leaderboard rewards for top-performing ambassadors.',
  'Exclusive campaign opportunities & private product launches.',
  'Official Top Ambassador recognition & purple verified checkmark.',
  'A dedicated Ambassador Lounge dashboard to track every reward.',
  'The opportunity to rise through the ranks and unlock higher earning tiers.',
] as const;

export const AMBASSADOR_TIER_CATALOG: Record<
  AmbassadorTier,
  {
    label: string;
    shortLabel: string;
    commissionRange: string;
    defaultRatePct: number;
    defaultOkn: number;
    minVolumeUsd: number;
    accentColor: string;
  }
> = {
  elite: {
    label: 'Elite Ambassador',
    shortLabel: 'Elite',
    commissionRange: '10% – 15%',
    defaultRatePct: 14,
    defaultOkn: 50000,
    minVolumeUsd: 0,
    accentColor: '#38BDF8',
  },
  apex: {
    label: 'Apex Ambassador',
    shortLabel: 'Apex',
    commissionRange: '16% – 18%',
    defaultRatePct: 17,
    defaultOkn: 125000,
    minVolumeUsd: 50000,
    accentColor: '#A855F7',
  },
  founding: {
    label: 'Founding Top Ambassador',
    shortLabel: 'Founding',
    commissionRange: '18% – 20%',
    defaultRatePct: 20,
    defaultOkn: 250000,
    minVolumeUsd: 150000,
    accentColor: '#F59E0B',
  },
};

export const AMBASSADOR_TERMS_SECTIONS = [
  {
    number: '01',
    title: 'Program Exclusivity & Founding Slots',
    body: 'The OKNexus Top Ambassador Program is a curated partnership for high-impact crypto creators, educators, and community leaders—not an open affiliate link farm. Initial Founding Top Ambassador seats are strictly capped at 25 partners. Every approved creator receives a personalized compensation offer tailored to audience reach, engagement quality, credibility, and conversion potential.',
  },
  {
    number: '02',
    title: 'Cash Commissions (Up to 20%) & Weekly Stablecoin Withdrawals',
    body: 'Approved ambassadors earn between 10% and 20% direct cash commission on verified presale and ecosystem purchases attributed to their unique tracking code. Verified balances become eligible for weekly stablecoin withdrawals (USDT, USDC, or BNB) every Monday once the 7-day anti-fraud settlement window clears.',
  },
  {
    number: '03',
    title: 'Performance-Based $OKN Allocations & Milestone Vesting',
    body: 'In addition to cash earnings, ambassadors receive performance-based $OKN token allocations and milestone bonuses at $25K, $75K, $150K, and $300K in verified sales volume. Token allocations follow a transparent 1-month cliff and 12-month linear vesting schedule tracked live inside the Ambassador Lounge.',
  },
  {
    number: '04',
    title: 'Transparent Reporting & Real-Time Attribution',
    body: 'Every ambassador receives full transparency inside Ambassador Lounge: total sales generated, total cash earned, balances pending verification, amount available to withdraw, total $OKN allocated and vested, and the exact threshold required to unlock the next commission tier or bonus.',
  },
  {
    number: '05',
    title: 'Anti-Fraud Enforcement & Authentic Promotion',
    body: 'Self-referrals, wash-buying, bot traffic, incentivized fake signups, impersonation of official OKNexus team accounts, or misleading price guarantees are strictly prohibited. All conversions undergo automated wallet-graph and velocity verification; confirmed fraudulent conversions void associated pending payouts and may result in program removal.',
  },
  {
    number: '06',
    title: 'Brand Stewardship, Verification & Revocation',
    body: 'Approved ambassadors are awarded the official OKNexus Purple Verification Checkmark and access to official marketing creatives (flyers, ad banners, and short-form video kits). Ambassadors agree to disclose partner relationships transparently in accordance with local regulations and represent OKNexus accurately.',
  },
] as const;

export const MILESTONE_LADDER = [
  { targetUsd: 25000, label: 'Bronze Impact', bonusOkn: 15000, commissionPct: 14 },
  { targetUsd: 75000, label: 'Silver Impact', bonusOkn: 35000, commissionPct: 16 },
  { targetUsd: 150000, label: 'Apex Impact', bonusOkn: 65000, commissionPct: 18 },
  { targetUsd: 300000, label: 'Founding Legend', bonusOkn: 150000, commissionPct: 20 },
] as const;

export const SEED_AMBASSADOR_LEADERBOARD: readonly AmbassadorLeaderboardEntry[] = [
  {
    id: 'amb-solace',
    name: 'Solace',
    handle: '@solace_alpha',
    initials: 'SO',
    avatarBg: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
    avatarSrc: '/ambassador-kit/avatars/solace.jpg',
    tier: 'founding',
    commissionRatePct: 20,
    verifiedBuyers: 412,
    conversionRatePct: 18.4,
    totalVolumeUsd: 1763746,
    cashEarnedUsd: 352749.21,
    oknAllocated: 620000,
    channels: ['X', 'TG', 'YT'],
  },
  {
    id: 'amb-kaito',
    name: 'Kaito.eth',
    handle: '@kaito_signals',
    initials: 'KA',
    avatarBg: 'linear-gradient(135deg, #7A12F5 0%, #4F46E5 100%)',
    avatarSrc: '/ambassador-kit/avatars/kaito.jpg',
    tier: 'founding',
    commissionRatePct: 20,
    verifiedBuyers: 268,
    conversionRatePct: 16.2,
    totalVolumeUsd: 976677,
    cashEarnedUsd: 195335.4,
    oknAllocated: 410000,
    channels: ['X', 'TG', 'DC'],
  },
  {
    id: 'amb-karl',
    name: 'k4rl',
    handle: '@k4rl_defi',
    initials: 'K4',
    avatarBg: 'linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)',
    avatarSrc: '/ambassador-kit/avatars/marcus.jpg',
    tier: 'founding',
    commissionRatePct: 19,
    verifiedBuyers: 234,
    conversionRatePct: 15.1,
    totalVolumeUsd: 896297,
    cashEarnedUsd: 170296.53,
    oknAllocated: 345000,
    channels: ['X', 'DC', 'WA'],
  },
  {
    id: 'amb-manamoon',
    name: 'ManaMoon',
    handle: '@manamoon_hq',
    initials: 'MM',
    avatarBg: 'linear-gradient(135deg, #EC4899 0%, #8B5CF6 100%)',
    avatarSrc: '/ambassador-kit/avatars/user.jpg',
    tier: 'apex',
    commissionRatePct: 18,
    verifiedBuyers: 141,
    conversionRatePct: 14.3,
    totalVolumeUsd: 492340,
    cashEarnedUsd: 88621.2,
    oknAllocated: 215000,
    channels: ['YT', 'X', 'TG'],
  },
  {
    id: 'amb-nightowl',
    name: 'The Night Owl',
    handle: '@nightowl_calls',
    initials: 'NO',
    avatarBg: 'linear-gradient(135deg, #10B981 0%, #0D9488 100%)',
    avatarSrc: '/ambassador-kit/avatars/nightowl.jpg',
    tier: 'apex',
    commissionRatePct: 18,
    verifiedBuyers: 118,
    conversionRatePct: 13.7,
    totalVolumeUsd: 382190,
    cashEarnedUsd: 68794.2,
    oknAllocated: 180000,
    channels: ['TG', 'X'],
  },
  {
    id: 'amb-elena',
    name: 'Elena Vance',
    handle: '@elena_onchain',
    initials: 'EV',
    avatarBg: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
    avatarSrc: '/ambassador-kit/avatars/elena.jpg',
    tier: 'apex',
    commissionRatePct: 17,
    verifiedBuyers: 96,
    conversionRatePct: 12.9,
    totalVolumeUsd: 298400,
    cashEarnedUsd: 50728.0,
    oknAllocated: 145000,
    channels: ['X', 'YT', 'DC'],
  },
  {
    id: 'amb-sora',
    name: 'Sora Capital',
    handle: '@sora_research',
    initials: 'SC',
    avatarBg: 'linear-gradient(135deg, #F97316 0%, #EF4444 100%)',
    avatarSrc: '/ambassador-kit/avatars/kaito.jpg',
    tier: 'apex',
    commissionRatePct: 16,
    verifiedBuyers: 84,
    conversionRatePct: 11.8,
    totalVolumeUsd: 245200,
    cashEarnedUsd: 39232.0,
    oknAllocated: 118000,
    channels: ['TG', 'WA', 'X'],
  },
  {
    id: 'amb-marcus',
    name: 'Marcus Sterling',
    handle: '@msterling_web3',
    initials: 'MS',
    avatarBg: 'linear-gradient(135deg, #14B8A6 0%, #0284C7 100%)',
    avatarSrc: '/ambassador-kit/avatars/marcus.jpg',
    tier: 'elite',
    commissionRatePct: 15,
    verifiedBuyers: 63,
    conversionRatePct: 11.2,
    totalVolumeUsd: 184900,
    cashEarnedUsd: 27735.0,
    oknAllocated: 92000,
    channels: ['X', 'DC'],
  },
  {
    id: 'amb-aria',
    name: 'Aria Chen',
    handle: '@ariachen_crypto',
    initials: 'AC',
    avatarBg: 'linear-gradient(135deg, #A855F7 0%, #EC4899 100%)',
    avatarSrc: '/ambassador-kit/avatars/solace.jpg',
    tier: 'elite',
    commissionRatePct: 15,
    verifiedBuyers: 58,
    conversionRatePct: 10.6,
    totalVolumeUsd: 162100,
    cashEarnedUsd: 24315.0,
    oknAllocated: 78000,
    channels: ['YT', 'TG'],
  },
  {
    id: 'amb-tariq',
    name: 'Tariq Al-Rashid',
    handle: '@tariq_bnb',
    initials: 'TA',
    avatarBg: 'linear-gradient(135deg, #3B82F6 0%, #6366F1 100%)',
    avatarSrc: '/ambassador-kit/avatars/nightowl.jpg',
    tier: 'elite',
    commissionRatePct: 14,
    verifiedBuyers: 47,
    conversionRatePct: 9.8,
    totalVolumeUsd: 138400,
    cashEarnedUsd: 19376.0,
    oknAllocated: 64000,
    channels: ['TG', 'WA'],
  },
];

export const SEED_ADMIN_APPLICATIONS: readonly AmbassadorApplication[] = [
  {
    id: 'app-seed-1',
    userId: 'usr-creator-01',
    fullName: 'Devon Brooks',
    handle: '@devon_alpha',
    email: 'devon@alphacalls.io',
    xUrl: 'https://x.com/devon_alpha',
    youtubeOrTiktokUrl: 'https://youtube.com/@devonalpha',
    telegramUrl: 'https://t.me/devon_alpha_calls',
    discordUrl: 'https://discord.gg/devonalpha',
    whatsappUrl: '',
    audienceReach: '25K – 100K',
    message:
      'Running a 48K Telegram & X Web3 research desk focused on BNB Smart Chain presales and AI trading agents. Ready to host weekly spaces and video walkthroughs for $OKN.',
    status: 'pending',
    submittedAt: '2026-11-28T16:20:00.000Z',
    tier: 'apex',
    commissionRatePct: 18,
    oknAllocation: 125000,
    fraudScore: 8,
    fraudLevel: 'low',
    fraudFlags: [],
  },
  {
    id: 'app-seed-2',
    userId: 'usr-creator-02',
    fullName: 'Lina Takahashi',
    handle: '@lina_defi',
    email: 'lina@defidigest.co',
    xUrl: 'https://x.com/lina_defi',
    youtubeOrTiktokUrl: 'https://tiktok.com/@lina_defi',
    telegramUrl: 'https://t.me/linadefi',
    discordUrl: '',
    whatsappUrl: 'https://whatsapp.com/channel/linadefi',
    audienceReach: '100K+',
    message:
      'Creator of DeFi Digest (115K cross-platform followers in APAC). Looking to become a Founding Top Ambassador with bilingual short-form reels and live AMA breakdowns.',
    status: 'pending',
    submittedAt: '2026-11-28T21:45:00.000Z',
    tier: 'founding',
    commissionRatePct: 20,
    oknAllocation: 220000,
    fraudScore: 12,
    fraudLevel: 'low',
    fraudFlags: [],
  },
  {
    id: 'app-seed-3',
    userId: 'usr-creator-03',
    fullName: 'QuickFlip Promo',
    handle: '@quickflip_99',
    email: 'promo99@mailinator.com',
    xUrl: 'https://x.com/quickflip_99',
    youtubeOrTiktokUrl: '',
    telegramUrl: '',
    discordUrl: '',
    whatsappUrl: '',
    audienceReach: '< 5K',
    message: 'Send me link I will post in 50 airdrop groups today for instant payout.',
    status: 'pending',
    submittedAt: '2026-11-29T01:10:00.000Z',
    tier: 'elite',
    commissionRatePct: 12,
    oknAllocation: 25000,
    fraudScore: 74,
    fraudLevel: 'high',
    fraudFlags: [
      'Disposable email domain detected',
      'Single unverified channel with <5K reach',
      'Bulk airdrop spam wording detected in pitch',
    ],
  },
];

export const AMBASSADOR_MARKETING_ASSETS: readonly MarketingCreativeAsset[] = [
  {
    id: 'kit-flyer-launch',
    title: 'OKNexus Top Ambassador Launch Flyer',
    category: 'flyers',
    formatLabel: 'JPG · 3:4 Portrait',
    dimensions: '1536 × 2048 px',
    fileSize: '813 KB',
    previewSrc: '/ambassador-kit/okn-ambassador-flyer.jpg',
    downloadSrc: '/ambassador-kit/okn-ambassador-flyer.jpg',
    downloadFilename: 'OKNexus-Ambassador-Launch-Flyer.jpg',
    aspectClass: 'aspect-[3/4]',
    captionTemplate:
      'Building with @OKNexus — Stage 1 $OKN Presale is live at $0.05 with AI Trading & Polymarket Copy Agents. Join via my official ambassador link: {LINK}',
  },
  {
    id: 'kit-banner-presale',
    title: 'Stage 1 Presale Widescreen Ad Banner',
    category: 'banners',
    formatLabel: 'JPG · 16:9 Banner',
    dimensions: '2048 × 1152 px',
    fileSize: '732 KB',
    previewSrc: '/ambassador-kit/okn-presale-banner.jpg',
    downloadSrc: '/ambassador-kit/okn-presale-banner.jpg',
    downloadFilename: 'OKNexus-Stage1-Presale-Banner-16x9.jpg',
    aspectClass: 'aspect-video',
    captionTemplate:
      'Stage 1 $OKN Presale is live at $0.05 on BNB Smart Chain. Early access + OK Points 1:1 claim before Stage 2 price step-up: {LINK}',
  },
  {
    id: 'kit-video-reel',
    title: 'Short-Form Reel / TikTok / Shorts Cover & Script Pack',
    category: 'videos',
    formatLabel: '9:16 Vertical Pack',
    dimensions: '1080 × 1920 px',
    fileSize: '635 KB',
    previewSrc: '/ambassador-kit/okn-reel-cover.jpg',
    downloadSrc: '/ambassador-kit/okn-reel-cover.jpg',
    downloadFilename: 'OKNexus-ShortForm-Reel-Cover-9x16.jpg',
    aspectClass: 'aspect-[9/16]',
    isVideoPack: true,
    durationLabel: '30s Hook Script Included',
    captionTemplate:
      'Why smart traders are watching $OKN right now: 0% tax BEP-20 + live AI Polymarket whale copy-trading. Full walkthrough + early entry: {LINK}',
  },
  {
    id: 'kit-square-community',
    title: 'Community Announcement Square Ad (Telegram / X / Discord)',
    category: 'banners',
    formatLabel: 'JPG · 1:1 Square',
    dimensions: '1536 × 1536 px',
    fileSize: '700 KB',
    previewSrc: '/ambassador-kit/okn-social-square.jpg',
    downloadSrc: '/ambassador-kit/okn-social-square.jpg',
    downloadFilename: 'OKNexus-Community-Square-Ad-1x1.jpg',
    aspectClass: 'aspect-square',
    captionTemplate:
      'Official OKNexus Top Ambassador drop: lock in $OKN at $0.05 in Stage 1 and earn daily OK Points on BSC. Start here: {LINK}',
  },
  {
    id: 'kit-brand-white-logo',
    title: 'OKNexus Official White Brand Mark (Transparent PNG)',
    category: 'brand',
    formatLabel: 'PNG · Alpha Transparent',
    dimensions: '917 × 895 px',
    fileSize: '13 KB',
    previewSrc: '/brand/oknexus-logo-white.png',
    downloadSrc: '/brand/oknexus-logo-white.png',
    downloadFilename: 'OKNexus-White-Logo-Transparent.png',
    aspectClass: 'aspect-square',
    captionTemplate:
      'Official OKNexus verified brand mark for dark overlays, YouTube thumbnails, X banners, and stream graphics.',
  },
  {
    id: 'kit-brand-color-logo',
    title: 'OKNexus Full-Color Emblem & 3D Coin Pack',
    category: 'brand',
    formatLabel: 'PNG · Transparent Emblem',
    dimensions: '917 × 895 px',
    fileSize: '42 KB',
    previewSrc: '/brand/OKN_logo_transparent.png',
    downloadSrc: '/brand/OKN_logo_transparent.png',
    downloadFilename: 'OKNexus-Official-Color-Logo.png',
    aspectClass: 'aspect-square',
    captionTemplate:
      'Official full-color OKNexus emblem for newsletters, partner decks, and community cover banners.',
  },
];

const TIMEFRAME_MULTIPLIER: Record<LeaderboardTimeframe, number> = {
  '24h': 0.045,
  '7d': 0.22,
  '30d': 0.64,
  all: 1,
};

const DISPOSABLE_EMAIL_DOMAINS = [
  'mailinator.com',
  'guerrillamail.com',
  'tempmail.com',
  '10minutemail.com',
  'yopmail.com',
];

const SPAM_PHRASES = ['airdrop groups', 'bot traffic', 'fake signups', 'wash trade', 'guaranteed 100x'];

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 160) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function isPlausibleLinkOrHandle(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('@') && trimmed.length >= 3) return true;
  if (/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmed)) return true;
  if (/^(t\.me|x\.com|twitter\.com|discord\.gg|discord\.com|youtube\.com|youtu\.be|tiktok\.com|instagram\.com|chat\.whatsapp\.com|whatsapp\.com)\/[^\s]+$/i.test(trimmed)) {
    return true;
  }
  return false;
}

export function validateAmbassadorApplication(
  input: AmbassadorApplicationInput,
): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  if (!input.fullName.trim() || input.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your name or creator alias.';
  }

  if (!isValidEmail(input.email)) {
    errors.email = 'Please provide a valid contact email address.';
  }

  const linkEntries: [keyof AmbassadorSocialLinks, string][] = [
    ['xUrl', input.xUrl],
    ['youtubeOrTiktokUrl', input.youtubeOrTiktokUrl],
    ['telegramUrl', input.telegramUrl],
    ['discordUrl', input.discordUrl],
    ['whatsappUrl', input.whatsappUrl],
  ];

  let populatedValidCount = 0;
  for (const [key, raw] of linkEntries) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (!isPlausibleLinkOrHandle(trimmed)) {
      errors[key] = 'Enter a valid URL (https://...) or @handle.';
    } else {
      populatedValidCount += 1;
    }
  }

  if (populatedValidCount === 0) {
    errors.links = 'Provide at least one social media or community link (X, Telegram, Discord, WhatsApp, or YouTube/TikTok).';
  }

  const trimmedMessage = input.message.trim();
  if (trimmedMessage.length < 20) {
    errors.message = 'Please share a brief message (at least 20 characters) about your audience and growth plan.';
  } else if (trimmedMessage.length > 1000) {
    errors.message = 'Message must be 1,000 characters or fewer.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function evaluateFraudRisk(input: AmbassadorApplicationInput): {
  score: number;
  level: 'low' | 'review' | 'high';
  flags: string[];
} {
  let score = 5;
  const flags: string[] = [];

  const emailDomain = input.email.trim().toLowerCase().split('@')[1] ?? '';
  if (DISPOSABLE_EMAIL_DOMAINS.includes(emailDomain)) {
    score += 45;
    flags.push('Disposable email domain detected');
  }

  const filledLinks = [
    input.xUrl,
    input.youtubeOrTiktokUrl,
    input.telegramUrl,
    input.discordUrl,
    input.whatsappUrl,
  ].filter((v) => v.trim().length > 0).length;

  if (filledLinks <= 1 && input.audienceReach === '< 5K') {
    score += 18;
    flags.push('Single channel with <5K reported reach');
  }

  const lowerMsg = input.message.toLowerCase();
  for (const phrase of SPAM_PHRASES) {
    if (lowerMsg.includes(phrase)) {
      score += 30;
      flags.push(`High-risk phrasing detected: "${phrase}"`);
      break;
    }
  }

  const clamped = Math.min(100, Math.max(0, score));
  const level = clamped >= 60 ? 'high' : clamped >= 25 ? 'review' : 'low';
  return { score: clamped, level, flags };
}

export function calculateCommissionUsd(verifiedVolumeUsd: number, ratePct: number): number {
  const safeVol = Math.max(0, verifiedVolumeUsd);
  const safeRate = Math.min(20, Math.max(0, ratePct));
  return Math.round(safeVol * (safeRate / 100) * 100) / 100;
}

export function calculateVestingSummary(
  totalOknAllocated: number,
  monthsElapsed: number,
  cliffMonths = 1,
  totalMonths = 12,
): {
  unlockedOkn: number;
  lockedOkn: number;
  progressPct: number;
  monthlyUnlockOkn: number;
} {
  const total = Math.max(0, Math.round(totalOknAllocated));
  const safeTotalMonths = Math.max(1, totalMonths);
  const monthlyUnlockOkn = Math.round(total / safeTotalMonths);

  if (monthsElapsed < cliffMonths) {
    return { unlockedOkn: 0, lockedOkn: total, progressPct: 0, monthlyUnlockOkn };
  }

  const ratio = Math.min(1, monthsElapsed / safeTotalMonths);
  const unlockedOkn = Math.round(total * ratio);
  const lockedOkn = Math.max(0, total - unlockedOkn);
  const progressPct = Math.round(ratio * 100);
  return { unlockedOkn, lockedOkn, progressPct, monthlyUnlockOkn };
}

export function calculateNextMilestone(verifiedVolumeUsd: number): {
  currentTargetUsd: number;
  remainingUsd: number;
  progressPct: number;
  bonusOkn: number;
  nextCommissionPct: number;
  label: string;
  isMaxTier: boolean;
} {
  const volume = Math.max(0, verifiedVolumeUsd);
  for (const step of MILESTONE_LADDER) {
    if (volume < step.targetUsd) {
      const remainingUsd = Math.max(0, Math.round(step.targetUsd - volume));
      const progressPct = Math.min(99, Math.round((volume / step.targetUsd) * 100));
      return {
        currentTargetUsd: step.targetUsd,
        remainingUsd,
        progressPct,
        bonusOkn: step.bonusOkn,
        nextCommissionPct: step.commissionPct,
        label: step.label,
        isMaxTier: false,
      };
    }
  }
  const top = MILESTONE_LADDER[MILESTONE_LADDER.length - 1];
  return {
    currentTargetUsd: top.targetUsd,
    remainingUsd: 0,
    progressPct: 100,
    bonusOkn: top.bonusOkn,
    nextCommissionPct: top.commissionPct,
    label: top.label,
    isMaxTier: true,
  };
}

export function getFilteredLeaderboard(
  entries: readonly AmbassadorLeaderboardEntry[],
  options: {
    tab: LeaderboardTab;
    timeframe: LeaderboardTimeframe;
    tierFilter?: AmbassadorTier | 'all';
    search?: string;
  },
): RankedAmbassadorRow[] {
  const mult = TIMEFRAME_MULTIPLIER[options.timeframe] ?? 1;
  const search = (options.search ?? '').trim().toLowerCase();

  const filtered = entries.filter((entry) => {
    if (options.tierFilter && options.tierFilter !== 'all' && entry.tier !== options.tierFilter) {
      return false;
    }
    if (search) {
      return (
        entry.name.toLowerCase().includes(search) ||
        entry.handle.toLowerCase().includes(search) ||
        entry.tier.toLowerCase().includes(search)
      );
    }
    return true;
  });

  const projected = filtered.map((entry, idx) => {
    // Deterministic slight rank variance across shorter windows so timeframe switching feels alive
    const drift = options.timeframe === 'all' ? 1 : 0.92 + ((idx * 37) % 19) / 100;
    const factor = mult * drift;
    const displayVolumeUsd = Math.round(entry.totalVolumeUsd * factor);
    const displayCashUsd =
      options.timeframe === 'all'
        ? entry.cashEarnedUsd
        : calculateCommissionUsd(displayVolumeUsd, entry.commissionRatePct);
    const displayOkn = Math.round(entry.oknAllocated * (options.timeframe === 'all' ? 1 : Math.max(0.08, factor)));
    const displayBuyers = Math.max(1, Math.round(entry.verifiedBuyers * factor));

    return {
      ...entry,
      rank: 0,
      displayCashUsd,
      displayOkn,
      displayVolumeUsd,
      displayBuyers,
    };
  });

  projected.sort((a, b) => {
    if (options.tab === 'okn') return b.displayOkn - a.displayOkn;
    if (options.tab === 'volume') return b.displayVolumeUsd - a.displayVolumeUsd;
    return b.displayCashUsd - a.displayCashUsd;
  });

  return projected.map((row, index) => ({
    ...row,
    rank: index + 1,
  }));
}

export function calculateProgramAdminTotals(
  applications: readonly AmbassadorApplication[],
  leaderboard: readonly AmbassadorLeaderboardEntry[],
): {
  activeAmbassadors: number;
  pendingApplications: number;
  flaggedApplications: number;
  totalVolumeUsd: number;
  totalCashCommissionsUsd: number;
  totalOknAllocated: number;
  avgCommissionRatePct: number;
} {
  const activeAmbassadors = leaderboard.length;
  const pendingApplications = applications.filter((a) => a.status === 'pending').length;
  const flaggedApplications = applications.filter(
    (a) => a.status === 'pending' && a.fraudLevel !== 'low',
  ).length;
  const totalVolumeUsd = leaderboard.reduce((sum, r) => sum + r.totalVolumeUsd, 0);
  const totalCashCommissionsUsd =
    Math.round(leaderboard.reduce((sum, r) => sum + r.cashEarnedUsd, 0) * 100) / 100;
  const totalOknAllocated = leaderboard.reduce((sum, r) => sum + r.oknAllocated, 0);
  const avgCommissionRatePct =
    activeAmbassadors > 0
      ? Math.round(
          (leaderboard.reduce((sum, r) => sum + r.commissionRatePct, 0) / activeAmbassadors) * 10,
        ) / 10
      : 0;

  return {
    activeAmbassadors,
    pendingApplications,
    flaggedApplications,
    totalVolumeUsd,
    totalCashCommissionsUsd,
    totalOknAllocated,
    avgCommissionRatePct,
  };
}

export function formatUsd(amount: number, opts?: { signed?: boolean; compact?: boolean }): string {
  const abs = Math.abs(amount);
  const sign = opts?.signed ? (amount >= 0 ? '+' : '-') : amount < 0 ? '-' : '';
  if (opts?.compact && abs >= 1_000_000) {
    return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  }
  if (opts?.compact && abs >= 10_000) {
    return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  }
  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCompactOkn(amount: number): string {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(2)}M $OKN`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(amount >= 100_000 ? 0 : 1)}K $OKN`;
  return `${amount.toLocaleString('en-US')} $OKN`;
}

export type AmbassadorChartWindow = '7d' | '30d' | '90d';

export interface AmbassadorChartRawPoint {
  label: string;
  exactDate: string;
  volumeUsd: number;
  buyers: number;
}

export interface AmbassadorChartPointBreakdown extends AmbassadorChartRawPoint {
  index: number;
  xPct: number;
  tooltipAlign: 'left' | 'center' | 'right';
  commissionRatePct: number;
  baseRatePct: number;
  tierBoostRatePct: number;
  baseCommissionUsd: number;
  tierBoostCommissionUsd: number;
  totalCommissionUsd: number;
  oknMilestoneBonus: number;
  avgOrderUsd: number;
}

export const AMBASSADOR_EARNINGS_SERIES_RAW: Record<
  AmbassadorChartWindow,
  readonly AmbassadorChartRawPoint[]
> = {
  '7d': [
    { label: 'Mon', exactDate: 'Mon, Nov 24, 2026', volumeUsd: 4200, buyers: 6 },
    { label: 'Tue', exactDate: 'Tue, Nov 25, 2026', volumeUsd: 6850, buyers: 9 },
    { label: 'Wed', exactDate: 'Wed, Nov 26, 2026', volumeUsd: 5400, buyers: 7 },
    { label: 'Thu', exactDate: 'Thu, Nov 27, 2026', volumeUsd: 9100, buyers: 12 },
    { label: 'Fri', exactDate: 'Fri, Nov 28, 2026', volumeUsd: 7900, buyers: 10 },
    { label: 'Sat', exactDate: 'Sat, Nov 29, 2026', volumeUsd: 11200, buyers: 14 },
    { label: 'Sun', exactDate: 'Sun, Nov 30, 2026', volumeUsd: 10450, buyers: 13 },
  ],
  '30d': [
    { label: 'Wk 1', exactDate: 'Nov 1 – Nov 7, 2026', volumeUsd: 22400, buyers: 14 },
    { label: 'Wk 2', exactDate: 'Nov 8 – Nov 14, 2026', volumeUsd: 28900, buyers: 16 },
    { label: 'Wk 3', exactDate: 'Nov 15 – Nov 21, 2026', volumeUsd: 34200, buyers: 18 },
    { label: 'Wk 4', exactDate: 'Nov 22 – Nov 30, 2026', volumeUsd: 39100, buyers: 20 },
  ],
  '90d': [
    { label: 'Sep', exactDate: 'Sep 1 – Sep 30, 2026', volumeUsd: 28500, buyers: 17 },
    { label: 'Oct', exactDate: 'Oct 1 – Oct 31, 2026', volumeUsd: 44800, buyers: 24 },
    { label: 'Nov', exactDate: 'Nov 1 – Nov 30, 2026', volumeUsd: 51300, buyers: 27 },
  ],
};

export function getAmbassadorChartSeries(
  window: AmbassadorChartWindow,
  commissionRatePct: number,
): AmbassadorChartPointBreakdown[] {
  const raw = AMBASSADOR_EARNINGS_SERIES_RAW[window] ?? AMBASSADOR_EARNINGS_SERIES_RAW['7d'];
  const clampedRate = Math.max(0, Math.min(20, commissionRatePct));
  const baseRatePct = Math.min(15, clampedRate);
  const tierBoostRatePct = Math.max(0, Math.round((clampedRate - baseRatePct) * 100) / 100);

  return raw.map((pt, index) => {
    const count = raw.length;
    const xPct = count > 1 ? Math.round((index / (count - 1)) * 1000) / 10 : 50;
    const tooltipAlign: 'left' | 'center' | 'right' =
      xPct <= 22 ? 'left' : xPct >= 78 ? 'right' : 'center';

    const totalCommissionUsd = calculateCommissionUsd(pt.volumeUsd, clampedRate);
    const baseCommissionUsd = calculateCommissionUsd(pt.volumeUsd, baseRatePct);
    const tierBoostCommissionUsd =
      Math.round((totalCommissionUsd - baseCommissionUsd) * 100) / 100;
    const oknMilestoneBonus = Math.round(pt.volumeUsd * 1.5);
    const avgOrderUsd = Math.round(pt.volumeUsd / Math.max(1, pt.buyers));

    return {
      ...pt,
      index,
      xPct,
      tooltipAlign,
      commissionRatePct: clampedRate,
      baseRatePct,
      tierBoostRatePct,
      baseCommissionUsd,
      tierBoostCommissionUsd,
      totalCommissionUsd,
      oknMilestoneBonus,
      avgOrderUsd,
    };
  });
}

export function buildSmoothChartGeometry(
  points: readonly { x: number; y: number }[],
  baselineY: number,
  samples = 24,
): { linePath: string; areaPath: string } {
  if (points.length === 0) {
    return { linePath: '', areaPath: '' };
  }
  const safeSamples = Math.max(2, samples);
  if (points.length === 1) {
    const pt = points[0];
    const coords: string[] = [];
    for (let s = 0; s <= safeSamples; s++) {
      coords.push(`${s === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`);
    }
    const linePath = coords.join(' ');
    const areaPath = `${linePath} L ${pt.x.toFixed(1)} ${baselineY.toFixed(1)} L ${pt.x.toFixed(1)} ${baselineY.toFixed(1)} Z`;
    return { linePath, areaPath };
  }

  const startX = points[0].x;
  const endX = points[points.length - 1].x;
  const spanX = endX - startX;
  const sampled: { x: number; y: number }[] = [];

  for (let s = 0; s <= safeSamples; s++) {
    const ratio = s / safeSamples;
    const x = startX + ratio * spanX;
    // Locate enclosing segment
    let segIdx = 0;
    for (let i = 0; i < points.length - 1; i++) {
      if (x >= points[i].x && x <= points[i + 1].x) {
        segIdx = i;
        break;
      }
    }
    const p0 = points[segIdx];
    const p1 = points[Math.min(points.length - 1, segIdx + 1)];
    const segSpan = p1.x - p0.x;
    const localT = segSpan > 0 ? Math.min(1, Math.max(0, (x - p0.x) / segSpan)) : 0;
    // Cosine-eased interpolation for smooth curves through each data point
    const smoothT = (1 - Math.cos(localT * Math.PI)) / 2;
    const y = p0.y + (p1.y - p0.y) * smoothT;
    sampled.push({ x, y });
  }

  const linePath = sampled
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${endX.toFixed(1)} ${baselineY.toFixed(1)} L ${startX.toFixed(1)} ${baselineY.toFixed(1)} Z`;
  return { linePath, areaPath };
}


