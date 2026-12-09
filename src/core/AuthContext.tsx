import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  AiProviderId,
  auth,
  CloudUserProfile,
  ensureUserProfile,
  signInWithGoogle,
  signOutAccount,
  updateUserProfilePrefs,
} from './firebase';
import { useStore } from './store';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: CloudUserProfile | null;
  signingIn: boolean;
  authError: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  syncPreferences: (updates: Partial<Pick<CloudUserProfile, 'preferredProvider' | 'shareContextWithAi' | 'displayName'>>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { prefFlag, prefStr, setPref } = useStore();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CloudUserProfile | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (!nextUser) {
        setProfile(null);
        setAuthReady(true);
        return;
      }
      try {
        const localProvider = (prefStr('mira_provider', 'gemini') as AiProviderId) || 'gemini';
        const localShare = prefFlag('mira_share_context', true);
        if (nextUser.emailVerified) {
          const loaded = await ensureUserProfile(nextUser, {
            preferredProvider: localProvider,
            shareContextWithAi: localShare,
          });
          setProfile(loaded);
          setPref('mira_provider', loaded.preferredProvider);
          setPref('mira_share_context', loaded.shareContextWithAi ? '1' : '0');
        }
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Unable to load account profile.');
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const signIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled or failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const signOut = async () => {
    setAuthError(null);
    await signOutAccount();
    setProfile(null);
  };

  const syncPreferences = async (
    updates: Partial<Pick<CloudUserProfile, 'preferredProvider' | 'shareContextWithAi' | 'displayName'>>
  ) => {
    if (!user || !user.emailVerified) return;
    await updateUserProfilePrefs(user.uid, updates);
    setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        profile,
        signingIn,
        authError,
        signIn,
        signOut,
        syncPreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside FirebaseProvider');
  return ctx;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Something went wrong.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] flex items-center justify-center p-6">
          <div className="femi-card max-w-md w-full p-5 space-y-3 text-center">
            <h2 className="text-lg font-semibold">Unable to complete request</h2>
            <p className="text-xs break-words" style={{ color: 'var(--femi-muted)' }}>
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="femi-btn-primary px-5 text-sm font-semibold cursor-pointer"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
