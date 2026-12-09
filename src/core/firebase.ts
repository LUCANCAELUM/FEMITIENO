import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export type AiProviderId = 'gemini' | 'openai' | 'anthropic' | 'custom' | 'local';

export interface CloudUserProfile {
  uid: string;
  displayName: string;
  preferredProvider: AiProviderId;
  shareContextWithAi: boolean;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

const VALID_PROVIDERS: AiProviderId[] = ['gemini', 'openai', 'anthropic', 'custom', 'local'];

function sanitizeProvider(val: string | undefined): AiProviderId {
  return VALID_PROVIDERS.includes(val as AiProviderId) ? (val as AiProviderId) : 'gemini';
}

function sanitizeDisplayName(val: string | null | undefined): string {
  return (val ?? 'FEMITIENO User').trim().slice(0, 120) || 'FEMITIENO User';
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export async function loadUserProfile(uid: string): Promise<CloudUserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: typeof data.uid === 'string' ? data.uid : uid,
      displayName: sanitizeDisplayName(typeof data.displayName === 'string' ? data.displayName : undefined),
      preferredProvider: sanitizeProvider(typeof data.preferredProvider === 'string' ? data.preferredProvider : undefined),
      shareContextWithAi: typeof data.shareContextWithAi === 'boolean' ? data.shareContextWithAi : true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureUserProfile(
  user: User,
  defaults: { preferredProvider: AiProviderId; shareContextWithAi: boolean }
): Promise<CloudUserProfile> {
  const existing = await loadUserProfile(user.uid);
  if (existing) return existing;

  const path = `users/${user.uid}`;
  const payload = {
    uid: user.uid,
    displayName: sanitizeDisplayName(user.displayName),
    preferredProvider: sanitizeProvider(defaults.preferredProvider),
    shareContextWithAi: Boolean(defaults.shareContextWithAi),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', user.uid), payload);
    return {
      uid: payload.uid,
      displayName: payload.displayName,
      preferredProvider: payload.preferredProvider,
      shareContextWithAi: payload.shareContextWithAi,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserProfilePrefs(
  uid: string,
  updates: Partial<Pick<CloudUserProfile, 'displayName' | 'preferredProvider' | 'shareContextWithAi'>>
): Promise<void> {
  const path = `users/${uid}`;
  const cleanUpdates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.displayName !== undefined) {
    cleanUpdates.displayName = sanitizeDisplayName(updates.displayName);
  }
  if (updates.preferredProvider !== undefined) {
    cleanUpdates.preferredProvider = sanitizeProvider(updates.preferredProvider);
  }
  if (updates.shareContextWithAi !== undefined) {
    cleanUpdates.shareContextWithAi = Boolean(updates.shareContextWithAi);
  }
  try {
    await updateDoc(doc(db, 'users', uid), cleanUpdates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
