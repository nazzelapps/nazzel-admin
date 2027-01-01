export interface SupportChat {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  lastMessage: string;
  lastMessageAtMs: number;
  unreadCount: number;
  unreadFieldKey: 'unreadCount' | 'unreadForAdmin' | 'adminUnreadCount' | null;
  hasExplicitIsRead: boolean;
  isRead: boolean;
}

export interface SupportMessage {
  id: string;
  text: string;
  senderRole: 'admin' | 'user';
  senderId: string;
  senderName: string;
  createdAtMs: number;
  raw: Record<string, unknown>;
}

export interface MessageShape {
  textKey: 'text' | 'message' | 'body' | 'content';
  usesSenderField: boolean;
  usesSenderRoleField: boolean;
  usesRoleField: boolean;
  usesIsAdminField: boolean;
  usesFromAdminField: boolean;
  usesTimestampField: boolean;
  usesSentAtField: boolean;
}
