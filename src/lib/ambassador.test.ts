import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_ADMIN_APPLICATIONS,
  SEED_AMBASSADOR_LEADERBOARD,
  calculateCommissionUsd,
  calculateNextMilestone,
  calculateProgramAdminTotals,
  calculateVestingSummary,
  evaluateFraudRisk,
  getAmbassadorChartSeries,
  getFilteredLeaderboard,
  validateAmbassadorApplication,
  type AmbassadorApplicationInput,
} from './ambassador';

const VALID_INPUT: AmbassadorApplicationInput = {
  fullName: 'Alex Morgan',
  email: 'alex.morgan@oknexus.io',
  xUrl: 'https://x.com/alex_okn',
  youtubeOrTiktokUrl: 'https://youtube.com/@alexokn',
  telegramUrl: 'https://t.me/alex_okn_calls',
  discordUrl: 'https://discord.gg/alexokn',
  whatsappUrl: 'https://whatsapp.com/channel/alexokn',
  audienceReach: '25K – 100K',
  message:
    'I host daily BNB Smart Chain and AI trading agent research streams with 40K active members across X and Telegram.',
};

describe('OKNexus Ambassador domain engine', () => {
  it('validates complete application inputs cleanly', () => {
    const res = validateAmbassadorApplication(VALID_INPUT);
    assert.equal(res.valid, true);
    assert.deepEqual(res.errors, {});
  });

  it('rejects missing email, missing links, and short pitch', () => {
    const res = validateAmbassadorApplication({
      ...VALID_INPUT,
      fullName: '',
      email: 'not-an-email',
      xUrl: '',
      youtubeOrTiktokUrl: '',
      telegramUrl: '',
      discordUrl: '',
      whatsappUrl: '',
      message: 'too short',
    });
    assert.equal(res.valid, false);
    assert.ok(res.errors.fullName);
    assert.ok(res.errors.email);
    assert.ok(res.errors.links);
    assert.ok(res.errors.message);
  });

  it('calculates cash commissions accurately up to the 20% cap', () => {
    assert.equal(calculateCommissionUsd(100000, 18), 18000);
    assert.equal(calculateCommissionUsd(124600, 20), 24920);
    // Clamps rate above 20%
    assert.equal(calculateCommissionUsd(10000, 35), 2000);
  });

  it('computes $OKN vesting cliff and linear unlocks accurately', () => {
    const beforeCliff = calculateVestingSummary(120000, 0, 1, 12);
    assert.equal(beforeCliff.unlockedOkn, 0);
    assert.equal(beforeCliff.lockedOkn, 120000);

    const midVest = calculateVestingSummary(120000, 3, 1, 12);
    assert.equal(midVest.unlockedOkn, 30000);
    assert.equal(midVest.lockedOkn, 90000);
    assert.equal(midVest.progressPct, 25);
  });

  it('determines next milestone and remaining sales volume', () => {
    const next = calculateNextMilestone(124600);
    assert.equal(next.currentTargetUsd, 150000);
    assert.equal(next.remainingUsd, 25400);
    assert.equal(next.nextCommissionPct, 18);
    assert.equal(next.isMaxTier, false);

    const maxed = calculateNextMilestone(400000);
    assert.equal(maxed.isMaxTier, true);
    assert.equal(maxed.remainingUsd, 0);
  });

  it('flags disposable emails and spammy pitches in fraud risk scoring', () => {
    const clean = evaluateFraudRisk(VALID_INPUT);
    assert.equal(clean.level, 'low');

    const risky = evaluateFraudRisk({
      ...VALID_INPUT,
      email: 'spammer@mailinator.com',
      youtubeOrTiktokUrl: '',
      telegramUrl: '',
      discordUrl: '',
      whatsappUrl: '',
      audienceReach: '< 5K',
      message: 'I will blast this in 100 airdrop groups for quick money.',
    });
    assert.equal(risky.level, 'high');
    assert.ok(risky.flags.length >= 2);
  });

  it('ranks and filters ambassador leaderboard across tabs, timeframes, and tiers', () => {
    const allCash = getFilteredLeaderboard(SEED_AMBASSADOR_LEADERBOARD, {
      tab: 'cash',
      timeframe: 'all',
    });
    assert.equal(allCash.length, SEED_AMBASSADOR_LEADERBOARD.length);
    assert.equal(allCash[0].rank, 1);
    assert.ok(allCash[0].displayCashUsd >= allCash[1].displayCashUsd);

    const foundingOnly = getFilteredLeaderboard(SEED_AMBASSADOR_LEADERBOARD, {
      tab: 'okn',
      timeframe: '30d',
      tierFilter: 'founding',
    });
    assert.ok(foundingOnly.every((r) => r.tier === 'founding'));
    assert.ok(foundingOnly[0].displayOkn >= foundingOnly[1].displayOkn);
  });

  it('aggregates program admin totals automatically without manual calculation', () => {
    const totals = calculateProgramAdminTotals(
      SEED_ADMIN_APPLICATIONS,
      SEED_AMBASSADOR_LEADERBOARD,
    );
    assert.equal(totals.activeAmbassadors, SEED_AMBASSADOR_LEADERBOARD.length);
    assert.equal(totals.pendingApplications, 3);
    assert.equal(totals.flaggedApplications, 1);
    assert.ok(totals.totalCashCommissionsUsd > 1_000_000);
    assert.ok(totals.totalOknAllocated > 2_000_000);
  });

  it('builds earnings chart series with exact dates, volume, and base/boost commission breakdown', () => {
    const series7d = getAmbassadorChartSeries('7d', 18);
    assert.equal(series7d.length, 7);
    assert.equal(series7d[0].exactDate, 'Mon, Nov 24, 2026');
    assert.equal(series7d[0].tooltipAlign, 'left');
    assert.equal(series7d[3].tooltipAlign, 'center');
    assert.equal(series7d[6].tooltipAlign, 'right');

    const sat = series7d[5];
    assert.equal(sat.volumeUsd, 11200);
    assert.equal(sat.baseRatePct, 15);
    assert.equal(sat.tierBoostRatePct, 3);
    assert.equal(sat.baseCommissionUsd, 1680);
    assert.equal(sat.tierBoostCommissionUsd, 336);
    assert.equal(sat.totalCommissionUsd, 2016);
    assert.equal(sat.baseCommissionUsd + sat.tierBoostCommissionUsd, sat.totalCommissionUsd);
    assert.equal(sat.oknMilestoneBonus, 16800);
  });
});
