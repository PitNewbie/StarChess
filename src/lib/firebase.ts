import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { MatchEndReason, MatchResultType } from './ranks';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
  path: string | null,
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
  console.error('Firestore Error:', JSON.stringify(errInfo));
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

export interface UserProfile {
  uid: string;
  nickname: string;
  countryCode: string;
  countryName: string;
  rankIndex: number;
  stars: number;
  wins: number;
  losses: number;
  draws: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface MatchRecord {
  matchId: string;
  ownerId: string;
  opponentName: string;
  opponentCountryCode: string;
  opponentCountryName: string;
  opponentRankIndex: number;
  playerColor: 'w' | 'b';
  result: MatchResultType;
  reason: MatchEndReason;
  starDelta: number;
  rankBefore: number;
  rankAfter: number;
  totalMoves: number;
  durationSec: number;
  createdAt?: Timestamp | null;
}

export function sanitizeNickname(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_ .\-]/g, '').trim();
  if (cleaned.length < 2) return 'PemainCatur';
  return cleaned.slice(0, 24);
}

export async function signInWithGoogle(): Promise<User> {
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export async function logoutPlayer(): Promise<void> {
  await signOut(auth);
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserProfile(
  uid: string,
  nickname: string,
  countryCode: string,
  countryName: string,
): Promise<UserProfile> {
  const safeNick = sanitizeNickname(nickname);
  const safeCode = countryCode.toUpperCase().slice(0, 2);
  const safeCountry = countryName.trim().slice(0, 64) || 'Indonesia';
  const path = `users/${uid}`;

  try {
    await setDoc(doc(db, 'users', uid), {
      uid,
      nickname: safeNick,
      countryCode: safeCode,
      countryName: safeCountry,
      rankIndex: 0,
      stars: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const created = await fetchUserProfile(uid);
    return (
      created || {
        uid,
        nickname: safeNick,
        countryCode: safeCode,
        countryName: safeCountry,
        rankIndex: 0,
        stars: 0,
        wins: 0,
        losses: 0,
        draws: 0,
      }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserProfileDetails(
  uid: string,
  nickname: string,
  countryCode: string,
  countryName: string,
): Promise<void> {
  const safeNick = sanitizeNickname(nickname);
  const safeCode = countryCode.toUpperCase().slice(0, 2);
  const safeCountry = countryName.trim().slice(0, 64) || 'Indonesia';
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      nickname: safeNick,
      countryCode: safeCode,
      countryName: safeCountry,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordMatchAndUpdateProfile(params: {
  profile: UserProfile;
  opponentName: string;
  opponentCountryCode: string;
  opponentCountryName: string;
  opponentRankIndex: number;
  playerColor: 'w' | 'b';
  result: MatchResultType;
  reason: MatchEndReason;
  starDelta: number;
  rankAfter: number;
  starsAfter: number;
  totalMoves: number;
  durationSec: number;
}): Promise<MatchRecord> {
  const { profile } = params;
  const uid = profile.uid;
  const matchId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const batch = writeBatch(db);

  const userRef = doc(db, 'users', uid);
  const matchRef = doc(db, 'users', uid, 'matches', matchId);

  const nextWins = profile.wins + (params.result === 'win' ? 1 : 0);
  const nextLosses = profile.losses + (params.result === 'loss' ? 1 : 0);
  const nextDraws = profile.draws + (params.result === 'draw' ? 1 : 0);

  const safeOppName = params.opponentName.trim().slice(0, 48) || 'Pemain Global';
  const safeOppCode = params.opponentCountryCode.toUpperCase().slice(0, 2) || 'ID';
  const safeOppCountry = params.opponentCountryName.trim().slice(0, 64) || 'Indonesia';
  const boundedMoves = Math.max(0, Math.min(1000, Math.round(params.totalMoves)));
  const boundedDuration = Math.max(0, Math.min(7200, Math.round(params.durationSec)));

  batch.update(userRef, {
    rankIndex: params.rankAfter,
    stars: params.starsAfter,
    wins: nextWins,
    losses: nextLosses,
    draws: nextDraws,
    updatedAt: serverTimestamp(),
  });

  const matchPayload = {
    matchId,
    ownerId: uid,
    opponentName: safeOppName,
    opponentCountryCode: safeOppCode,
    opponentCountryName: safeOppCountry,
    opponentRankIndex: Math.max(0, Math.min(7, params.opponentRankIndex)),
    playerColor: params.playerColor,
    result: params.result,
    reason: params.reason,
    starDelta: Math.max(-3, Math.min(4, params.starDelta)),
    rankBefore: profile.rankIndex,
    rankAfter: params.rankAfter,
    totalMoves: boundedMoves,
    durationSec: boundedDuration,
    createdAt: serverTimestamp(),
  };

  batch.set(matchRef, matchPayload);

  try {
    await batch.commit();
    return {
      ...matchPayload,
      createdAt: Timestamp.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/matches/${matchId}`);
  }
}

export async function fetchMatchHistory(uid: string): Promise<MatchRecord[]> {
  const path = `users/${uid}/matches`;
  try {
    const q = query(
      collection(db, 'users', uid, 'matches'),
      where('ownerId', '==', uid),
      limit(100),
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => d.data() as MatchRecord);
    items.sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() ?? 0;
      const tb = b.createdAt?.toMillis?.() ?? 0;
      return tb - ta;
    });
    return items.slice(0, 40);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
