import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  type Unsubscribe,
} from 'firebase/firestore';
import type { Review } from '../types/review';
import { mapDocToReview, REVIEWS_COLLECTION } from '../utils/reviewLogic';
import {
  buildFirestoreErrorInfo,
  db,
  handleFirestoreError,
  isPermissionDeniedError,
  OperationType,
} from './firebase';

const REVIEWS_QUERY_LIMIT = 500;

export function subscribeToReviews(
  onData: (reviews: Review[]) => void,
  onError: (message: string, rawError: unknown) => void,
): Unsubscribe {
  const q = query(collection(db, REVIEWS_COLLECTION), limit(REVIEWS_QUERY_LIMIT));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) =>
        mapDocToReview(docSnap.id, docSnap.data() as Record<string, unknown>),
      );
      onData(items);
    },
    (error) => {
      const errInfo = buildFirestoreErrorInfo(error, OperationType.LIST, REVIEWS_COLLECTION);
      console.error('Firestore Error: ', JSON.stringify(errInfo));
      const message = isPermissionDeniedError(error)
        ? 'ليست لديك صلاحية قراءة التقييمات. راجع قواعد Firestore لكولكشن reviews.'
        : 'تعذّر تحميل التقييمات من Firestore. حاول مرة أخرى.';
      onError(message, error);
    },
  );
}

export async function deleteReview(reviewId: string): Promise<void> {
  const path = `${REVIEWS_COLLECTION}/${reviewId}`;
  try {
    await deleteDoc(doc(db, REVIEWS_COLLECTION, reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
