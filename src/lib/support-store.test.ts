import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  TELEGRAM_SUPPORT_BOT_URL,
  appendReplyToTicket,
  createInitialSupportTickets,
  createTicketRecord,
  markTicketResolved,
  validateNewTicketInput,
} from './support-store';

describe('support-store domain logic', () => {
  it('exposes the official OKNexus Telegram support bot URL', () => {
    assert.equal(TELEGRAM_SUPPORT_BOT_URL, 'https://t.me/OKNexus_support_bot');
  });

  it('validates new ticket inputs including screenshot-only evidence', () => {
    assert.equal(
      validateNewTicketInput({
        subject: 'Hi',
        category: 'deposit',
        message: 'Need help with deposit',
      }).valid,
      false,
    );

    assert.equal(
      validateNewTicketInput({
        subject: 'Deposit missing',
        category: 'deposit',
        message: '',
        attachments: [],
      }).valid,
      false,
    );

    assert.equal(
      validateNewTicketInput({
        subject: 'Deposit receipt proof',
        category: 'deposit',
        message: '',
        attachments: [
          {
            id: 'att-1',
            name: 'receipt.png',
            mimeType: 'image/png',
            dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
          },
        ],
      }).valid,
      true,
    );
  });

  it('creates a ticket with screenshot evidence and appends replies', () => {
    const initial = createInitialSupportTickets();
    const created = createTicketRecord(initial, {
      subject: 'Pending BNB withdrawal',
      category: 'withdrawal',
      message: 'Attached my wallet screenshot',
      attachments: [
        {
          id: 'att-w1',
          name: 'withdrawal-proof.png',
          mimeType: 'image/png',
          dataUrl: 'data:image/png;base64,AAA',
        },
      ],
    });

    assert.equal(created.status, 'open');
    assert.equal(created.category, 'withdrawal');
    assert.equal(created.messages[0]?.attachments?.length, 1);
    assert.equal(created.messages[0]?.attachments?.[0]?.name, 'withdrawal-proof.png');

    const withReply = appendReplyToTicket(created, {
      text: 'Adding second screenshot',
      attachments: [
        {
          id: 'att-w2',
          name: 'tx-hash.png',
          mimeType: 'image/png',
          dataUrl: 'data:image/png;base64,BBB',
        },
      ],
    });

    assert.equal(withReply.messages.length, created.messages.length + 1);
    assert.equal(withReply.messages.at(-1)?.attachments?.[0]?.name, 'tx-hash.png');
  });

  it('marks a ticket resolved and flags resolution notification for the user', () => {
    const initial = createInitialSupportTickets();
    const openTicket = initial.find((t) => t.status === 'open')!;
    const resolved = markTicketResolved(openTicket);

    assert.equal(resolved.status, 'resolved');
    assert.equal(resolved.unreadByUser, true);
    assert.equal(resolved.resolutionNotified, true);
    assert.ok(resolved.resolvedAt);
    assert.match(resolved.messages.at(-1)?.text ?? '', /taken care of|resolved/i);
  });
});
