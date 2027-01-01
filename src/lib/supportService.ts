import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { MessageShape, SupportChat, SupportMessage } from '../types/support';
import {
  buildAdminReplyFields,
  buildMarkChatReadFields,
  mapDocToSupportChat,
  mapDocToSupportMessage,
  sortChatsByLastMessage,
  sortMessagesChronologically,
} from '../utils/supportLogic';
import {
  buildFirestoreErrorInfo,
  db,
  handleFirestoreError,
  isPermissionDeniedError,
  OperationType,
} from './firebase';

const CHATS_COLLECTION = 'support_chats';
const MESSAGES_SUBCOLLECTION = 'messages';
const CHATS_QUERY_LIMIT = 150;
const MESSAGES_QUERY_LIMIT = 300;

export function subscribeToSupportChats(
  onData: (chats: SupportChat[]) => void,
  onError: (message: string, rawError: unknown) => void,
): Unsubscribe {
  const q = query(collection(db, CHATS_COLLECTION), limit(CHATS_QUERY_LIMIT));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) =>
        mapDocToSupportChat(docSnap.id, docSnap.data() as Record<string, unknown>),
      );
      onData(sortChatsByLastMessage(items));
    },
    (error) => {
      const errInfo = buildFirestoreErrorInfo(error, OperationType.LIST, CHATS_COLLECTION);
      console.error('Firestore Error: ', JSON.stringify(errInfo));
      const message = isPermissionDeniedError(error)
        ? 'ليست لديك صلاحية قراءة رسائل التواصل. راجع قواعد Firestore لكولكشن support_chats.'
        : 'تعذّر تحميل محادثات التواصل من Firestore. حاول مرة أخرى.';
      onError(message, error);
    },
  );
}

export function subscribeToChatMessages(
  chatId: string,
  onData: (messages: SupportMessage[]) => void,
  onError: (message: string, rawError: unknown) => void,
): Unsubscribe {
  const path = `${CHATS_COLLECTION}/${chatId}/${MESSAGES_SUBCOLLECTION}`;
  const q = query(collection(db, path), limit(MESSAGES_QUERY_LIMIT));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) =>
        mapDocToSupportMessage(docSnap.id, docSnap.data() as Record<string, unknown>),
      );
      onData(sortMessagesChronologically(items));
    },
    (error) => {
      const errInfo = buildFirestoreErrorInfo(error, OperationType.LIST, path);
      console.error('Firestore Error: ', JSON.stringify(errInfo));
      const message = isPermissionDeniedError(error)
        ? 'ليست لديك صلاحية قراءة رسائل هذه المحادثة.'
        : 'تعذّر تحميل الرسائل. حاول مرة أخرى.';
      onError(message, error);
    },
  );
}

export async function sendAdminReply(params: {
  chat: SupportChat;
  text: string;
  adminUid: string;
  adminName: string;
  shape: MessageShape;
}): Promise<void> {
  const chatPath = `${CHATS_COLLECTION}/${params.chat.id}`;
  const messagesPath = `${chatPath}/${MESSAGES_SUBCOLLECTION}`;

  try {
    const batch = writeBatch(db);
    const newMsgRef = doc(collection(db, messagesPath));
    const ts = serverTimestamp();

    const msgPayload = buildAdminReplyFields({
      text: params.text,
      adminUid: params.adminUid,
      adminName: params.adminName,
      shape: params.shape,
      serverTimestampValue: ts,
    });

    const chatPatch: Record<string, unknown> = {
      ...buildMarkChatReadFields(params.chat, ts),
      lastMessage: params.text.trim(),
      lastMessageAt: ts,
    };

    batch.set(newMsgRef, msgPayload);
    batch.update(doc(db, CHATS_COLLECTION, params.chat.id), chatPatch);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, messagesPath);
  }
}

export async function markChatAsRead(chat: SupportChat): Promise<void> {
  const path = `${CHATS_COLLECTION}/${chat.id}`;
  try {
    await updateDoc(
      doc(db, CHATS_COLLECTION, chat.id),
      buildMarkChatReadFields(chat, serverTimestamp()),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
