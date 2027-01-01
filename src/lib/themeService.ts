import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  normalizeSeasonalTheme,
  type SeasonalTheme,
} from '../utils/themeLogic';
import {
  buildFirestoreErrorInfo,
  db,
  handleFirestoreError,
  isPermissionDeniedError,
  OperationType,
} from './firebase';

const SETTINGS_COLLECTION = 'settings';
const THEME_DOC_ID = 'theme';
const THEME_PATH = `${SETTINGS_COLLECTION}/${THEME_DOC_ID}`;

export function subscribeToSeasonalTheme(
  onData: (season: SeasonalTheme) => void,
  onError: (message: string, rawError: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, SETTINGS_COLLECTION, THEME_DOC_ID),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData('default');
        return;
      }
      const data = snapshot.data() as Record<string, unknown>;
      onData(normalizeSeasonalTheme(data.season));
    },
    (error) => {
      const errInfo = buildFirestoreErrorInfo(error, OperationType.GET, THEME_PATH);
      console.error('Firestore Error: ', JSON.stringify(errInfo));
      const message = isPermissionDeniedError(error)
        ? 'ليست لديك صلاحية قراءة إعدادات المظهر الموسمي.'
        : 'تعذّر تحميل المظهر الموسمي من Firestore.';
      onError(message, error);
    },
  );
}

export async function saveSeasonalTheme(season: SeasonalTheme): Promise<void> {
  try {
    await setDoc(
      doc(db, SETTINGS_COLLECTION, THEME_DOC_ID),
      {
        season,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, THEME_PATH);
  }
}
