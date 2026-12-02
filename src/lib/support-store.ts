'use client';

import { useSyncExternalStore } from 'react';
import { toast } from 'sonner';

export const TELEGRAM_SUPPORT_BOT_URL = 'https://t.me/OKNexus_support_bot';
export const SUPPORT_STORAGE_KEY = 'okn_support_tickets_v2';

export type SupportCategory = 'deposit' | 'withdrawal' | 'account' | 'other';
export type SupportTicketStatus = 'open' | 'resolved';

export interface SupportAttachment {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  sizeBytes?: number;
}

export interface SupportMessage {
  id: string;
  sender: 'user' | 'agent' | 'system';
  text: string;
  createdAt: string;
  attachments?: SupportAttachment[];
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: SupportCategory;
  status: SupportTicketStatus;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
  unreadByUser: boolean;
  resolutionNotified: boolean;
  messages: SupportMessage[];
}

export interface SupportState {
  tickets: SupportTicket[];
  modalOpen: boolean;
  activeTicketId: string | null;
}

export const SUPPORT_CATEGORY_LABELS: Record<SupportCategory, string> = {
  deposit: 'Deposit',
  withdrawal: 'Withdrawal',
  account: 'Account',
  other: 'Other',
};

const SAMPLE_SCREENSHOT_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="280" viewBox="0 0 520 280">
    <rect width="520" height="280" rx="18" fill="#0B0E17"/>
    <rect x="16" y="16" width="488" height="248" rx="12" fill="#131826" stroke="#262E45" stroke-width="1.5"/>
    <circle cx="42" cy="44" r="10" fill="#7A12F5"/>
    <text x="62" y="49" fill="#F5F5F7" font-family="system-ui, sans-serif" font-size="14" font-weight="700">BSC Transaction Receipt</text>
    <text x="420" y="49" fill="#34D399" font-family="monospace" font-size="12" font-weight="700">CONFIRMED</text>
    <line x1="32" y1="68" x2="488" y2="68" stroke="#22293E" stroke-width="1"/>
    <text x="32" y="102" fill="#8E96B0" font-family="system-ui, sans-serif" font-size="12">Tx Hash</text>
    <text x="150" y="102" fill="#E2E8F0" font-family="monospace" font-size="12">0x94f2...c81b4e29a0d</text>
    <text x="32" y="136" fill="#8E96B0" font-family="system-ui, sans-serif" font-size="12">Network</text>
    <text x="150" y="136" fill="#E2E8F0" font-family="system-ui, sans-serif" font-size="12" font-weight="600">BNB Smart Chain (BEP-20)</text>
    <text x="32" y="170" fill="#8E96B0" font-family="system-ui, sans-serif" font-size="12">Amount</text>
    <text x="150" y="170" fill="#F59E0B" font-family="monospace" font-size="14" font-weight="700">1.2500 BNB ($750.00)</text>
    <text x="32" y="204" fill="#8E96B0" font-family="system-ui, sans-serif" font-size="12">Block</text>
    <text x="150" y="204" fill="#E2E8F0" font-family="monospace" font-size="12">#41,892,104 (18 confirmations)</text>
  </svg>`,
)}`;

export function createInitialSupportTickets(): SupportTicket[] {
  return [
    {
      id: 'OKN-402',
      subject: 'BNB deposit confirmation #0x94f2',
      category: 'deposit',
      status: 'open',
      createdAt: '2026-11-30T14:20:00.000Z',
      updatedAt: '2026-11-30T14:26:00.000Z',
      resolvedAt: null,
      unreadByUser: false,
      resolutionNotified: false,
      messages: [
        {
          id: 'msg-402-1',
          sender: 'user',
          text: 'Hi team, I sent 1.25 BNB from my wallet on BSC. Attached the transaction screenshot for verification.',
          createdAt: '2026-11-30T14:20:00.000Z',
          attachments: [
            {
              id: 'att-402-1',
              name: 'bsc-deposit-0x94f2.png',
              mimeType: 'image/svg+xml',
              dataUrl: SAMPLE_SCREENSHOT_SVG,
              sizeBytes: 38400,
            },
          ],
        },
        {
          id: 'msg-402-2',
          sender: 'agent',
          text: 'Thanks for sharing the screenshot. We located transaction 0x94f2...a0d on BNB Smart Chain and are syncing your vault balance now.',
          createdAt: '2026-11-30T14:26:00.000Z',
        },
      ],
    },
    {
      id: 'OKN-389',
      subject: 'Withdrawal address whitelist check',
      category: 'withdrawal',
      status: 'resolved',
      createdAt: '2026-11-28T09:10:00.000Z',
      updatedAt: '2026-11-28T09:42:00.000Z',
      resolvedAt: '2026-11-28T09:42:00.000Z',
      unreadByUser: true,
      resolutionNotified: true,
      messages: [
        {
          id: 'msg-389-1',
          sender: 'user',
          text: 'Please verify my updated BEP-20 payout address for instant BNB referral withdrawals.',
          createdAt: '2026-11-28T09:10:00.000Z',
        },
        {
          id: 'msg-389-2',
          sender: 'agent',
          text: 'Your BEP-20 payout address has been verified and whitelisted. Your issue has been taken care of and instant withdrawals are active.',
          createdAt: '2026-11-28T09:42:00.000Z',
        },
      ],
    },
  ];
}

export function validateNewTicketInput(input: {
  subject: string;
  category: SupportCategory;
  message: string;
  attachments?: SupportAttachment[];
}): { valid: boolean; error?: string } {
  const subject = input.subject.trim();
  const message = input.message.trim();
  const hasAttachments = Boolean(input.attachments && input.attachments.length > 0);
  if (subject.length < 3) {
    return { valid: false, error: 'Please enter a short subject (at least 3 characters).' };
  }
  if (message.length < 3 && !hasAttachments) {
    return {
      valid: false,
      error: 'Please describe your issue or attach a screenshot.',
    };
  }
  return { valid: true };
}

export function createTicketRecord(
  existingTickets: SupportTicket[],
  input: {
    subject: string;
    category: SupportCategory;
    message: string;
    attachments?: SupportAttachment[];
    nowIso?: string;
  },
): SupportTicket {
  const now = input.nowIso ?? new Date().toISOString();
  const nextNumber = 403 + existingTickets.length;
  const id = `OKN-${nextNumber}`;
  const attachments = input.attachments && input.attachments.length > 0 ? input.attachments : undefined;
  const userMessage: SupportMessage = {
    id: `msg-${id}-1`,
    sender: 'user',
    text: input.message.trim() || 'Attached screenshot evidence.',
    createdAt: now,
    attachments,
  };
  const ackMessage: SupportMessage = {
    id: `msg-${id}-2`,
    sender: 'agent',
    text: attachments
      ? `Ticket #${id} received with ${attachments.length} screenshot${attachments.length > 1 ? 's' : ''}. Our support desk is reviewing your evidence and will notify you once resolved.`
      : `Ticket #${id} received. Our support desk is reviewing your request and will notify you once resolved.`,
    createdAt: now,
  };

  return {
    id,
    subject: input.subject.trim(),
    category: input.category,
    status: 'open',
    createdAt: now,
    updatedAt: now,
    resolvedAt: null,
    unreadByUser: false,
    resolutionNotified: false,
    messages: [userMessage, ackMessage],
  };
}

export function appendReplyToTicket(
  ticket: SupportTicket,
  input: {
    text: string;
    sender?: 'user' | 'agent';
    attachments?: SupportAttachment[];
    nowIso?: string;
  },
): SupportTicket {
  const now = input.nowIso ?? new Date().toISOString();
  const attachments = input.attachments && input.attachments.length > 0 ? input.attachments : undefined;
  const msg: SupportMessage = {
    id: `msg-${ticket.id}-${ticket.messages.length + 1}-${Date.now()}`,
    sender: input.sender ?? 'user',
    text: input.text.trim() || (attachments ? 'Attached screenshot evidence.' : ''),
    createdAt: now,
    attachments,
  };
  return {
    ...ticket,
    status: 'open',
    updatedAt: now,
    messages: [...ticket.messages, msg],
  };
}

export function markTicketResolved(
  ticket: SupportTicket,
  resolutionNote?: string,
  nowIso?: string,
): SupportTicket {
  const now = nowIso ?? new Date().toISOString();
  const note =
    resolutionNote?.trim() ||
    `Your issue regarding "${ticket.subject}" has been resolved and taken care of. Please let us know if you need anything else.`;
  const resolutionMessage: SupportMessage = {
    id: `msg-${ticket.id}-resolved-${ticket.messages.length + 1}`,
    sender: 'agent',
    text: note,
    createdAt: now,
  };
  return {
    ...ticket,
    status: 'resolved',
    updatedAt: now,
    resolvedAt: now,
    unreadByUser: true,
    resolutionNotified: true,
    messages: [...ticket.messages, resolutionMessage],
  };
}

// ---------------------------------------------------------------------------
// Reactive Client Store
// ---------------------------------------------------------------------------

let state: SupportState = {
  tickets: createInitialSupportTickets(),
  modalOpen: false,
  activeTicketId: 'OKN-402',
};

let initializedFromStorage = false;
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function persistTickets(tickets: SupportTicket[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SUPPORT_STORAGE_KEY, JSON.stringify(tickets));
  } catch {
    // Ignore storage quota errors when large data URLs are attached
  }
}

function hydrateFromStorageOnce() {
  if (initializedFromStorage || typeof window === 'undefined') return;
  initializedFromStorage = true;
  try {
    const raw = window.localStorage.getItem(SUPPORT_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as SupportTicket[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      state = {
        ...state,
        tickets: parsed,
        activeTicketId: parsed[0]?.id ?? null,
      };
    }
  } catch {
    // Keep default seeded tickets
  }
}

export function getSupportState(): SupportState {
  hydrateFromStorageOnce();
  return state;
}

export function subscribeSupportStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const SERVER_SNAPSHOT: SupportState = {
  tickets: createInitialSupportTickets(),
  modalOpen: false,
  activeTicketId: 'OKN-402',
};

export function useSupportStore(): SupportState {
  return useSyncExternalStore(
    subscribeSupportStore,
    getSupportState,
    () => SERVER_SNAPSHOT,
  );
}

export function openSupportModal(ticketId?: string | null) {
  hydrateFromStorageOnce();
  const targetId = ticketId ?? null;

  const nextTickets = targetId
    ? state.tickets.map((t) => (t.id === targetId ? { ...t, unreadByUser: false } : t))
    : state.tickets;

  state = {
    ...state,
    tickets: nextTickets,
    modalOpen: true,
    activeTicketId: targetId,
  };
  persistTickets(state.tickets);
  emitChange();
}

export function closeSupportModal() {
  state = {
    ...state,
    modalOpen: false,
  };
  emitChange();
}

export function selectSupportTicket(ticketId: string | null) {
  hydrateFromStorageOnce();
  const nextTickets = ticketId
    ? state.tickets.map((t) => (t.id === ticketId ? { ...t, unreadByUser: false } : t))
    : state.tickets;
  state = {
    ...state,
    tickets: nextTickets,
    activeTicketId: ticketId,
  };
  persistTickets(state.tickets);
  emitChange();
}

export function submitSupportTicket(input: {
  subject: string;
  category: SupportCategory;
  message: string;
  attachments?: SupportAttachment[];
}): { ok: boolean; error?: string; ticket?: SupportTicket } {
  hydrateFromStorageOnce();
  const check = validateNewTicketInput(input);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }
  const ticket = createTicketRecord(state.tickets, input);
  const nextTickets = [ticket, ...state.tickets];
  state = {
    ...state,
    tickets: nextTickets,
    activeTicketId: ticket.id,
  };
  persistTickets(nextTickets);
  emitChange();
  return { ok: true, ticket };
}

export function replyToSupportTicket(
  ticketId: string,
  input: {
    text: string;
    attachments?: SupportAttachment[];
  },
): { ok: boolean; error?: string } {
  hydrateFromStorageOnce();
  const hasText = input.text.trim().length > 0;
  const hasAttachments = Boolean(input.attachments && input.attachments.length > 0);
  if (!hasText && !hasAttachments) {
    return { ok: false, error: 'Enter a message or attach a screenshot.' };
  }
  const nextTickets = state.tickets.map((t) =>
    t.id === ticketId ? appendReplyToTicket(t, input) : t,
  );
  state = {
    ...state,
    tickets: nextTickets,
  };
  persistTickets(nextTickets);
  emitChange();
  return { ok: true };
}

export function resolveSupportTicketWithNotification(
  ticketId: string,
  resolutionNote?: string,
) {
  hydrateFromStorageOnce();
  let resolvedTicket: SupportTicket | null = null;
  const nextTickets = state.tickets.map((t) => {
    if (t.id !== ticketId) return t;
    resolvedTicket = markTicketResolved(t, resolutionNote);
    return resolvedTicket;
  });
  state = {
    ...state,
    tickets: nextTickets,
  };
  persistTickets(nextTickets);
  emitChange();

  if (resolvedTicket) {
    const t = resolvedTicket as SupportTicket;
    toast.success(`Issue Resolved (${t.id})`, {
      description: `Your ${SUPPORT_CATEGORY_LABELS[t.category].toLowerCase()} issue "${t.subject}" has been taken care of.`,
    });
  }
}

export function markAllSupportNotificationsRead() {
  hydrateFromStorageOnce();
  const nextTickets = state.tickets.map((t) => ({ ...t, unreadByUser: false }));
  state = {
    ...state,
    tickets: nextTickets,
  };
  persistTickets(nextTickets);
  emitChange();
}
