import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  isValidSeasonYear,
  normalizeSeasonalTheme,
  normalizeSeasonYear,
  type SeasonalTheme,
  type SeasonalThemeSettings,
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
  onData: (settings: SeasonalThemeSettings) => void,
  onError: (message: string, rawError: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, SETTINGS_COLLECTION, THEME_DOC_ID),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData({ season: 'default', seasonYear: null });
        return;
      }
      const data = snapshot.data() as Record<string, unknown>;
      onData({
        season: normalizeSeasonalTheme(data.season),
        seasonYear: normalizeSeasonYear(data.seasonYear),
      });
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

export async function saveSeasonalTheme(
  season: SeasonalTheme,
  seasonYear: number | null = null,
): Promise<void> {
  const themeRef = doc(db, SETTINGS_COLLECTION, THEME_DOC_ID);
  try {
    // Read the document first so every existing theme field is kept intact.
    const snapshot = await getDoc(themeRef);
    const existing = snapshot.exists() ? (snapshot.data() as Record<string, unknown>) : {};

    const nextData: Record<string, unknown> = {
      ...existing,
      season,
      updatedAt: serverTimestamp(),
    };

    if (season === 'newyear' && isValidSeasonYear(seasonYear)) {
      nextData.seasonYear = seasonYear;
    }

    await setDoc(themeRef, nextData, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, THEME_PATH);
  }
}
