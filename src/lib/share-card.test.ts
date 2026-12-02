import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  OKNEXUS_WHITE_LOGO_PATH,
  buildShareCardModel,
  buildShareCardQueryString,
  buildSocialSharePayload,
  parseShareCardQueryParams,
  resolveShareCardVariant,
  type ShareCardUserInput,
} from './share-card';

const DEMO_USER: ShareCardUserInput = {
  displayName: 'Alex Web3',
  handle: '@alex_web3',
  avatarUrl: '/avatar.png',
  initials: 'AW',
  referralCode: 'OKN9912',
  portfolioUsd: 1428.5,
  referralUsd: 142.5,
  okPoints: 135,
  streakDays: 6,
  inviteCount: 14,
  tierLabel: 'Tier 2 · 10%',
};

describe('share-card logic & ShareCardOverride', () => {
  it('exposes the pure white OKNexus logo path', () => {
    assert.equal(OKNEXUS_WHITE_LOGO_PATH, '/brand/oknexus-logo-white.png');
  });

  it('resolves wallet and portfolio routes to portfolio variant', () => {
    assert.equal(resolveShareCardVariant('/en/app/portfolio'), 'portfolio');
    assert.equal(resolveShareCardVariant('/en/app/wallet'), 'portfolio');
    assert.equal(resolveShareCardVariant('/en/app/referral'), 'referrals');
    assert.equal(resolveShareCardVariant('/en/app/settings'), 'profile');
  });

  it('builds default portfolio model when no override is supplied', () => {
    const model = buildShareCardModel(DEMO_USER, 'portfolio', '30d', 'usd');
    assert.equal(model.badgeLabel, 'Portfolio');
    assert.equal(model.headlineValue, '$1,428.50');
    assert.equal(model.subMetrics.length, 3);
    assert.match(model.shareSummary, /OKNexus/);
  });

  it('applies ShareCardOverride from individual asset or activity cards', () => {
    const model = buildShareCardModel(DEMO_USER, 'portfolio', '7d', 'usd', {
      badgeLabel: 'BNB Smart Chain',
      headlineValue: '1.45 BNB',
      deltaLabel: '$870.00 USD · +4.2% (24h)',
      subMetrics: [
        { label: 'USD Value', value: '$870.00', tone: 'emerald' },
        { label: 'Network', value: 'BEP-20 (BSC)' },
        { label: 'Allocation', value: '60.9% Vault', tone: 'purple' },
      ],
      shareSummary: 'Holding 1.45 BNB ($870.00) in my OKNexus BSC Custody Vault!',
    });

    assert.equal(model.badgeLabel, 'BNB Smart Chain');
    assert.equal(model.headlineValue, '1.45 BNB');
    assert.equal(model.deltaLabel, '$870.00 USD · +4.2% (24h)');
    assert.equal(model.subMetrics[0]?.value, '$870.00');
    assert.equal(
      model.shareSummary,
      'Holding 1.45 BNB ($870.00) in my OKNexus BSC Custody Vault!',
    );
  });

  it('round-trips share card query params and sanitizes invalid values', () => {
    const model = buildShareCardModel(DEMO_USER, 'referrals', '7d', 'usd');
    const qs = buildShareCardQueryString({ user: DEMO_USER, model, showRefCode: true });
    const parsed = parseShareCardQueryParams(Object.fromEntries(new URLSearchParams(qs)));

    assert.equal(parsed.variant, 'referrals');
    assert.equal(parsed.timeframe, '7d');
    assert.equal(parsed.handle, '@alex_web3');
    assert.equal(parsed.headlineValue, '$142.50');
    assert.equal(parsed.referralCode, 'OKN9912');
    assert.equal(parsed.showRefCode, true);
    assert.equal(parsed.subMetrics.length, 3);
    assert.equal(
      model.subMetrics.find((metric) => metric.label === 'Commission')?.value,
      '10%',
    );

    const sanitized = parseShareCardQueryParams({
      v: 'unknown',
      tf: '999d',
      h: '   ',
      showRef: '0',
    });
    assert.equal(sanitized.variant, 'portfolio');
    assert.equal(sanitized.timeframe, '24h');
    assert.equal(sanitized.handle, '@okn_member');
    assert.equal(sanitized.showRefCode, false);
  });

  it('builds social share payload with rich OG-image share URL and caption text', () => {
    const model = buildShareCardModel(DEMO_USER, 'portfolio', '24h', 'usd');
    const payload = buildSocialSharePayload({
      origin: 'https://okndash.vercel.app/',
      user: DEMO_USER,
      model,
      showRefCode: true,
    });

    assert.ok(payload.sharePageUrl.startsWith('https://okndash.vercel.app/share?'));
    assert.ok(payload.ogImageUrl.startsWith('https://okndash.vercel.app/api/share-card/image?'));
    assert.ok(payload.fullCaption.includes(model.shareSummary));
    assert.ok(payload.fullCaption.includes(payload.sharePageUrl));
    assert.ok(payload.xCaption.includes('#OKNexus'));
    assert.ok(payload.xCaption.includes(payload.sharePageUrl));
    assert.ok(payload.telegramCaption.includes(model.shareSummary));
    assert.ok(payload.telegramCaption.includes(payload.sharePageUrl));
    assert.ok(payload.xShareUrl.includes(encodeURIComponent(payload.sharePageUrl)));
    assert.ok(payload.telegramShareUrl.includes(encodeURIComponent(payload.sharePageUrl)));
    assert.equal(payload.filename, 'oknexus-portfolio-24h.png');

    const hiddenRefPayload = buildSocialSharePayload({
      origin: 'https://okndash.vercel.app',
      user: DEMO_USER,
      model,
      showRefCode: false,
    });
    assert.equal(hiddenRefPayload.caption.includes('OKN9912'), false);
    assert.equal(hiddenRefPayload.sharePageUrl.includes('showRef=0'), true);
  });
});
