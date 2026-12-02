import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isScreenshotBounce,
  isScreenshotKeyEvent,
  resolveScreenshotRouteVariant,
  shouldTriggerScreenshotPopup,
} from './screenshot-detector';

describe('screenshot-detector pure logic', () => {
  it('detects PrintScreen, macOS Cmd+Shift+3/4/5 (including shifted symbols), and Win+Shift+S', () => {
    assert.equal(isScreenshotKeyEvent({ key: 'PrintScreen' }), true);
    assert.equal(isScreenshotKeyEvent({ code: 'PrintScreen' }), true);
    assert.equal(isScreenshotKeyEvent({ keyCode: 44 }), true);
    assert.equal(isScreenshotKeyEvent({ key: 'Screenshot' }), true);
    assert.equal(
      isScreenshotKeyEvent({ metaKey: true, shiftKey: true, key: '$', code: 'Digit4' }),
      true,
    );
    assert.equal(
      isScreenshotKeyEvent({ metaKey: true, shiftKey: true, key: '#', code: 'Digit3' }),
      true,
    );
    assert.equal(
      isScreenshotKeyEvent({ metaKey: true, shiftKey: true, key: '%', code: 'Digit5' }),
      true,
    );
    assert.equal(
      isScreenshotKeyEvent({ metaKey: true, shiftKey: true, key: 'S', code: 'KeyS' }),
      true,
    );
    assert.equal(
      isScreenshotKeyEvent({ metaKey: true, shiftKey: false, key: 'c', code: 'KeyC' }),
      false,
    );
    assert.equal(isScreenshotKeyEvent({ key: 'Enter', code: 'Enter' }), false);
  });

  it('validates mobile/OS focus and visibility bounce timing windows accurately', () => {
    assert.equal(isScreenshotBounce(5, 'blur-focus'), false);
    assert.equal(isScreenshotBounce(180, 'blur-focus'), true);
    assert.equal(isScreenshotBounce(2400, 'blur-focus'), true);
    assert.equal(isScreenshotBounce(6000, 'blur-focus'), false);

    assert.equal(isScreenshotBounce(10, 'visibility'), false);
    assert.equal(isScreenshotBounce(450, 'visibility'), true);
    assert.equal(isScreenshotBounce(3800, 'visibility'), true);
    assert.equal(isScreenshotBounce(9000, 'visibility'), false);
  });

  it('enforces cooldown and suppresses duplicates when modal or prompt is open', () => {
    assert.equal(
      shouldTriggerScreenshotPopup({
        isModalOpen: false,
        isPromptOpen: false,
        nowMs: 10_000,
        lastTriggeredMs: 0,
      }),
      true,
    );
    assert.equal(
      shouldTriggerScreenshotPopup({
        isModalOpen: true,
        isPromptOpen: false,
        nowMs: 20_000,
        lastTriggeredMs: 0,
      }),
      false,
    );
    assert.equal(
      shouldTriggerScreenshotPopup({
        isModalOpen: false,
        isPromptOpen: true,
        nowMs: 20_000,
        lastTriggeredMs: 0,
      }),
      false,
    );
    assert.equal(
      shouldTriggerScreenshotPopup({
        isModalOpen: false,
        isPromptOpen: false,
        nowMs: 12_000,
        lastTriggeredMs: 10_000,
      }),
      false,
    );
    assert.equal(
      shouldTriggerScreenshotPopup({
        isModalOpen: false,
        isPromptOpen: false,
        nowMs: 20_000,
        lastTriggeredMs: 10_000,
      }),
      true,
    );
  });

  it('resolves authenticated app routes and ignores public/login routes', () => {
    assert.equal(resolveScreenshotRouteVariant('/en/app/portfolio'), 'portfolio');
    assert.equal(resolveScreenshotRouteVariant('/app/wallet'), 'portfolio');
    assert.equal(resolveScreenshotRouteVariant('/en/app/buy'), 'portfolio');
    assert.equal(resolveScreenshotRouteVariant('/en/app/referral'), 'referrals');
    assert.equal(resolveScreenshotRouteVariant('/en/app/ambassador-lounge'), 'referrals');
    assert.equal(resolveScreenshotRouteVariant('/en/app/leaderboard'), 'referrals');
    assert.equal(resolveScreenshotRouteVariant('/en/app/settings'), 'profile');
    assert.equal(resolveScreenshotRouteVariant('/login'), null);
    assert.equal(resolveScreenshotRouteVariant('/'), null);
  });
});
