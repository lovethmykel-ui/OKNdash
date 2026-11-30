/**
 * src/lib/support-messaging.ts
 *
 * Pure domain logic + reactive client store for the OKNexus Internal Support
 * Messaging System (Deposits, Withdrawals, Wallet & Security, Ambassador/Referrals, General).
 *
 * Enables users to:
 *  - Open structured support tickets regarding account issues (deposit, withdrawal, etc.)
 *  - Send messages in an active conversation thread
 *  - Receive contextual support specialist replies in real time
 *  - Track unread reply badges in the top-bar Profile dropdown menu ("Support")
 */

import { useSyncExternalStore } from 'react';

export type SupportIssueCategory =
  | 'deposit'
  | 'withdrawal'
  | 'wallet'
  | 'ambassador'
  | 'general';

export type SupportTicketStatus = 'open' | 'replied' | 'resolved';

export interface SupportMessage {
  id: string;
  sender: 'user' | 'support';
  senderName: string;
  senderRole?: string;
  body: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  code: string;
  category: SupportIssueCategory;
  subject: string;
  status: SupportTicketStatus;
  txHashOrRef?: string;
  amountLabel?: string;
  unreadCount: number;
  updatedAt: string;
  messages: SupportMessage[];
}

export interface CreateSupportTicketInput {
  category: SupportIssueCategory;
  subject: string;
  message: string;
  txHashOrRef?: string;
  amountLabel?: string;
}

export const SUPPORT_CATEGORY_META: Record<
  SupportIssueCategory,
  {
    label: string;
    shortLabel: string;
    accentColor: string;
    specialistName: string;
    specialistRole: string;
    placeholderSubject: string;
    placeholderRef: string;
  }
> = {
  deposit: {
    label: 'Deposit & Presale Purchase',
    shortLabel: 'Deposit',
    accentColor: '#10B981',
    specialistName: 'Elena Vance',
    specialistRole: 'Treasury & Deposit Verification Desk',
    placeholderSubject: 'e.g. USDT deposit on BSC not credited yet',
    placeholderRef: 'Optional Tx Hash (0x...)',
  },
  withdrawal: {
    label: 'Withdrawal & Payouts',
    shortLabel: 'Withdrawal',
    accentColor: '#7A12F5',
    specialistName: 'Marcus Sterling',
    specialistRole: 'Payouts & Settlement Specialist',
    placeholderSubject: 'e.g. Weekly USDT withdrawal batch status',
    placeholderRef: 'Optional Payout Wallet or Batch ID',
  },
  wallet: {
    label: 'Wallet Binding & 2FA Security',
    shortLabel: 'Wallet & 2FA',
    accentColor: '#0EA5E9',
    specialistName: 'Kaito Tanaka',
    specialistRole: 'Account Security & Wallet Desk',
    placeholderSubject: 'e.g. Need to update bound BSC wallet address',
    placeholderRef: 'Optional Wallet Address (0x...)',
  },
  ambassador: {
    label: 'Ambassador & Referral Rewards',
    shortLabel: 'Ambassador',
    accentColor: '#F59E0B',
    specialistName: 'Aria Chen',
    specialistRole: 'Ambassador Partnerships Desk',
    placeholderSubject: 'e.g. Referral buyer commission attribution inquiry',
    placeholderRef: 'Optional Referral Code or Handle',
  },
  general: {
    label: 'General Account Issue',
    shortLabel: 'Account',
    accentColor: '#8B5CF6',
    specialistName: 'Sophia Laurent',
    specialistRole: 'OKNexus Senior Account Support',
    placeholderSubject: 'e.g. Question about my Stage 1 token allocation',
    placeholderRef: 'Optional Reference ID',
  },
};

export const SEED_SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: 'sup-4821',
    code: '#SUP-4821',
    category: 'withdrawal',
    subject: 'Weekly USDT Withdrawal Settlement Status',
    status: 'replied',
    txHashOrRef: '0xAb3F...6B5c',
    amountLabel: '$1,250.00 USDT',
    unreadCount: 1,
    updatedAt: '12m ago',
    messages: [
      {
        id: 'msg-101',
        sender: 'user',
        senderName: 'You',
        body: 'Hi Support, I scheduled a $1,250.00 USDT commission withdrawal to my BSC wallet 0xAb3F...6B5c. Could you confirm when the settlement transaction will broadcast?',
        createdAt: 'Today · 14:18',
      },
      {
        id: 'msg-102',
        sender: 'support',
        senderName: 'Marcus Sterling',
        senderRole: 'Payouts & Settlement Specialist',
        body: 'Hello! I verified your withdrawal request (#WD-901) for $1,250.00 USDT on BNB Smart Chain. Your payout has passed anti-fraud clearance and is queued in the priority settlement batch. You will see the on-chain tx hash in your wallet within the next 2 hours. Let me know if you need anything else!',
        createdAt: 'Today · 14:24',
      },
    ],
  },
  {
    id: 'sup-4790',
    code: '#SUP-4790',
    category: 'deposit',
    subject: 'Stage 1 BNB Presale Deposit Confirmation',
    status: 'replied',
    txHashOrRef: '0x74c9...91e2',
    amountLabel: '2.50 BNB',
    unreadCount: 1,
    updatedAt: '2h ago',
    messages: [
      {
        id: 'msg-201',
        sender: 'user',
        senderName: 'You',
        body: 'I deposited 2.50 BNB for the Stage 1 presale (tx: 0x74c9...91e2). My balance updated, just confirming my +15% Stage 1 bonus $OKN tokens are locked in.',
        createdAt: 'Today · 11:40',
      },
      {
        id: 'msg-202',
        sender: 'support',
        senderName: 'Elena Vance',
        senderRole: 'Treasury & Deposit Verification Desk',
        body: 'Confirmed! Your 2.50 BNB deposit (tx 0x74c9...91e2) finalized at block #41,928,104. Both your base $OKN allocation and the +15% Stage 1 bonus tokens are credited to your account ledger and visible under Holdings.',
        createdAt: 'Today · 11:46',
      },
    ],
  },
  {
    id: 'sup-4712',
    code: '#SUP-4712',
    category: 'wallet',
    subject: 'BSC Receiving Wallet & 2FA Verification Check',
    status: 'resolved',
    txHashOrRef: '0xAb3F...6B5c',
    unreadCount: 0,
    updatedAt: 'Yesterday',
    messages: [
      {
        id: 'msg-301',
        sender: 'user',
        senderName: 'You',
        body: 'Can you confirm my bound BSC wallet and TOTP 2FA are properly configured for Merkle claim releases?',
        createdAt: 'Yesterday · 16:05',
      },
      {
        id: 'msg-302',
        sender: 'support',
        senderName: 'Kaito Tanaka',
        senderRole: 'Account Security & Wallet Desk',
        body: 'Your BSC wallet (0xAb3F...6B5c) is verified and bound to your profile with active 2FA protection. Your account is 100% ready for Merkle claims and stablecoin withdrawals.',
        createdAt: 'Yesterday · 16:12',
      },
    ],
  },
];

export function validateSupportTicketInput(input: CreateSupportTicketInput): {
  valid: boolean;
  errors: Partial<Record<'subject' | 'message', string>>;
} {
  const errors: Partial<Record<'subject' | 'message', string>> = {};
  if (!input.subject || input.subject.trim().length < 4) {
    errors.subject = 'Please enter a brief subject (at least 4 characters).';
  }
  if (!input.message || input.message.trim().length < 10) {
    errors.message = 'Please describe your account issue (at least 10 characters).';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildContextualSupportReply(
  category: SupportIssueCategory,
  userMessage: string,
  txHashOrRef?: string,
  amountLabel?: string,
): {
  senderName: string;
  senderRole: string;
  body: string;
} {
  const meta = SUPPORT_CATEGORY_META[category] ?? SUPPORT_CATEGORY_META.general;
  const refNote = txHashOrRef?.trim()
    ? ` (Reference: ${txHashOrRef.trim()})`
    : '';
  const amountNote = amountLabel?.trim() ? ` for ${amountLabel.trim()}` : '';
  const lower = userMessage.toLowerCase();

  if (category === 'deposit' || lower.includes('deposit') || lower.includes('buy')) {
    return {
      senderName: meta.specialistName,
      senderRole: meta.specialistRole,
      body: `Thank you for reaching out to the Deposit Desk. We have logged your inquiry${amountNote}${refNote} and verified your BNB Smart Chain ledger state. On-chain presale deposits finalize after 3 block confirmations and automatically credit your $OKN balance. Please reply here if you would like a direct transaction receipt export.`,
    };
  }

  if (category === 'withdrawal' || lower.includes('withdraw') || lower.includes('payout')) {
    return {
      senderName: meta.specialistName,
      senderRole: meta.specialistRole,
      body: `We have checked your payout queue${amountNote}${refNote}. Your withdrawal request is verified and scheduled for settlement to your bound BSC address. As soon as the treasury batch broadcasts, the transaction hash will appear here and in your Wallet history.`,
    };
  }

  if (category === 'wallet' || lower.includes('wallet') || lower.includes('2fa')) {
    return {
      senderName: meta.specialistName,
      senderRole: meta.specialistRole,
      body: `Our Account Security desk has reviewed your profile${refNote}. Your wallet binding and security settings are active. If you need to rotate your bound BSC address or reset 2FA, reply with your verification code and we will assist immediately.`,
    };
  }

  if (category === 'ambassador' || lower.includes('ambassador') || lower.includes('commission')) {
    return {
      senderName: meta.specialistName,
      senderRole: meta.specialistRole,
      body: `Thanks for contacting the Ambassador Partnerships Desk${refNote}. Your referral tracking link and commission rate are active, and all verified presale purchases settle directly to your withdrawable stablecoin balance.`,
    };
  }

  return {
    senderName: meta.specialistName,
    senderRole: meta.specialistRole,
    body: `Thank you for contacting OKNexus Support${amountNote}${refNote}. An account specialist has reviewed your message and updated your ticket. Please let us know if you have any additional details to share.`,
  };
}

export function calculateUnreadSupportCount(tickets: readonly SupportTicket[]): number {
  return tickets.reduce((sum, ticket) => sum + Math.max(0, ticket.unreadCount), 0);
}

// ============================================================================
// Client Store with localStorage persistence
// ============================================================================

export interface SupportMessagingState {
  tickets: SupportTicket[];
  activeTicketId: string;
}

const STORAGE_KEY = 'okn-support-messaging-v1';

const DEFAULT_STATE: SupportMessagingState = {
  tickets: SEED_SUPPORT_TICKETS,
  activeTicketId: SEED_SUPPORT_TICKETS[0].id,
};

let currentState: SupportMessagingState = DEFAULT_STATE;
let initializedFromStorage = false;
const listeners = new Set<() => void>();

function loadFromStorage() {
  if (initializedFromStorage || typeof window === 'undefined') return;
  initializedFromStorage = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<SupportMessagingState>;
    if (Array.isArray(parsed.tickets) && parsed.tickets.length > 0) {
      currentState = {
        tickets: parsed.tickets,
        activeTicketId: parsed.activeTicketId ?? parsed.tickets[0].id,
      };
    }
  } catch {
    // keep default state
  }
}

function persistState(next: SupportMessagingState) {
  currentState = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }
  listeners.forEach((listener) => listener());
}

export function subscribeSupportMessaging(listener: () => void): () => void {
  loadFromStorage();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSupportMessagingSnapshot(): SupportMessagingState {
  loadFromStorage();
  return currentState;
}

export function getSupportMessagingServerSnapshot(): SupportMessagingState {
  return DEFAULT_STATE;
}

export function useSupportMessaging(): SupportMessagingState {
  return useSyncExternalStore(
    subscribeSupportMessaging,
    getSupportMessagingSnapshot,
    getSupportMessagingServerSnapshot,
  );
}

export function selectSupportTicket(ticketId: string) {
  loadFromStorage();
  const nextTickets = currentState.tickets.map((t) =>
    t.id === ticketId ? { ...t, unreadCount: 0 } : t,
  );
  persistState({
    tickets: nextTickets,
    activeTicketId: ticketId,
  });
}

export function createSupportTicket(input: CreateSupportTicketInput): {
  ok: boolean;
  ticket?: SupportTicket;
  errors?: Partial<Record<'subject' | 'message', string>>;
} {
  loadFromStorage();
  const validation = validateSupportTicketInput(input);
  if (!validation.valid) {
    return { ok: false, errors: validation.errors };
  }

  const num = 4830 + currentState.tickets.length;
  const id = `sup-${num}`;
  const code = `#SUP-${num}`;
  const autoReply = buildContextualSupportReply(
    input.category,
    input.message,
    input.txHashOrRef,
    input.amountLabel,
  );

  const userMsg: SupportMessage = {
    id: `msg-${Date.now()}-u`,
    sender: 'user',
    senderName: 'You',
    body: input.message.trim(),
    createdAt: 'Just now',
  };

  const agentMsg: SupportMessage = {
    id: `msg-${Date.now()}-s`,
    sender: 'support',
    senderName: autoReply.senderName,
    senderRole: autoReply.senderRole,
    body: autoReply.body,
    createdAt: 'Just now',
  };

  const newTicket: SupportTicket = {
    id,
    code,
    category: input.category,
    subject: input.subject.trim(),
    status: 'replied',
    txHashOrRef: input.txHashOrRef?.trim() || undefined,
    amountLabel: input.amountLabel?.trim() || undefined,
    unreadCount: 0,
    updatedAt: 'Just now',
    messages: [userMsg, agentMsg],
  };

  persistState({
    tickets: [newTicket, ...currentState.tickets],
    activeTicketId: newTicket.id,
  });

  return { ok: true, ticket: newTicket };
}

export function sendSupportReply(ticketId: string, messageBody: string): {
  ok: boolean;
  error?: string;
} {
  loadFromStorage();
  const trimmed = messageBody.trim();
  if (!trimmed) {
    return { ok: false, error: 'Please enter a message before sending.' };
  }

  const target = currentState.tickets.find((t) => t.id === ticketId);
  if (!target) {
    return { ok: false, error: 'Ticket not found.' };
  }

  const autoReply = buildContextualSupportReply(
    target.category,
    trimmed,
    target.txHashOrRef,
    target.amountLabel,
  );

  const userMsg: SupportMessage = {
    id: `msg-${Date.now()}-u`,
    sender: 'user',
    senderName: 'You',
    body: trimmed,
    createdAt: 'Just now',
  };

  const supportMsg: SupportMessage = {
    id: `msg-${Date.now()}-s`,
    sender: 'support',
    senderName: autoReply.senderName,
    senderRole: autoReply.senderRole,
    body: autoReply.body,
    createdAt: 'Just now',
  };

  const nextTickets = currentState.tickets.map((t) =>
    t.id === ticketId
      ? {
          ...t,
          status: 'replied' as const,
          unreadCount: 0,
          updatedAt: 'Just now',
          messages: [...t.messages, userMsg, supportMsg],
        }
      : t,
  );

  persistState({
    ...currentState,
    tickets: nextTickets,
  });

  return { ok: true };
}

export function toggleSupportTicketStatus(ticketId: string) {
  loadFromStorage();
  const nextTickets = currentState.tickets.map((t) =>
    t.id === ticketId
      ? {
          ...t,
          status: (t.status === 'resolved' ? 'open' : 'resolved') as SupportTicketStatus,
          unreadCount: 0,
          updatedAt: 'Just now',
        }
      : t,
  );
  persistState({
    ...currentState,
    tickets: nextTickets,
  });
}
