import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import type { NazzelApp, NazzelAppPayload } from '../types/app';
import { BUILT_IN_APP_SEEDS } from '../data/builtInApps';
import { normalizeAppNameKey, normalizePlatform } from '../utils/appLogic';
import {
  buildFirestoreErrorInfo,
  db,
  handleFirestoreError,
  isPermissionDeniedError,
  OperationType,
} from './firebase';

const ADMINS_COLLECTION = 'admins';
const APPS_COLLECTION = 'apps';
const APPS_QUERY_LIMIT = 200;

export async function checkIsAdmin(uid: string): Promise<'allowed' | 'denied' | 'error'> {
  const path = `${ADMINS_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(doc(db, ADMINS_COLLECTION, uid));
    return snap.exists() ? 'allowed' : 'denied';
  } catch (error) {
    const errInfo = buildFirestoreErrorInfo(error, OperationType.GET, path);
    console.error('Firestore Error: ', JSON.stringify(errInfo));
    if (isPermissionDeniedError(error)) {
      return 'denied';
    }
    return 'error';
  }
}

function mapDocToApp(id: string, data: Record<string, unknown>): NazzelApp {
  return {
    id,
    nameAr: typeof data.nameAr === 'string' ? data.nameAr : '',
    nameEn: typeof data.nameEn === 'string' ? data.nameEn : '',
    taglineAr: typeof data.taglineAr === 'string' ? data.taglineAr : '',
    descriptionAr: typeof data.descriptionAr === 'string' ? data.descriptionAr : '',
    category: typeof data.category === 'string' ? data.category : '',
    platform: normalizePlatform(data.platform),
    features: Array.isArray(data.features)
      ? data.features.filter((item): item is string => typeof item === 'string')
      : [],
    version: typeof data.version === 'string' ? data.version : '',
    sizeMb: typeof data.sizeMb === 'number' && Number.isFinite(data.sizeMb) ? data.sizeMb : 0,
    iconUrl: typeof data.iconUrl === 'string' ? data.iconUrl : '',
    downloadUrl: typeof data.downloadUrl === 'string' ? data.downloadUrl : '',
    isPublished: Boolean(data.isPublished),
    isFeatured: Boolean(data.isFeatured),
    featuredOrder:
      typeof data.featuredOrder === 'number' && Number.isFinite(data.featuredOrder)
        ? Math.floor(data.featuredOrder)
        : 0,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export function subscribeToApps(
  onData: (apps: NazzelApp[]) => void,
  onError: (message: string, rawError: unknown) => void,
): Unsubscribe {
  const q = query(collection(db, APPS_COLLECTION), limit(APPS_QUERY_LIMIT));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) =>
        mapDocToApp(docSnap.id, docSnap.data() as Record<string, unknown>),
      );
      items.sort((a, b) => a.nameAr.localeCompare(b.nameAr, 'ar'));
      onData(items);
    },
    (error) => {
      const errInfo = buildFirestoreErrorInfo(error, OperationType.LIST, APPS_COLLECTION);
      console.error('Firestore Error: ', JSON.stringify(errInfo));
      const message = isPermissionDeniedError(error)
        ? 'ليست لديك صلاحية قراءة قائمة التطبيقات. راجع قواعد Firestore لكولكشن apps.'
        : 'تعذّر تحميل التطبيقات من Firestore. حاول مرة أخرى.';
      onError(message, error);
    },
  );
}

export async function createApp(payload: NazzelAppPayload): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, APPS_COLLECTION), {
      ...payload,
      // الموقع بيقرا المنصات من platforms؛ بنخليها متزامنة مع platform.
      platforms: [payload.platform],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, APPS_COLLECTION);
  }
}

export async function updateApp(id: string, payload: NazzelAppPayload): Promise<void> {
  const path = `${APPS_COLLECTION}/${id}`;
  try {
    await updateDoc(doc(db, APPS_COLLECTION, id), {
      ...payload,
      platforms: [payload.platform],
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleAppPublish(id: string, nextPublished: boolean): Promise<void> {
  const path = `${APPS_COLLECTION}/${id}`;
  try {
    await updateDoc(doc(db, APPS_COLLECTION, id), {
      isPublished: nextPublished,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAppFeatured(
  id: string,
  isFeatured: boolean,
  featuredOrder: number,
): Promise<void> {
  const path = `${APPS_COLLECTION}/${id}`;
  try {
    await updateDoc(doc(db, APPS_COLLECTION, id), {
      isFeatured: Boolean(isFeatured),
      featuredOrder,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteApp(id: string): Promise<void> {
  const path = `${APPS_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, APPS_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface ImportBuiltInAppsResult {
  /** أسماء التطبيقات اللي اتضافت في Firestore. */
  added: string[];
  /** أسماء التطبيقات اللي اتخطّت لأنها موجودة بالفعل. */
  skipped: string[];
}

/**
 * استيراد التطبيقين الجاهزين (اللي موقع نزّل بيعرضهم من الكود) كمستندات في apps.
 * آمن للتكرار: بيتخطى أي تطبيق موجود بنفس المعرّف أو بنفس الاسم العربي/الإنجليزي،
 * فلو المستندين موجودين مش هيضيف نسخ تانية.
 */
export async function importBuiltInApps(): Promise<ImportBuiltInAppsResult> {
  const added: string[] = [];
  const skipped: string[] = [];

  try {
    const snapshot = await getDocs(
      query(collection(db, APPS_COLLECTION), limit(APPS_QUERY_LIMIT)),
    );

    const takenIds = new Set<string>();
    const takenNames = new Set<string>();

    for (const docSnap of snapshot.docs) {
      takenIds.add(docSnap.id);
      const data = docSnap.data() as Record<string, unknown>;
      for (const rawName of [data.nameAr, data.nameEn]) {
        if (typeof rawName !== 'string') continue;
        const key = normalizeAppNameKey(rawName);
        if (key) takenNames.add(key);
      }
    }

    for (const seed of BUILT_IN_APP_SEEDS) {
      const nameKeys = [seed.payload.nameAr, seed.payload.nameEn]
        .map((name) => normalizeAppNameKey(name))
        .filter((key) => key.length > 0);

      if (takenIds.has(seed.id) || nameKeys.some((key) => takenNames.has(key))) {
        skipped.push(seed.payload.nameAr);
        continue;
      }

      await setDoc(doc(db, APPS_COLLECTION, seed.id), {
        ...seed.payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      takenIds.add(seed.id);
      nameKeys.forEach((key) => takenNames.add(key));
      added.push(seed.payload.nameAr);
    }

    return { added, skipped };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, APPS_COLLECTION);
  }
}
