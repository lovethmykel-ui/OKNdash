'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Headphones,
  ImagePlus,
  Paperclip,
  Plus,
  Send,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  SUPPORT_CATEGORY_LABELS,
  TELEGRAM_SUPPORT_BOT_URL,
  closeSupportModal,
  replyToSupportTicket,
  resolveSupportTicketWithNotification,
  selectSupportTicket,
  submitSupportTicket,
  useSupportStore,
  type SupportAttachment,
  type SupportCategory,
} from '@/lib/support-store';
import { cn } from '@/lib/utils';

type SupportView = 'inbox' | 'thread' | 'new';

const CATEGORIES: SupportCategory[] = ['deposit', 'withdrawal', 'account', 'other'];

function TelegramMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M21.426 3.553a1.25 1.25 0 0 0-1.335-.18L2.697 10.67c-.953.4-.907 1.766.071 2.1l4.385 1.503 1.685 5.293c.262.823 1.326 1.045 1.894.396l2.49-2.847 4.442 3.25c.723.529 1.75.144 1.944-.73l2.927-13.21a1.25 1.25 0 0 0-.109-2.872Zm-4.088 4.478-7.292 6.578a.6.6 0 0 0-.185.324l-.357 2.52-.978-3.073a.6.6 0 0 1 .26-.692l8.215-5.158c.32-.2.652.177.337.501Z" />
    </svg>
  );
}

function readFileAsAttachment(file: File): Promise<SupportAttachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name || 'screenshot.png',
        mimeType: file.type || 'image/png',
        dataUrl: typeof reader.result === 'string' ? reader.result : '',
        sizeBytes: file.size,
      });
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

function formatShortTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function SupportModal() {
  const { tickets, modalOpen, activeTicketId } = useSupportStore();
  const [view, setView] = useState<SupportView>('inbox');
  const [category, setCategory] = useState<SupportCategory>('deposit');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [draftAttachments, setDraftAttachments] = useState<SupportAttachment[]>([]);
  const [replyText, setReplyText] = useState('');
  const [replyAttachments, setReplyAttachments] = useState<SupportAttachment[]>([]);
  const [previewImage, setPreviewImage] = useState<SupportAttachment | null>(null);

  const newFileInputRef = useRef<HTMLInputElement>(null);
  const replyFileInputRef = useRef<HTMLInputElement>(null);
  const threadEndRef = useRef<HTMLDivElement>(null);
  const prevOpenRef = useRef(false);

  const activeTicket = tickets.find((t) => t.id === activeTicketId) ?? tickets[0] ?? null;
  const activeMessageCount = activeTicket?.messages.length ?? 0;

  // When modal opens via a specific notification ticket link, jump to that thread;
  // when opened generically from Support menu, land on the clean Inbox overview.
  useEffect(() => {
    if (modalOpen && !prevOpenRef.current) {
      setView(activeTicketId ? 'thread' : 'inbox');
    }
    prevOpenRef.current = modalOpen;
  }, [modalOpen, activeTicketId]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewImage) {
          setPreviewImage(null);
        } else {
          closeSupportModal();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, previewImage]);

  useEffect(() => {
    if (modalOpen && view === 'thread' && activeTicketId) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [modalOpen, view, activeTicketId, activeMessageCount]);

  if (!modalOpen) return null;

  const handleFilesSelected = async (files: FileList | null, target: 'new' | 'reply') => {
    if (!files || files.length === 0) return;
    const list = Array.from(files).slice(0, 4);
    try {
      const loaded = await Promise.all(list.map(readFileAsAttachment));
      if (target === 'new') {
        setDraftAttachments((prev) => [...prev, ...loaded].slice(0, 4));
      } else {
        setReplyAttachments((prev) => [...prev, ...loaded].slice(0, 4));
      }
      toast.success(`${loaded.length} screenshot${loaded.length > 1 ? 's' : ''} attached`);
    } catch {
      toast.error('Could not attach image file');
    }
  };

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitSupportTicket({
      subject,
      category,
      message,
      attachments: draftAttachments,
    });
    if (!res.ok) {
      toast.error(res.error ?? 'Please complete all fields');
      return;
    }
    setSubject('');
    setMessage('');
    setDraftAttachments([]);
    setView('thread');
    toast.success(`Support ticket ${res.ticket?.id} submitted`, {
      description: 'We will notify you once your issue has been taken care of.',
    });
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket) return;
    const res = replyToSupportTicket(activeTicket.id, {
      text: replyText,
      attachments: replyAttachments,
    });
    if (!res.ok) {
      toast.error(res.error ?? 'Enter a message or attach a screenshot');
      return;
    }
    setReplyText('');
    setReplyAttachments([]);
  };

  const openTicketThread = (ticketId: string) => {
    selectSupportTicket(ticketId);
    setView('thread');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="OKNexus Support"
      data-testid="support-modal"
      className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSupportModal();
      }}
    >
      <div className="relative flex h-[min(640px,88dvh)] w-full max-w-[460px] flex-col overflow-hidden rounded-t-[24px] sm:rounded-[22px] border border-[var(--line)] bg-[var(--s1)] text-[var(--tx)] shadow-[0_24px_70px_rgba(0,0,0,0.28)]">
        {/* Single Clean Header — Never Crowded, Never Truncates Title */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--line)] px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            {view !== 'inbox' ? (
              <button
                type="button"
                onClick={() => setView('inbox')}
                aria-label="Back to support inbox"
                data-testid="support-back-btn"
                className="flex size-8 shrink-0 items-center justify-center rounded-xl text-[var(--mut)] hover:bg-[var(--s2)] hover:text-[var(--tx)] transition-colors cursor-pointer"
              >
                <ChevronLeft className="size-4.5" />
              </button>
            ) : (
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#7A12F5]/12 text-[#7A12F5] dark:bg-[#7A12F5]/20 dark:text-[#C9A6FF]">
                <Headphones className="size-4" />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-[15px] font-bold tracking-tight text-[var(--tx)] leading-tight">
                {view === 'inbox'
                  ? 'Support'
                  : view === 'new'
                    ? 'New Ticket'
                    : (activeTicket?.subject ?? 'Ticket')}
              </h2>
              {view === 'thread' && activeTicket ? (
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-[var(--mut)] leading-none">
                  <span className="font-mono">{activeTicket.id}</span>
                  <span aria-hidden="true">·</span>
                  <span>{SUPPORT_CATEGORY_LABELS[activeTicket.category]}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    data-testid="support-active-ticket-status"
                    className={cn(
                      'font-semibold',
                      activeTicket.status === 'resolved'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400',
                    )}
                  >
                    {activeTicket.status === 'resolved' ? 'Resolved' : 'In Review'}
                  </span>
                </p>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={closeSupportModal}
            aria-label="Close support"
            data-testid="support-modal-close"
            className="flex size-8 shrink-0 items-center justify-center rounded-xl text-[var(--mut)] hover:bg-[var(--s2)] hover:text-[var(--tx)] transition-colors cursor-pointer"
          >
            <X className="size-4.5" />
          </button>
        </header>

        {/* VIEW 1: CLEAN MINIMALIST INBOX */}
        {view === 'inbox' ? (
          <div className="flex flex-1 flex-col overflow-y-auto p-4 space-y-5">
            {/* Instant Automated Help: Telegram Chatbot Row */}
            <a
              href={TELEGRAM_SUPPORT_BOT_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="support-telegram-bot-link"
              className="group flex items-center justify-between gap-3 rounded-2xl border border-[#229ED9]/25 bg-[#229ED9]/[0.07] dark:bg-[#229ED9]/[0.12] px-4 py-3.5 transition-colors hover:bg-[#229ED9]/[0.12] dark:hover:bg-[#229ED9]/[0.18]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#26A5E4] to-[#1A8CD8] text-white shadow-[0_6px_16px_rgba(34,158,217,0.28)]">
                  <TelegramMark className="size-5" />
                </span>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-bold text-[var(--tx)] leading-snug">
                    Telegram Chatbot
                  </div>
                  <div className="text-[12px] text-[var(--mut)] leading-snug">
                    Instant 24/7 automated answers on Telegram
                  </div>
                </div>
              </div>
              <ArrowUpRight className="size-4 shrink-0 text-[#1A8CD8] dark:text-[#57C3FF] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>

            {/* Human Support Tickets Section */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-[12px] font-semibold text-[var(--mut)]">
                  Support Tickets · {tickets.length}
                </span>
                <button
                  type="button"
                  data-testid="support-new-ticket-btn"
                  onClick={() => setView('new')}
                  className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[#7A12F5] px-3 text-[12px] font-bold text-white hover:bg-[#8C38F7] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="size-3.5" />
                  <span>New Ticket</span>
                </button>
              </div>

              <div className="divide-y divide-[var(--line)] overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--s1)]">
                {tickets.map((t) => {
                  const lastMsg = t.messages[t.messages.length - 1];
                  const isResolved = t.status === 'resolved';
                  return (
                    <button
                      key={t.id}
                      type="button"
                      data-testid={`support-ticket-tab-${t.id}`}
                      onClick={() => openTicketThread(t.id)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[var(--s2)]/70 cursor-pointer"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="truncate text-[13.5px] font-bold text-[var(--tx)]">
                            {t.subject}
                          </span>
                          {t.unreadByUser ? (
                            <span className="size-2 shrink-0 rounded-full bg-emerald-500" />
                          ) : null}
                        </div>

                        <p className="truncate text-[12px] text-[var(--mut)]">
                          {lastMsg?.text || 'Attachment shared'}
                        </p>

                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--mut)]">
                          <span className="font-mono">{t.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>{SUPPORT_CATEGORY_LABELS[t.category]}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 font-semibold',
                              isResolved
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400',
                            )}
                          >
                            {isResolved ? <CheckCircle2 className="size-3" /> : null}
                            {isResolved ? 'Resolved' : 'In Review'}
                          </span>
                        </div>
                      </div>

                      <ChevronRight className="size-4 shrink-0 text-[var(--mut)]" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : view === 'new' ? (
          /* VIEW 2: CALM NEW TICKET FORM */
          <form
            onSubmit={handleCreateTicket}
            data-testid="support-new-ticket-form"
            className="flex flex-1 flex-col justify-between overflow-y-auto p-4 sm:p-5"
          >
            <div className="space-y-4">
              {/* Category Segmented Control */}
              <div className="space-y-1.5">
                <label className="block text-[12px] font-semibold text-[var(--mut)]">
                  Category
                </label>
                <div className="grid grid-cols-4 gap-1 rounded-xl border border-[var(--line)] bg-[var(--s2)]/70 p-1">
                  {CATEGORIES.map((cat) => {
                    const active = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={cn(
                          'h-8 rounded-lg px-1 text-[11.5px] font-bold transition-colors cursor-pointer whitespace-nowrap',
                          active
                            ? 'bg-[var(--s1)] text-[var(--tx)] shadow-xs'
                            : 'text-[var(--mut)] hover:text-[var(--tx)]',
                        )}
                      >
                        {SUPPORT_CATEGORY_LABELS[cat]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Subject */}
              <div className="space-y-1.5">
                <label
                  htmlFor="support-subject-input"
                  className="block text-[12px] font-semibold text-[var(--mut)]"
                >
                  Subject
                </label>
                <input
                  id="support-subject-input"
                  data-testid="support-subject-input"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. BNB deposit confirmation or withdrawal help"
                  className="h-10 w-full rounded-xl border border-[var(--line)] bg-[var(--s2)]/40 px-3.5 text-[13px] font-medium text-[var(--tx)] placeholder:text-[var(--mut)]/75 outline-none focus:border-[#7A12F5]"
                />
              </div>

              {/* Details */}
              <div className="space-y-1.5">
                <label
                  htmlFor="support-message-input"
                  className="block text-[12px] font-semibold text-[var(--mut)]"
                >
                  Message
                </label>
                <textarea
                  id="support-message-input"
                  data-testid="support-message-input"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your deposit, withdrawal, or account issue..."
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--s2)]/40 p-3.5 text-[13px] font-medium text-[var(--tx)] placeholder:text-[var(--mut)]/75 outline-none focus:border-[#7A12F5] resize-none"
                />
              </div>

              {/* Screenshot / Evidence Dropzone */}
              <div className="space-y-2">
                <label className="block text-[12px] font-semibold text-[var(--mut)]">
                  Screenshot / Evidence
                </label>
                <input
                  ref={newFileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  data-testid="support-new-file-input"
                  className="hidden"
                  onChange={(e) => {
                    void handleFilesSelected(e.target.files, 'new');
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  data-testid="support-attach-evidence-btn"
                  onClick={() => newFileInputRef.current?.click()}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--line)] bg-[var(--s2)]/40 px-3.5 py-3 text-left transition-colors hover:border-[#7A12F5] hover:bg-[#7A12F5]/[0.04] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#7A12F5]/12 text-[#7A12F5] dark:text-[#C9A6FF]">
                      <ImagePlus className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[12.5px] font-bold text-[var(--tx)]">
                        Upload screenshot or receipt
                      </span>
                      <span className="block text-[11px] text-[var(--mut)]">
                        PNG, JPG · Up to 4 images
                      </span>
                    </span>
                  </span>
                  <span className="text-[11.5px] font-bold text-[#7A12F5] dark:text-[#C9A6FF] whitespace-nowrap shrink-0">
                    Browse
                  </span>
                </button>

                {draftAttachments.length > 0 ? (
                  <div
                    data-testid="support-draft-attachments"
                    className="flex flex-wrap gap-2 pt-1"
                  >
                    {draftAttachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--s2)]/60 p-1.5 pr-2"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={att.dataUrl}
                          alt={att.name}
                          referrerPolicy="no-referrer"
                          className="size-9 rounded-lg object-cover bg-black/15"
                        />
                        <span className="max-w-[130px] truncate text-[11.5px] font-semibold text-[var(--tx)]">
                          {att.name}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${att.name}`}
                          onClick={() =>
                            setDraftAttachments((prev) =>
                              prev.filter((item) => item.id !== att.id),
                            )
                          }
                          className="flex size-5 items-center justify-center rounded-full text-[var(--mut)] hover:text-red-500 cursor-pointer"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2.5 border-t border-[var(--line)] pt-4">
              <button
                type="button"
                onClick={() => setView('inbox')}
                className="h-10 rounded-xl border border-[var(--line)] px-4 text-[13px] font-bold text-[var(--tx)] hover:bg-[var(--s2)] transition-colors cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                data-testid="support-submit-ticket-btn"
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#7A12F5] px-4 text-[13px] font-bold text-white hover:bg-[#8C38F7] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Send className="size-3.5" />
                <span>Submit Ticket</span>
              </button>
            </div>
          </form>
        ) : activeTicket ? (
          /* VIEW 3: CLEAN CONVERSATION THREAD */
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Single Context Status Strip: either Resolved Notice OR quiet Mark Resolved control */}
            {activeTicket.status === 'resolved' ? (
              <div
                data-testid="support-resolved-banner"
                className="flex items-center gap-2 border-b border-emerald-500/20 bg-emerald-500/[0.08] px-4 py-2.5 text-[12px] font-medium text-emerald-700 dark:text-emerald-300"
              >
                <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
                <span>Your issue has been taken care of and marked resolved.</span>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--s2)]/40 px-4 py-2">
                <a
                  href={TELEGRAM_SUPPORT_BOT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="support-telegram-bot-link"
                  className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#1A8CD8] dark:text-[#57C3FF] hover:underline whitespace-nowrap"
                >
                  <TelegramMark className="size-3.5 shrink-0" />
                  <span>Need instant bot help?</span>
                </a>
                <button
                  type="button"
                  data-testid="support-mark-resolved-btn"
                  onClick={() => resolveSupportTicketWithNotification(activeTicket.id)}
                  className="inline-flex items-center gap-1 text-[11.5px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
                >
                  <CheckCircle2 className="size-3.5" />
                  <span>Mark Resolved</span>
                </button>
              </div>
            )}

            {/* Airy Messages List */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {activeTicket.messages.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <div
                    key={msg.id}
                    className={cn('flex flex-col gap-1.5', isUser ? 'items-end' : 'items-start')}
                  >
                    <div className="flex items-center gap-1.5 px-1 text-[11px] font-medium text-[var(--mut)]">
                      <span>{isUser ? 'You' : 'OKNexus Support'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatShortTime(msg.createdAt)}</span>
                    </div>

                    {msg.text ? (
                      <div
                        className={cn(
                          'max-w-[84%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed',
                          isUser
                            ? 'rounded-tr-md bg-[#7A12F5] text-white'
                            : 'rounded-tl-md border border-[var(--line)] bg-[var(--s2)]/75 text-[var(--tx)]',
                        )}
                      >
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                      </div>
                    ) : null}

                    {msg.attachments && msg.attachments.length > 0 ? (
                      <div className="flex max-w-[84%] flex-wrap gap-2">
                        {msg.attachments.map((att) => (
                          <button
                            key={att.id}
                            type="button"
                            onClick={() => setPreviewImage(att)}
                            data-testid="support-message-attachment"
                            className="group overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--s2)] text-left shadow-xs transition-transform hover:scale-[1.01] cursor-pointer"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={att.dataUrl}
                              alt={att.name}
                              referrerPolicy="no-referrer"
                              className="max-h-36 w-auto max-w-[240px] object-cover block"
                            />
                            <span className="block truncate border-t border-[var(--line)] px-2.5 py-1 text-[11px] font-medium text-[var(--mut)]">
                              {att.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
              <div ref={threadEndRef} />
            </div>

            {/* Clean Composer with Evidence Upload */}
            <form
              onSubmit={handleSendReply}
              className="shrink-0 border-t border-[var(--line)] bg-[var(--s1)] p-3"
            >
              {replyAttachments.length > 0 ? (
                <div
                  data-testid="support-reply-attachments"
                  className="mb-2.5 flex flex-wrap gap-2"
                >
                  {replyAttachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--s2)] p-1 pr-2"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={att.dataUrl}
                        alt={att.name}
                        referrerPolicy="no-referrer"
                        className="size-8 rounded-lg object-cover"
                      />
                      <span className="max-w-[120px] truncate text-[11px] font-semibold text-[var(--tx)]">
                        {att.name}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${att.name}`}
                        onClick={() =>
                          setReplyAttachments((prev) =>
                            prev.filter((item) => item.id !== att.id),
                          )
                        }
                        className="text-[var(--mut)] hover:text-red-500 cursor-pointer"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="flex items-center gap-2">
                <input
                  ref={replyFileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  data-testid="support-reply-file-input"
                  className="hidden"
                  onChange={(e) => {
                    void handleFilesSelected(e.target.files, 'reply');
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => replyFileInputRef.current?.click()}
                  aria-label="Upload screenshot or evidence"
                  title="Upload screenshot or evidence"
                  data-testid="support-reply-attach-btn"
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--s2)]/60 text-[var(--mut)] hover:border-[#7A12F5] hover:text-[var(--tx)] transition-colors cursor-pointer"
                >
                  <Paperclip className="size-4" />
                </button>
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  data-testid="support-reply-input"
                  placeholder="Write a reply..."
                  className="h-10 min-w-0 flex-1 rounded-xl border border-[var(--line)] bg-[var(--s2)]/50 px-3.5 text-[13px] font-medium text-[var(--tx)] placeholder:text-[var(--mut)]/75 outline-none focus:border-[#7A12F5]"
                />
                <button
                  type="submit"
                  aria-label="Send reply"
                  data-testid="support-reply-send-btn"
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#7A12F5] text-white hover:bg-[#8C38F7] transition-colors cursor-pointer"
                >
                  <Send className="size-4" />
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </div>

      {/* Lightbox Preview for Uploaded Evidence Screenshots */}
      {previewImage ? (
        <div
          role="dialog"
          aria-label="Evidence preview"
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-[#090B12] p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-2 py-1.5 text-xs font-bold text-white">
              <span className="truncate">{previewImage.name}</span>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                aria-label="Close preview"
                className="flex size-7 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewImage.dataUrl}
              alt={previewImage.name}
              referrerPolicy="no-referrer"
              className="max-h-[75dvh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
