import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { auth } from './lib/firebase';
import { checkIsAdmin } from './lib/appsService';
import { resolveAuthGateStatus } from './utils/appLogic';
import { AppsDashboard } from './components/AppsDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { UnauthorizedView } from './components/UnauthorizedView';

function AdminConsole() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [adminCheckState, setAdminCheckState] = useState<
    'idle' | 'loading' | 'allowed' | 'denied' | 'error'
  >('idle');

  const verifyAdmin = useCallback(async (currentUser: User) => {
    setAdminCheckState('loading');
    const result = await checkIsAdmin(currentUser.uid);
    setAdminCheckState(result);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setAdminCheckState('idle');
      } else {
        void verifyAdmin(nextUser);
      }
    });
    return unsubscribe;
  }, [verifyAdmin]);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  const gateStatus = resolveAuthGateStatus({
    authReady,
    hasUser: Boolean(user),
    adminCheckState,
  });

  if (gateStatus === 'loading' || gateStatus === 'checking_admin') {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[var(--color-canvas)] p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2
            size={28}
            className="animate-spin text-[var(--color-brand)]"
            aria-hidden="true"
          />
          <p className="text-sm text-[var(--color-ink-secondary)]">
            {gateStatus === 'checking_admin' ? 'جارٍ التحقق من الصلاحيات...' : 'جارٍ التحميل...'}
          </p>
        </div>
      </main>
    );
  }

  if (gateStatus === 'unauthenticated' || !user) {
    return <LoginView />;
  }

  if (gateStatus === 'unauthorized' || gateStatus === 'error') {
    return (
      <UnauthorizedView
        email={user.email}
        uid={user.uid}
        mode={gateStatus}
        onSignOut={handleSignOut}
        onRetry={() => void verifyAdmin(user)}
      />
    );
  }

  return (
    <AppsDashboard
      userUid={user.uid}
      userEmail={user.email}
      onSignOut={handleSignOut}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AdminConsole />
    </ErrorBoundary>
  );
}
