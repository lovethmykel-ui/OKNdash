import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_SUPPORT_TICKETS,
  buildContextualSupportReply,
  calculateUnreadSupportCount,
  validateSupportTicketInput,
} from './support-messaging';

describe('OKNexus Internal Support Messaging Engine', () => {
  it('validates support ticket subject and message length', () => {
    const invalid = validateSupportTicketInput({
      category: 'deposit',
      subject: 'Hi',
      message: 'short',
    });
    assert.equal(invalid.valid, false);
    assert.ok(invalid.errors.subject);
    assert.ok(invalid.errors.message);

    const valid = validateSupportTicketInput({
      category: 'deposit',
      subject: 'USDT Deposit on BSC Confirmation',
      message: 'I sent 500 USDT from my BSC wallet and want to confirm my Stage 1 bonus.',
      txHashOrRef: '0x1234abcd',
      amountLabel: '500 USDT',
    });
    assert.equal(valid.valid, true);
    assert.deepEqual(valid.errors, {});
  });

  it('calculates total unread support messages accurately across threads', () => {
    const unread = calculateUnreadSupportCount(SEED_SUPPORT_TICKETS);
    assert.equal(unread, 2);
  });

  it('generates contextual specialist replies for deposit and withdrawal inquiries', () => {
    const depReply = buildContextualSupportReply(
      'deposit',
      'My 500 USDT deposit is pending confirmation',
      '0x998877',
      '500 USDT',
    );
    assert.equal(depReply.senderName, 'Elena Vance');
    assert.ok(depReply.body.includes('500 USDT'));
    assert.ok(depReply.body.includes('0x998877'));

    const wdReply = buildContextualSupportReply(
      'withdrawal',
      'When will my weekly withdrawal arrive?',
      '0xAb3F',
      '$1,200 USDT',
    );
    assert.equal(wdReply.senderName, 'Marcus Sterling');
    assert.ok(wdReply.body.includes('$1,200 USDT'));
  });
});
