import type { MessageShape, SupportChat, SupportMessage } from '../types/support';

export const MAX_REPLY_LENGTH = 4000;

export function toMillis(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof value === 'object') {
    const obj = value as { toMillis?: unknown; seconds?: unknown; nanoseconds?: unknown };
    if (typeof obj.toMillis === 'function') {
      const ms = obj.toMillis();
      return typeof ms === 'number' && Number.isFinite(ms) ? ms : 0;
    }
    if (typeof obj.seconds === 'number' && Number.isFinite(obj.seconds)) {
      const nanos = typeof obj.nanoseconds === 'number' && Number.isFinite(obj.nanoseconds)
        ? obj.nanoseconds
        : 0;
      return Math.floor(obj.seconds * 1000 + nanos / 1_000_000);
    }
  }
  return 0;
}

export function extractUnreadInfo(data: Record<string, unknown>): {
  unreadCount: number;
  unreadFieldKey: SupportChat['unreadFieldKey'];
  hasExplicitIsRead: boolean;
  isRead: boolean;
} {
  const hasExplicitIsRead = typeof data.isRead === 'boolean';
  let unreadFieldKey: SupportChat['unreadFieldKey'] = null;
  let numericUnread: number | null = null;

  if (typeof data.unreadCount === 'number' && Number.isFinite(data.unreadCount)) {
    unreadFieldKey = 'unreadCount';
    numericUnread = Math.max(0, Math.floor(data.unreadCount));
  } else if (typeof data.unreadForAdmin === 'number' && Number.isFinite(data.unreadForAdmin)) {
    unreadFieldKey = 'unreadForAdmin';
    numericUnread = Math.max(0, Math.floor(data.unreadForAdmin));
  } else if (
    typeof data.adminUnreadCount === 'number' &&
    Number.isFinite(data.adminUnreadCount)
  ) {
    unreadFieldKey = 'adminUnreadCount';
    numericUnread = Math.max(0, Math.floor(data.adminUnreadCount));
  }

  if (numericUnread !== null) {
    return {
      unreadCount: numericUnread,
      unreadFieldKey,
      hasExplicitIsRead,
      isRead: hasExplicitIsRead ? Boolean(data.isRead) && numericUnread === 0 : numericUnread === 0,
    };
  }

  if (hasExplicitIsRead) {
    return {
      unreadCount: data.isRead ? 0 : 1,
      unreadFieldKey: null,
      hasExplicitIsRead: true,
      isRead: Boolean(data.isRead),
    };
  }

  return {
    unreadCount: 0,
    unreadFieldKey: null,
    hasExplicitIsRead: false,
    isRead: true,
  };
}

export function mapDocToSupportChat(id: string, data: Record<string, unknown>): SupportChat {
  const unread = extractUnreadInfo(data);
  const userId =
    (typeof data.userId === 'string' && data.userId.trim()) ||
    (typeof data.uid === 'string' && data.uid.trim()) ||
    (typeof data.ownerId === 'string' && data.ownerId.trim()) ||
    id;
  const userEmail =
    (typeof data.userEmail === 'string' && data.userEmail.trim()) ||
    (typeof data.email === 'string' && data.email.trim()) ||
    '';
  const userName =
    (typeof data.userName === 'string' && data.userName.trim()) ||
    (typeof data.name === 'string' && data.name.trim()) ||
    (typeof data.displayName === 'string' && data.displayName.trim()) ||
    userEmail ||
    'مستخدم';
  const lastMessage =
    (typeof data.lastMessage === 'string' && data.lastMessage.trim()) ||
    (typeof data.lastMessageText === 'string' && data.lastMessageText.trim()) ||
    '';

  const lastMessageAtMs =
    toMillis(data.lastMessageAt) || toMillis(data.updatedAt) || toMillis(data.createdAt);

  return {
    id,
    userId,
    userName,
    userEmail,
    lastMessage,
    lastMessageAtMs,
    unreadCount: unread.unreadCount,
    unreadFieldKey: unread.unreadFieldKey,
    hasExplicitIsRead: unread.hasExplicitIsRead,
    isRead: unread.isRead,
  };
}

export function mapDocToSupportMessage(
  id: string,
  data: Record<string, unknown>,
): SupportMessage {
  const text =
    (typeof data.text === 'string' && data.text) ||
    (typeof data.message === 'string' && data.message) ||
    (typeof data.body === 'string' && data.body) ||
    (typeof data.content === 'string' && data.content) ||
    '';

  const isAdminMessage =
    data.senderRole === 'admin' ||
    data.sender === 'admin' ||
    data.role === 'admin' ||
    data.isAdmin === true ||
    data.fromAdmin === true;

  const senderId =
    (typeof data.senderId === 'string' && data.senderId) ||
    (typeof data.userId === 'string' && data.userId) ||
    (typeof data.uid === 'string' && data.uid) ||
    '';

  const senderName = typeof data.senderName === 'string' ? data.senderName : '';
  const createdAtMs =
    toMillis(data.createdAt) || toMillis(data.timestamp) || toMillis(data.sentAt);

  return {
    id,
    text,
    senderRole: isAdminMessage ? 'admin' : 'user',
    senderId,
    senderName,
    createdAtMs,
    raw: data,
  };
}

export function sortChatsByLastMessage(chats: SupportChat[]): SupportChat[] {
  return [...chats].sort((a, b) => {
    if (b.lastMessageAtMs !== a.lastMessageAtMs) {
      return b.lastMessageAtMs - a.lastMessageAtMs;
    }
    return a.userName.localeCompare(b.userName, 'ar');
  });
}

export function sortMessagesChronologically(messages: SupportMessage[]): SupportMessage[] {
  return [...messages].sort((a, b) => {
    if (a.createdAtMs !== b.createdAtMs) {
      return a.createdAtMs - b.createdAtMs;
    }
    return a.id.localeCompare(b.id);
  });
}

export function filterSupportChats(chats: SupportChat[], searchQuery: string): SupportChat[] {
  const q = searchQuery.trim().toLowerCase();
  if (!q) return chats;
  return chats.filter((chat) =>
    [chat.userName, chat.userEmail, chat.lastMessage, chat.userId]
      .join(' ')
      .toLowerCase()
      .includes(q),
  );
}

export function countTotalUnreadMessages(chats: SupportChat[]): number {
  return chats.reduce((sum, chat) => sum + (chat.unreadCount > 0 ? chat.unreadCount : 0), 0);
}

export function detectMessageShape(messages: SupportMessage[]): MessageShape {
  const sample = messages.find((m) => m.senderRole === 'user') ?? messages[0];
  const raw = sample?.raw;

  if (!raw) {
    return {
      textKey: 'text',
      usesSenderField: false,
      usesSenderRoleField: true,
      usesRoleField: false,
      usesIsAdminField: false,
      usesFromAdminField: false,
      usesTimestampField: false,
      usesSentAtField: false,
    };
  }

  let textKey: MessageShape['textKey'] = 'text';
  if (typeof raw.text === 'string') textKey = 'text';
  else if (typeof raw.message === 'string') textKey = 'message';
  else if (typeof raw.body === 'string') textKey = 'body';
  else if (typeof raw.content === 'string') textKey = 'content';

  return {
    textKey,
    usesSenderField: typeof raw.sender === 'string',
    usesSenderRoleField: typeof raw.senderRole === 'string',
    usesRoleField: typeof raw.role === 'string',
    usesIsAdminField: typeof raw.isAdmin === 'boolean',
    usesFromAdminField: typeof raw.fromAdmin === 'boolean',
    usesTimestampField: 'timestamp' in raw && !('createdAt' in raw),
    usesSentAtField: 'sentAt' in raw && !('createdAt' in raw),
  };
}

export function validateReplyText(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return 'اكتب نص الرد أولاً.';
  }
  if (trimmed.length > MAX_REPLY_LENGTH) {
    return `الرد طويل جداً (الحد الأقصى ${MAX_REPLY_LENGTH} حرف).`;
  }
  return null;
}

export function buildAdminReplyFields(params: {
  text: string;
  adminUid: string;
  adminName: string;
  shape: MessageShape;
  serverTimestampValue: unknown;
}): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    [params.shape.textKey]: params.text.trim(),
    senderId: params.adminUid,
    senderName: params.adminName.trim() || 'إدارة نزّل',
  };

  if (params.shape.usesSenderRoleField || (!params.shape.usesSenderField && !params.shape.usesRoleField && !params.shape.usesIsAdminField && !params.shape.usesFromAdminField)) {
    payload.senderRole = 'admin';
  }
  if (params.shape.usesSenderField) {
    payload.sender = 'admin';
  }
  if (params.shape.usesRoleField) {
    payload.role = 'admin';
  }
  if (params.shape.usesIsAdminField) {
    payload.isAdmin = true;
  }
  if (params.shape.usesFromAdminField) {
    payload.fromAdmin = true;
  }

  if (params.shape.usesTimestampField) {
    payload.timestamp = params.serverTimestampValue;
  } else if (params.shape.usesSentAtField) {
    payload.sentAt = params.serverTimestampValue;
  } else {
    payload.createdAt = params.serverTimestampValue;
  }

  return payload;
}

export function buildMarkChatReadFields(
  chat: SupportChat,
  serverTimestampValue: unknown,
): Record<string, unknown> {
  const fields: Record<string, unknown> = {
    unreadCount: 0,
    isRead: true,
    updatedAt: serverTimestampValue,
  };
  if (chat.unreadFieldKey === 'unreadForAdmin') {
    fields.unreadForAdmin = 0;
  } else if (chat.unreadFieldKey === 'adminUnreadCount') {
    fields.adminUnreadCount = 0;
  }
  return fields;
}

export function formatChatTimestamp(ms: number): string {
  if (!ms || !Number.isFinite(ms)) return '—';
  const date = new Date(ms);
  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isSameDay) {
    return new Intl.DateTimeFormat('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }
  return new Intl.DateTimeFormat('ar-EG', {
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function formatMessageTimestamp(ms: number): string {
  if (!ms || !Number.isFinite(ms)) return '';
  return new Intl.DateTimeFormat('ar-EG', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms));
}
