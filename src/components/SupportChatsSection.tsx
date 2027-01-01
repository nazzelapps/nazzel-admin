import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  ArrowRight,
  CheckCheck,
  Loader2,
  MessageSquare,
  Search,
  Send,
} from 'lucide-react';
import type { SupportChat, SupportMessage } from '../types/support';
import {
  markChatAsRead,
  sendAdminReply,
  subscribeToChatMessages,
} from '../lib/supportService';
import {
  detectMessageShape,
  filterSupportChats,
  formatChatTimestamp,
  formatMessageTimestamp,
  validateReplyText,
} from '../utils/supportLogic';

interface SupportChatsSectionProps {
  chats: SupportChat[];
  loading: boolean;
  loadError: string;
  adminUid: string;
  adminEmail: string | null;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
}

export function SupportChatsSection({
  chats,
  loading,
  loadError,
  adminUid,
  adminEmail,
  onNotify,
}: SupportChatsSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState('');
  const [replyText, setReplyText] = useState('');
  const [replyError, setReplyError] = useState('');
  const [sending, setSending] = useState(false);
  const [markingRead, setMarkingRead] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const filteredChats = useMemo(
    () => filterSupportChats(chats, searchQuery),
    [chats, searchQuery],
  );

  const selectedChat = useMemo(
    () => chats.find((c) => c.id === selectedChatId) ?? null,
    [chats, selectedChatId],
  );

  useEffect(() => {
    if (selectedChatId && !chats.some((c) => c.id === selectedChatId)) {
      setSelectedChatId(null);
    }
  }, [chats, selectedChatId]);

  useEffect(() => {
    if (!selectedChatId) {
      setMessages([]);
      setMessagesLoading(false);
      setMessagesError('');
      return;
    }

    setMessagesLoading(true);
    setMessagesError('');
    setReplyError('');

    const unsubscribe = subscribeToChatMessages(
      selectedChatId,
      (items) => {
        setMessages(items);
        setMessagesLoading(false);
        setMessagesError('');
      },
      (message) => {
        setMessagesError(message);
        setMessagesLoading(false);
      },
    );

    return unsubscribe;
  }, [selectedChatId]);

  useEffect(() => {
    if (selectedChatId && messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [selectedChatId, messages.length]);

  async function handleMarkAsRead() {
    if (!selectedChat || (selectedChat.isRead && selectedChat.unreadCount === 0)) return;
    setMarkingRead(true);
    try {
      await markChatAsRead(selectedChat);
      onNotify(`تم تعليم محادثة «${selectedChat.userName}» كمقروءة`);
    } catch {
      onNotify('تعذّر تحديث حالة القراءة. تأكد من صلاحيات Firestore.', 'error');
    } finally {
      setMarkingRead(false);
    }
  }

  async function submitReply() {
    if (!selectedChat || sending) return;
    const validationErr = validateReplyText(replyText);
    if (validationErr) {
      setReplyError(validationErr);
      return;
    }

    setReplyError('');
    setSending(true);
    try {
      const shape = detectMessageShape(messages);
      await sendAdminReply({
        chat: selectedChat,
        text: replyText,
        adminUid,
        adminName: adminEmail || 'إدارة نزّل',
        shape,
      });
      setReplyText('');
    } catch {
      setReplyError('تعذّر إرسال الرد. تأكد من صلاحيات Firestore وحاول مجدداً.');
    } finally {
      setSending(false);
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitReply();
  }

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void submitReply();
    }
  }

  const showListOnMobile = !selectedChatId;
  const isUnread = Boolean(selectedChat && (selectedChat.unreadCount > 0 || !selectedChat.isRead));

  return (
    <section
      aria-labelledby="support-section-heading"
      className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg overflow-hidden md:h-[640px] flex flex-col md:flex-row"
    >
      {/* Chats List Pane */}
      <aside
        className={`${
          showListOnMobile ? 'flex' : 'hidden md:flex'
        } flex-col w-full md:w-[320px] lg:w-[360px] md:border-e border-[var(--color-line)] shrink-0 min-h-[420px] md:min-h-0`}
      >
        <div className="p-4 border-b border-[var(--color-line)] space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="support-section-heading"
              className="text-base font-bold text-[var(--color-ink)]"
            >
              رسائل التواصل
            </h2>
            <span className="text-xs font-mono tabular-nums text-[var(--color-ink-muted)]">
              {loading ? '—' : `${chats.length} محادثة`}
            </span>
          </div>
          <div className="relative">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 text-[var(--color-ink-muted)]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم المستخدم أو الرسالة..."
              aria-label="بحث في محادثات التواصل"
              className="w-full h-9 ps-9 pe-3 text-sm bg-[var(--color-surface)] border border-[var(--color-line-strong)] rounded-md text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-brand)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loadError ? (
            <div className="p-6 text-center">
              <p className="text-sm font-medium text-[var(--color-danger)]">{loadError}</p>
            </div>
          ) : loading ? (
            <div className="divide-y divide-[var(--color-line)]" aria-label="جارٍ تحميل المحادثات">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-3.5 w-28 bg-[var(--color-surface-subtle)] rounded" />
                    <div className="h-3 w-12 bg-[var(--color-surface-subtle)] rounded" />
                  </div>
                  <div className="h-3 w-44 bg-[var(--color-surface-subtle)] rounded" />
                </div>
              ))}
            </div>
          ) : filteredChats.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-[var(--color-ink)]">
                {searchQuery.trim() ? 'لا توجد محادثات مطابقة.' : 'لا توجد رسائل تواصل بعد.'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--color-line)]">
              {filteredChats.map((chat) => {
                const active = chat.id === selectedChatId;
                const chatUnread = chat.unreadCount > 0 || !chat.isRead;
                return (
                  <li key={chat.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedChatId(chat.id)}
                      className={`w-full text-start p-4 transition-colors ${
                        active
                          ? 'bg-[var(--color-brand-soft)]'
                          : 'hover:bg-[var(--color-canvas)]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`text-sm truncate ${
                            chatUnread || active
                              ? 'font-bold text-[var(--color-ink)]'
                              : 'font-semibold text-[var(--color-ink)]'
                          }`}
                        >
                          {chat.userName}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-[var(--color-ink-muted)] shrink-0">
                          {formatChatTimestamp(chat.lastMessageAtMs)}
                        </span>
                      </div>

                      <p className="text-xs text-[var(--color-ink-secondary)] mt-1 truncate">
                        {chat.lastMessage || 'بدون رسائل بعد'}
                      </p>

                      {chatUnread && (
                        <p className="text-xs font-semibold text-[var(--color-brand)] mt-1.5 tabular-nums">
                          {chat.unreadCount > 0
                            ? `${chat.unreadCount} غير مقروءة`
                            : 'غير مقروءة'}
                        </p>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>

      {/* Active Conversation Pane */}
      <div
        className={`${
          !showListOnMobile ? 'flex' : 'hidden md:flex'
        } flex-1 flex-col min-w-0 min-h-[520px] md:min-h-0`}
      >
        {!selectedChat ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <MessageSquare
              size={32}
              strokeWidth={1.6}
              className="text-[var(--color-ink-muted)] mb-3"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-[var(--color-ink)] mb-1">
              اختر محادثة لعرض الرسائل
            </p>
            <p className="text-xs text-[var(--color-ink-secondary)]">
              ستظهر الرسائل بالترتيب ويمكنك الرد وتعليم المحادثة كمقروءة.
            </p>
          </div>
        ) : (
          <>
            <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--color-line)] flex items-center justify-between gap-3 shrink-0 bg-[var(--color-surface)]">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedChatId(null)}
                  aria-label="رجوع لقائمة المحادثات"
                  className="md:hidden w-9 h-9 inline-flex items-center justify-center rounded-md text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] shrink-0"
                >
                  <ArrowRight size={18} />
                </button>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[var(--color-ink)] truncate">
                    {selectedChat.userName}
                  </h3>
                  <p className="text-xs text-[var(--color-ink-muted)] truncate">
                    {selectedChat.userEmail ? (
                      <span dir="ltr" className="font-mono">
                        {selectedChat.userEmail}
                      </span>
                    ) : (
                      <span dir="ltr" className="font-mono">
                        {selectedChat.userId}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleMarkAsRead()}
                disabled={markingRead || !isUnread}
                className={`h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  isUnread
                    ? 'text-[var(--color-brand)] border border-[var(--color-brand)] hover:bg-[var(--color-brand-soft)]'
                    : 'text-[var(--color-ink-muted)] bg-[var(--color-surface-subtle)] border border-[var(--color-line)]'
                } disabled:opacity-65 disabled:cursor-not-allowed`}
              >
                {markingRead ? (
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCheck size={14} aria-hidden="true" />
                )}
                <span>{isUnread ? 'تعليم كمقروءة' : 'مقروءة'}</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3 bg-[var(--color-canvas)]/50">
              {messagesError ? (
                <div className="py-10 text-center">
                  <p className="text-sm font-medium text-[var(--color-danger)]">{messagesError}</p>
                </div>
              ) : messagesLoading ? (
                <div className="py-12 flex items-center justify-center gap-2 text-sm text-[var(--color-ink-secondary)]">
                  <Loader2 size={16} className="animate-spin text-[var(--color-brand)]" />
                  <span>جارٍ تحميل الرسائل...</span>
                </div>
              ) : messages.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm text-[var(--color-ink-secondary)]">
                    لا توجد رسائل في هذه المحادثة بعد.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isAdminMsg = msg.senderRole === 'admin';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isAdminMsg ? 'items-start' : 'items-end'}`}
                    >
                      <div
                        className={`max-w-[85%] sm:max-w-[75%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                          isAdminMsg
                            ? 'bg-[var(--color-brand-soft)] text-[var(--color-ink)] border border-[#cfe5de]'
                            : 'bg-[var(--color-surface)] text-[var(--color-ink)] border border-[var(--color-line)]'
                        }`}
                      >
                        {msg.text}
                      </div>
                      <div className="mt-1 px-1 flex items-center gap-1.5 text-[11px] text-[var(--color-ink-muted)]">
                        <span>{isAdminMsg ? 'الإدارة' : selectedChat.userName}</span>
                        {msg.createdAtMs > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatMessageTimestamp(msg.createdAtMs)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="p-3 sm:p-4 border-t border-[var(--color-line)] bg-[var(--color-surface)] shrink-0 space-y-2"
            >
              {replyError && (
                <p role="alert" className="text-xs text-[var(--color-danger)]">
                  {replyError}
                </p>
              )}
              <div className="flex items-end gap-2.5">
                <textarea
                  rows={2}
                  value={replyText}
                  onChange={(e) => {
                    setReplyText(e.target.value);
                    if (replyError) setReplyError('');
                  }}
                  onKeyDown={handleComposerKeyDown}
                  placeholder="اكتب ردك للمستخدم... (Enter للإرسال)"
                  aria-label="نص الرد"
                  disabled={sending}
                  className="flex-1 min-w-0 px-3 py-2 text-sm bg-[var(--color-surface)] border border-[var(--color-line-strong)] rounded-md text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-brand)] focus:outline-none disabled:opacity-60 resize-none leading-relaxed"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="h-11 px-4 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-white bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] active:bg-[var(--color-brand-active)] rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {sending ? (
                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Send size={15} aria-hidden="true" />
                  )}
                  <span>إرسال</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
