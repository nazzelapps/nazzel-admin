import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAdminReplyFields,
  buildMarkChatReadFields,
  countTotalUnreadMessages,
  detectMessageShape,
  filterSupportChats,
  mapDocToSupportChat,
  mapDocToSupportMessage,
  sortChatsByLastMessage,
  sortMessagesChronologically,
  toMillis,
  validateReplyText,
} from './supportLogic';

test('toMillis handles numbers, Date, Timestamp-like objects, and invalid values', () => {
  assert.equal(toMillis(1700000000000), 1700000000000);
  assert.equal(toMillis({ toMillis: () => 5000 }), 5000);
  assert.equal(toMillis({ seconds: 10, nanoseconds: 500_000_000 }), 10500);
  assert.equal(toMillis(new Date('2026-01-01T00:00:00Z')), Date.parse('2026-01-01T00:00:00Z'));
  assert.equal(toMillis(null), 0);
  assert.equal(toMillis('invalid-date'), 0);
});

test('mapDocToSupportChat extracts user info, unread counts, and sorts by last message desc', () => {
  const older = mapDocToSupportChat('c1', {
    userId: 'u1',
    userName: 'أحمد',
    lastMessage: 'مرحباً',
    lastMessageAt: 1000,
    unreadCount: 2,
  });
  const newer = mapDocToSupportChat('c2', {
    userId: 'u2',
    displayName: 'سارة',
    lastMessageText: 'أحتاج مساعدة',
    updatedAt: 5000,
    unreadForAdmin: 1,
  });
  const readChat = mapDocToSupportChat('c3', {
    userId: 'u3',
    email: 'ali@example.com',
    isRead: true,
    createdAt: 3000,
  });

  const sorted = sortChatsByLastMessage([older, readChat, newer]);
  assert.deepEqual(
    sorted.map((c) => c.id),
    ['c2', 'c3', 'c1'],
  );
  assert.equal(newer.userName, 'سارة');
  assert.equal(newer.unreadFieldKey, 'unreadForAdmin');
  assert.equal(readChat.userName, 'ali@example.com');
  assert.equal(countTotalUnreadMessages(sorted), 3);
  assert.equal(filterSupportChats(sorted, 'سارة').length, 1);
  assert.equal(filterSupportChats(sorted, 'مساعدة')[0].id, 'c2');
});

test('messages sort chronologically and admin reply matches detected user message shape', () => {
  const m2 = mapDocToSupportMessage('m2', {
    content: 'ثاني رسالة',
    sender: 'user',
    senderId: 'u1',
    timestamp: 2000,
  });
  const m1 = mapDocToSupportMessage('m1', {
    content: 'أول رسالة',
    sender: 'user',
    senderId: 'u1',
    timestamp: 1000,
  });

  const ordered = sortMessagesChronologically([m2, m1]);
  assert.deepEqual(
    ordered.map((m) => m.id),
    ['m1', 'm2'],
  );
  assert.equal(ordered[0].text, 'أول رسالة');
  assert.equal(ordered[0].senderRole, 'user');

  const shape = detectMessageShape(ordered);
  assert.equal(shape.textKey, 'content');
  assert.equal(shape.usesSenderField, true);
  assert.equal(shape.usesTimestampField, true);

  const reply = buildAdminReplyFields({
    text: '  أهلاً بك  ',
    adminUid: 'admin-1',
    adminName: 'الدعم',
    shape,
    serverTimestampValue: 'SERVER_TS',
  });
  assert.equal(reply.content, 'أهلاً بك');
  assert.equal(reply.sender, 'admin');
  assert.equal(reply.senderId, 'admin-1');
  assert.equal(reply.timestamp, 'SERVER_TS');
});

test('default reply shape uses text, senderRole, createdAt and validateReplyText enforces bounds', () => {
  const shape = detectMessageShape([]);
  const reply = buildAdminReplyFields({
    text: 'تم الحل',
    adminUid: 'admin-1',
    adminName: '',
    shape,
    serverTimestampValue: 'SERVER_TS',
  });
  assert.equal(reply.text, 'تم الحل');
  assert.equal(reply.senderRole, 'admin');
  assert.equal(reply.createdAt, 'SERVER_TS');

  assert.ok(validateReplyText('   '));
  assert.ok(validateReplyText('a'.repeat(4001)));
  assert.equal(validateReplyText('رد سليم'), null);
});

test('buildMarkChatReadFields zeroes out standard and alternate unread keys', () => {
  const chat = mapDocToSupportChat('c1', {
    userId: 'u1',
    unreadForAdmin: 4,
  });
  const fields = buildMarkChatReadFields(chat, 'TS');
  assert.equal(fields.unreadCount, 0);
  assert.equal(fields.unreadForAdmin, 0);
  assert.equal(fields.isRead, true);
  assert.equal(fields.updatedAt, 'TS');
});
