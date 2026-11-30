'use client';

/**
 * /app/support — OKNexus Internal Support Messaging System.
 *
 * Allows users to send and receive direct support messages regarding account issues
 * including Deposits, Withdrawals, Wallet Binding & 2FA, and Ambassador Rewards.
 * Supports full Light Mode and Dark Mode with the Home-style mobile top hero card.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Clock,
  Headphones,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { OknWatermark } from '@/components/ui/okn-watermark';
import {
  SUPPORT_CATEGORY_META,
  calculateUnreadSupportCount,
  createSupportTicket,
  selectSupportTicket,
  sendSupportReply,
  toggleSupportTicketStatus,
  useSupportMessaging,
  type SupportIssueCategory,
} from '@/lib/support-messaging';
import { cn } from '@/lib/utils';

const CATEGORY_FILTERS: { key: SupportIssueCategory | 'all'; label: string }[] = [
  { key: 'all', label: 'All Issues' },
  { key: 'deposit', label: 'Deposits' },
  { key: 'withdrawal', label: 'Withdrawals' },
  { key: 'wallet', label: 'Wallet & 2FA' },
  { key: 'ambassador', label: 'Ambassador' },
  { key: 'general', label: 'Account' },
];

const QUICK_REPLIES = [
  'Can you verify my latest deposit transaction hash?',
  'When will my pending USDT withdrawal settle on BSC?',
  'Please confirm my bound BSC wallet address status.',
];

export default function SupportMessagingPage() {
  const support = useSupportMessaging();

  const [categoryFilter, setCategoryFilter] = useState<SupportIssueCategory | 'all'>('all');
  const [replyText, setReplyText] = useState('');
  const [newTicketOpen, setNewTicketOpen] = useState(false);
  const messagesListRef = useRef<HTMLDivElement | null>(null);

  // New Ticket Modal Form State
  const [newCategory, setNewCategory] = useState<SupportIssueCategory>('deposit');
  const [newSubject, setNewSubject] = useState('');
  const [newTxRef, setNewTxRef] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [formErrors, setFormErrors] = useState<Partial<Record<'subject' | 'message', string>>>({});

  const unreadCount = useMemo(
    () => calculateUnreadSupportCount(support.tickets),
    [support.tickets],
  );

  const filteredTickets = useMemo(() => {
    if (categoryFilter === 'all') return support.tickets;
    return support.tickets.filter((t) => t.category === categoryFilter);
  }, [support.tickets, categoryFilter]);

  const activeTicket = useMemo(() => {
    return (
      support.tickets.find((t) => t.id === support.activeTicketId) ??
      filteredTickets[0] ??
      support.tickets[0]
    );
  }, [support.tickets, support.activeTicketId, filteredTickets]);

  const activeMessageCount = activeTicket?.messages.length ?? 0;
  const activeId = activeTicket?.id ?? '';

  useEffect(() => {
    const el = messagesListRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [activeId, activeMessageCount]);

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket) return;
    const res = sendSupportReply(activeTicket.id, replyText);
    if (!res.ok) {
      toast.error(res.error ?? 'Please enter a message.');
      return;
    }
    setReplyText('');
    toast.success('Support message sent — account specialist replied.');
  };

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createSupportTicket({
      category: newCategory,
      subject: newSubject,
      message: newMessage,
      txHashOrRef: newTxRef,
      amountLabel: newAmount,
    });
    if (!res.ok) {
      setFormErrors(res.errors ?? {});
      return;
    }
    setFormErrors({});
    setNewSubject('');
    setNewTxRef('');
    setNewAmount('');
    setNewMessage('');
    setNewTicketOpen(false);
    toast.success(`Support ticket ${res.ticket?.code ?? ''} created! Specialist assigned.`);
  };

  return (
    <div className="space-y-4 md:space-y-5 pb-14" data-testid="support-messaging-page">
      {/* =====================================================================
          1. HOME-STYLE MOBILE TOP PURPLE HERO CARD (STICKS FLUSH FROM TOP BAR)
         ===================================================================== */}
      <div className="relative overflow-hidden -mx-3.5 sm:-mx-5 -mt-5 md:mx-0 md:mt-0 rounded-none rounded-b-[28px] md:rounded-[28px] bg-gradient-to-br from-[#7A12F5] via-[#660CD9] to-[#4A00A8] p-4 pt-4 md:p-6 text-white shadow-xl">
        <OknWatermark variant="hero" size="lg" />

        <div className="relative z-10 flex items-center justify-between gap-3 mb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-10 sm:size-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-white shadow-sm">
              <Headphones className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#E4D3FF]">
                <span>24/7 Account Desk</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#4EEDB2] font-extrabold">Live Messaging</span>
              </div>
              <h1 className="text-base sm:text-xl font-extrabold tracking-tight text-white truncate">
                OKNexus Account Support
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setNewTicketOpen(true)}
            data-testid="support-new-ticket-btn"
            className="inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-extrabold text-[#4A00A8] shadow-sm hover:bg-purple-50 active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <MessageSquarePlus className="size-3.5" />
            <span>New Message</span>
          </button>
        </div>

        {/* Nested Frosted Glass Summary Strip */}
        <div className="relative z-10 rounded-[20px] border border-white/15 bg-black/25 p-3 sm:p-3.5 backdrop-blur-md grid grid-cols-3 gap-2 text-left">
          <div className="rounded-xl bg-white/[0.08] px-3 py-2">
            <div className="text-[10px] font-semibold text-[#E9DAFF]/80">Active Threads</div>
            <div className="num text-sm sm:text-base font-extrabold text-white mt-0.5 tabular-nums">
              {support.tickets.length}
            </div>
          </div>
          <div className="rounded-xl bg-white/[0.08] px-3 py-2">
            <div className="text-[10px] font-semibold text-[#E9DAFF]/80">Unread Replies</div>
            <div className="num text-sm sm:text-base font-extrabold text-[#4EEDB2] mt-0.5 tabular-nums">
              {unreadCount}
            </div>
          </div>
          <div className="rounded-xl bg-white/[0.08] px-3 py-2">
            <div className="text-[10px] font-semibold text-[#E9DAFF]/80">Avg Response</div>
            <div className="num text-sm sm:text-base font-extrabold text-white mt-0.5">
              &lt; 5 mins
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          2. ISSUE CATEGORY FILTER BAR
         ===================================================================== */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {CATEGORY_FILTERS.map((cat) => {
          const active = categoryFilter === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setCategoryFilter(cat.key)}
              data-testid={`support-filter-${cat.key}`}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap',
                active
                  ? 'bg-[#7A12F5] text-white shadow-sm'
                  : 'border border-[var(--line)] bg-[var(--s1)] text-[var(--mut)] hover:text-[var(--tx)]',
              )}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          3. TWO-PANE MESSAGING WORKSPACE (TICKET INBOX + LIVE CONVERSATION)
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column: Support Threads Inbox */}
        <div className="lg:col-span-5 rounded-[24px] border border-[var(--line)] bg-[var(--s1)] text-[var(--tx)] shadow-sm overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3.5">
            <div>
              <h2 className="text-sm font-extrabold text-[var(--tx)]">Your Support Threads</h2>
              <p className="text-[11px] text-[var(--mut)]">
                Deposits, withdrawals, wallet &amp; account inquiries
              </p>
            </div>
            <span className="rounded-lg bg-[var(--s2)] px-2.5 py-1 text-[11px] font-extrabold text-[var(--tx)] tabular-nums">
              {filteredTickets.length}
            </span>
          </div>

          <div className="divide-y divide-[var(--line)] max-h-[420px] lg:max-h-[540px] overflow-y-auto">
            {filteredTickets.map((ticket) => {
              const isSelected = activeTicket?.id === ticket.id;
              const catMeta = SUPPORT_CATEGORY_META[ticket.category];
              const lastMsg = ticket.messages[ticket.messages.length - 1];
              return (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => selectSupportTicket(ticket.id)}
                  data-testid={`support-thread-${ticket.id}`}
                  className={cn(
                    'w-full p-4 text-left transition-colors cursor-pointer flex flex-col gap-1.5',
                    isSelected
                      ? 'bg-[#7A12F5]/[0.08] border-l-4 border-l-[#7A12F5]'
                      : 'hover:bg-[var(--s2)]/60',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono text-[11px] font-extrabold text-[#7A12F5] dark:text-[#C4B5FD]">
                        {ticket.code}
                      </span>
                      <span
                        className="rounded-md px-2 py-0.5 text-[10px] font-extrabold text-white"
                        style={{ backgroundColor: catMeta.accentColor }}
                      >
                        {catMeta.shortLabel}
                      </span>
                      {ticket.unreadCount > 0 ? (
                        <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#10B981] text-[10px] font-black text-white">
                          {ticket.unreadCount}
                        </span>
                      ) : null}
                    </div>

                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-extrabold',
                        ticket.status === 'replied'
                          ? 'bg-[#10B981]/15 text-[#10B981]'
                          : ticket.status === 'resolved'
                            ? 'bg-[var(--s2)] text-[var(--mut)]'
                            : 'bg-[#F59E0B]/15 text-[#F59E0B]',
                      )}
                    >
                      {ticket.status === 'replied'
                        ? 'Specialist Replied'
                        : ticket.status === 'resolved'
                          ? 'Resolved'
                          : 'Open'}
                    </span>
                  </div>

                  <div className="text-xs sm:text-sm font-extrabold text-[var(--tx)] truncate">
                    {ticket.subject}
                  </div>

                  {lastMsg ? (
                    <p className="text-xs text-[var(--mut)] line-clamp-2 leading-relaxed">
                      <span className="font-bold text-[var(--tx)]">{lastMsg.senderName}: </span>
                      {lastMsg.body}
                    </p>
                  ) : null}

                  <div className="flex items-center justify-between pt-0.5 text-[10px] font-semibold text-[var(--mut)]">
                    <span>{ticket.updatedAt}</span>
                    {ticket.amountLabel ? (
                      <span className="font-mono font-bold text-[var(--tx)]">
                        {ticket.amountLabel}
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Active Conversation Thread & Reply Composer */}
        {activeTicket ? (
          <div
            data-testid="support-active-conversation"
            className="lg:col-span-7 rounded-[24px] border border-[var(--line)] bg-[var(--s1)] text-[var(--tx)] shadow-sm flex flex-col overflow-hidden"
          >
            {/* Conversation Header */}
            <div className="border-b border-[var(--line)] bg-[var(--s2)]/50 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-[#7A12F5] dark:text-[#C4B5FD]">
                    {activeTicket.code}
                  </span>
                  <span className="rounded-md bg-[#7A12F5]/12 px-2 py-0.5 text-[11px] font-extrabold text-[#7A12F5] dark:text-[#C4B5FD]">
                    {SUPPORT_CATEGORY_META[activeTicket.category].label}
                  </span>
                  {activeTicket.txHashOrRef ? (
                    <span className="rounded-md border border-[var(--line)] bg-[var(--s1)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--mut)]">
                      Ref: {activeTicket.txHashOrRef}
                    </span>
                  ) : null}
                </div>
                <h3 className="text-sm sm:text-base font-extrabold text-[var(--tx)]">
                  {activeTicket.subject}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => toggleSupportTicketStatus(activeTicket.id)}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--s1)] px-3 text-xs font-extrabold text-[var(--tx)] hover:bg-[var(--s2)] transition-colors cursor-pointer shrink-0"
              >
                {activeTicket.status === 'resolved' ? (
                  <>
                    <Clock className="size-3.5 text-[#F59E0B]" />
                    <span>Reopen Thread</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-3.5 text-[#10B981]" />
                    <span>Mark Resolved</span>
                  </>
                )}
              </button>
            </div>

            {/* Messages Stream */}
            <div
              ref={messagesListRef}
              data-testid="support-messages-list"
              className="flex-1 p-4 space-y-3.5 max-h-[420px] overflow-y-auto"
            >
              {activeTicket.messages.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <div
                    key={msg.id}
                    className={cn('flex flex-col', isUser ? 'items-end' : 'items-start')}
                  >
                    <div className="flex items-center gap-1.5 mb-1 px-1">
                      {!isUser ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#7A12F5] dark:text-[#C4B5FD]">
                          <ShieldCheck className="size-3.5" />
                          <span>{msg.senderName}</span>
                        </span>
                      ) : (
                        <span className="text-[11px] font-extrabold text-[var(--tx)]">You</span>
                      )}
                      {msg.senderRole ? (
                        <span className="text-[10px] font-semibold text-[var(--mut)]">
                          · {msg.senderRole}
                        </span>
                      ) : null}
                      <span className="text-[10px] text-[var(--mut)]">· {msg.createdAt}</span>
                    </div>

                    <div
                      className={cn(
                        'max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-xs',
                        isUser
                          ? 'bg-gradient-to-br from-[#7A12F5] to-[#660CD9] text-white rounded-br-xs'
                          : 'border border-[var(--line)] bg-[var(--s2)] text-[var(--tx)] rounded-bl-xs',
                      )}
                    >
                      {msg.body}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Issue Prompt Chips */}
            <div className="border-t border-[var(--line)] bg-[var(--s2)]/30 px-4 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--mut)] shrink-0">
                Quick Ask:
              </span>
              {QUICK_REPLIES.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setReplyText(prompt)}
                  className="rounded-full border border-[var(--line)] bg-[var(--s1)] px-2.5 py-1 text-[11px] font-semibold text-[var(--mut)] hover:text-[var(--tx)] hover:border-[#7A12F5]/40 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Message Reply Composer */}
            <form
              onSubmit={handleSendReply}
              className="border-t border-[var(--line)] bg-[var(--s1)] p-3 sm:p-4 flex items-center gap-2.5"
            >
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                data-testid="support-reply-input"
                placeholder="Write a message about your deposit, withdrawal, or account..."
                className="h-11 flex-1 rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3.5 text-xs sm:text-sm font-medium text-[var(--tx)] outline-none focus:border-[#7A12F5]"
              />
              <button
                type="submit"
                data-testid="support-send-reply-btn"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#7A12F5] px-4 text-xs sm:text-sm font-extrabold text-white shadow-sm hover:bg-[#8C38F7] active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Send className="size-4" />
                <span>Send</span>
              </button>
            </form>
          </div>
        ) : null}
      </div>

      {/* =====================================================================
          4. NEW SUPPORT MESSAGE MODAL (DEPOSIT / WITHDRAWAL / WALLET / ACCOUNT)
         ===================================================================== */}
      <AnimatePresence>
        {newTicketOpen ? (
          <div
            className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-support-ticket-title"
            data-testid="support-new-ticket-modal"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setNewTicketOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-t-[26px] sm:rounded-[26px] border border-[var(--line)] bg-[var(--s1)] text-[var(--tx)] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
                <div>
                  <h2
                    id="new-support-ticket-title"
                    className="text-base sm:text-lg font-extrabold text-[var(--tx)]"
                  >
                    New Support Message
                  </h2>
                  <p className="text-xs text-[var(--mut)]">
                    Direct assistance for deposits, withdrawals &amp; account security
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNewTicketOpen(false)}
                  aria-label="Close modal"
                  className="flex size-9 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--s2)] text-[var(--mut)] hover:text-[var(--tx)] cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>

              <form onSubmit={handleCreateTicket} className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="sup-category"
                    className="block text-xs font-extrabold text-[var(--tx)]"
                  >
                    Issue Category
                  </label>
                  <select
                    id="sup-category"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as SupportIssueCategory)}
                    className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3.5 text-sm font-bold text-[var(--tx)] outline-none focus:border-[#7A12F5]"
                  >
                    <option value="deposit">Deposit &amp; Presale Purchase</option>
                    <option value="withdrawal">Withdrawal &amp; Commission Payout</option>
                    <option value="wallet">Wallet Binding &amp; 2FA Security</option>
                    <option value="ambassador">Ambassador &amp; Referral Program</option>
                    <option value="general">General Account Inquiry</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="sup-subject"
                    className="block text-xs font-extrabold text-[var(--tx)]"
                  >
                    Subject *
                  </label>
                  <input
                    id="sup-subject"
                    type="text"
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    placeholder={SUPPORT_CATEGORY_META[newCategory].placeholderSubject}
                    className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3.5 text-sm font-medium text-[var(--tx)] outline-none focus:border-[#7A12F5]"
                  />
                  {formErrors.subject ? (
                    <p className="text-[11px] font-semibold text-rose-500">{formErrors.subject}</p>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="sup-amount"
                      className="block text-[11px] font-bold text-[var(--mut)]"
                    >
                      Amount / Asset (Optional)
                    </label>
                    <input
                      id="sup-amount"
                      type="text"
                      value={newAmount}
                      onChange={(e) => setNewAmount(e.target.value)}
                      placeholder="e.g. 500 USDT or 1.5 BNB"
                      className="h-10 w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3 text-xs font-medium text-[var(--tx)] outline-none focus:border-[#7A12F5]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="sup-txref"
                      className="block text-[11px] font-bold text-[var(--mut)]"
                    >
                      Tx Hash / Wallet Ref (Optional)
                    </label>
                    <input
                      id="sup-txref"
                      type="text"
                      value={newTxRef}
                      onChange={(e) => setNewTxRef(e.target.value)}
                      placeholder={SUPPORT_CATEGORY_META[newCategory].placeholderRef}
                      className="h-10 w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] px-3 text-xs font-medium text-[var(--tx)] outline-none focus:border-[#7A12F5]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="sup-message"
                    className="block text-xs font-extrabold text-[var(--tx)]"
                  >
                    Message *
                  </label>
                  <textarea
                    id="sup-message"
                    rows={3}
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Describe your deposit, withdrawal, or account question..."
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--s2)] p-3 text-xs sm:text-sm font-medium text-[var(--tx)] outline-none focus:border-[#7A12F5] resize-none"
                  />
                  {formErrors.message ? (
                    <p className="text-[11px] font-semibold text-rose-500">{formErrors.message}</p>
                  ) : null}
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setNewTicketOpen(false)}
                    className="h-10 rounded-xl border border-[var(--line)] bg-[var(--s2)] px-4 text-xs font-bold text-[var(--tx)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    data-testid="support-submit-new-ticket-btn"
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#7A12F5] px-5 text-xs font-extrabold text-white shadow-sm hover:bg-[#8C38F7] cursor-pointer"
                  >
                    <Send className="size-3.5" />
                    <span>Send to Support</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
