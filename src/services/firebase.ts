import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Firestore,
  Timestamp,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import appletFirebaseConfig from '../../firebase-applet-config.json';
import { MuralItem, MuralItemDraft } from '../types/muralia';
import { toLocalDateTimeInputValue } from '../utils/dateUtils';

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

const env = import.meta.env;

const rawConfig = {
  apiKey: (appletFirebaseConfig.apiKey || env.VITE_FIREBASE_API_KEY || '').trim(),
  authDomain: (appletFirebaseConfig.authDomain || env.VITE_FIREBASE_AUTH_DOMAIN || '').trim(),
  projectId: (appletFirebaseConfig.projectId || env.VITE_FIREBASE_PROJECT_ID || '').trim(),
  storageBucket: (
    appletFirebaseConfig.storageBucket ||
    env.VITE_FIREBASE_STORAGE_BUCKET ||
    ''
  ).trim(),
  messagingSenderId: (
    appletFirebaseConfig.messagingSenderId ||
    env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    ''
  ).trim(),
  appId: (appletFirebaseConfig.appId || env.VITE_FIREBASE_APP_ID || '').trim(),
};

const firestoreDatabaseId = (
  appletFirebaseConfig.firestoreDatabaseId ||
  env.VITE_FIREBASE_DATABASE_ID ||
  ''
).trim();

export const BOOTSTRAPPED_REPRESENTATIVE_EMAIL = 'netofeiertag@gmail.com';
export const configuredRepresentativeUid = (env.VITE_REPRESENTATIVE_UID ?? '').trim();
export const firebaseProjectId = rawConfig.projectId;

export const isFirebaseConfigured = Boolean(
  rawConfig.apiKey &&
    rawConfig.authDomain &&
    rawConfig.projectId &&
    rawConfig.projectId !== 'remixed-project-id' &&
    rawConfig.appId
);

export const MURAL_COLLECTION = 'mural_items';
export const REPRESENTATIVES_COLLECTION = 'representatives';

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

if (isFirebaseConfigured) {
  appInstance = getApps().length > 0 ? getApps()[0] : initializeApp(rawConfig);
  authInstance = getAuth(appInstance);
  dbInstance =
    firestoreDatabaseId && firestoreDatabaseId !== '(default)'
      ? getFirestore(appInstance, firestoreDatabaseId)
      : getFirestore(appInstance);
}

export const auth = authInstance;
export const db = dbInstance;

async function testConnection() {
  if (!dbInstance) return;
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = authInstance?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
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

export function formatUserFriendlyFirestoreError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'Permissão negada pelo Firestore. Apenas a conta Google autorizada como representante pode gravar ou editar registros.';
  }
  if (raw.includes('offline') || raw.includes('unavailable')) {
    return 'Sem conexão com o Firestore no momento. Tente novamente em instantes.';
  }
  if (raw.includes('Quota exceeded')) {
    return 'Limite diário gratuito do Firestore atingido. A cota é renovada automaticamente no dia seguinte.';
  }
  return 'Não foi possível concluir a operação no Firestore. Tente novamente.';
}

function formatFirestoreTimestamp(value: unknown): string {
  if (value instanceof Timestamp) {
    return toLocalDateTimeInputValue(value.toDate());
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return toLocalDateTimeInputValue(new Date());
}

function normalizeDueDateForSchema(dueDate: string): string {
  // Garante exatamente YYYY-MM-DDTHH:mm (16 caracteres) conforme firebase-blueprint.json
  return dueDate.trim().slice(0, 16);
}

export async function checkRepresentativeAuthorization(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAPPED_REPRESENTATIVE_EMAIL.toLowerCase()) {
    return true;
  }
  if (!dbInstance) return false;
  try {
    const snap = await getDoc(doc(dbInstance, REPRESENTATIVES_COLLECTION, user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export function subscribeToRepresentativeAuth(callback: (user: User | null) => void): () => void {
  if (!authInstance) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(authInstance, callback);
}

export async function signInRepresentativeWithGoogle(): Promise<User> {
  if (!authInstance) {
    throw new Error('Firebase não configurado.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await signInWithPopup(authInstance, provider);
  return credential.user;
}

export async function signOutRepresentative(): Promise<void> {
  if (!authInstance) return;
  await signOut(authInstance);
}

export function subscribeToMuralItems(
  onData: (items: MuralItem[]) => void,
  onError: (message: string) => void
): () => void {
  if (!dbInstance) {
    return () => {};
  }
  const q = query(collection(dbInstance, MURAL_COLLECTION), where('isPublic', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: MuralItem[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          title: String(data.title ?? ''),
          subject: data.subject,
          type: data.type,
          dueDate: String(data.dueDate ?? ''),
          origin: String(data.origin ?? ''),
          materialUrl: data.materialUrl ? String(data.materialUrl) : undefined,
          materialLabel: data.materialLabel ? String(data.materialLabel) : undefined,
          description: data.description ? String(data.description) : undefined,
          roomChange: data.roomChange,
          updatedAt: formatFirestoreTimestamp(data.updatedAt),
          updatedBy: data.updatedBy ? String(data.updatedBy) : undefined,
        } as MuralItem;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, MURAL_COLLECTION);
      } catch (wrapped) {
        onError(formatUserFriendlyFirestoreError(wrapped));
      }
    }
  );
}

function buildCreatePayload(
  item: {
    title: string;
    subject: MuralItem['subject'];
    type: MuralItem['type'];
    dueDate: string;
    origin: string;
    materialUrl?: string;
    materialLabel?: string;
    description?: string;
    roomChange?: MuralItem['roomChange'];
    updatedBy?: string;
  },
  authorUid: string
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    title: item.title.trim().slice(0, 160),
    subject: item.subject,
    type: item.type,
    dueDate: normalizeDueDateForSchema(item.dueDate),
    origin: item.origin.trim().slice(0, 80),
    isPublic: true,
    authorUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (item.materialUrl && item.materialUrl.trim()) {
    payload.materialUrl = item.materialUrl.trim().slice(0, 500);
  }
  if (item.materialLabel && item.materialLabel.trim()) {
    payload.materialLabel = item.materialLabel.trim().slice(0, 140);
  }
  if (item.description && item.description.trim()) {
    payload.description = item.description.trim().slice(0, 1000);
  }
  if (item.updatedBy && item.updatedBy.trim()) {
    payload.updatedBy = item.updatedBy.trim().slice(0, 80);
  }
  if (item.roomChange) {
    payload.roomChange = {
      fromRoom: item.roomChange.fromRoom.slice(0, 80),
      toRoom: item.roomChange.toRoom.slice(0, 80),
      ...(item.roomChange.scheduleSlotId
        ? { scheduleSlotId: item.roomChange.scheduleSlotId.slice(0, 40) }
        : {}),
    };
  }

  return payload;
}

export async function createMuralItemInFirestore(
  id: string,
  draft: MuralItemDraft,
  updatedBy: string
): Promise<void> {
  if (!dbInstance || !authInstance?.currentUser) {
    throw new Error('Faça login com a conta Google autorizada para cadastrar registros.');
  }
  const path = `${MURAL_COLLECTION}/${id}`;
  try {
    const payload = buildCreatePayload(
      { ...draft, updatedBy },
      authInstance.currentUser.uid
    );
    await setDoc(doc(dbInstance, MURAL_COLLECTION, id), payload);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.CREATE, path);
    } catch (wrapped) {
      throw new Error(formatUserFriendlyFirestoreError(wrapped));
    }
  }
}

export async function updateMuralItemInFirestore(
  id: string,
  draft: MuralItemDraft,
  updatedBy: string
): Promise<void> {
  if (!dbInstance || !authInstance?.currentUser) {
    throw new Error('Faça login com a conta Google autorizada para editar registros.');
  }
  const path = `${MURAL_COLLECTION}/${id}`;
  const payload: Record<string, unknown> = {
    title: draft.title.trim().slice(0, 160),
    subject: draft.subject,
    type: draft.type,
    dueDate: normalizeDueDateForSchema(draft.dueDate),
    origin: draft.origin.trim().slice(0, 80),
    isPublic: true,
    updatedBy: updatedBy.trim().slice(0, 80),
    updatedAt: serverTimestamp(),
    materialUrl: draft.materialUrl?.trim()
      ? draft.materialUrl.trim().slice(0, 500)
      : deleteField(),
    materialLabel: draft.materialLabel?.trim()
      ? draft.materialLabel.trim().slice(0, 140)
      : deleteField(),
    description: draft.description?.trim()
      ? draft.description.trim().slice(0, 1000)
      : deleteField(),
  };

  try {
    await updateDoc(doc(dbInstance, MURAL_COLLECTION, id), payload);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } catch (wrapped) {
      throw new Error(formatUserFriendlyFirestoreError(wrapped));
    }
  }
}

export async function deleteMuralItemFromFirestore(id: string): Promise<void> {
  if (!dbInstance) {
    throw new Error('Firebase não configurado.');
  }
  const path = `${MURAL_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(dbInstance, MURAL_COLLECTION, id));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, path);
    } catch (wrapped) {
      throw new Error(formatUserFriendlyFirestoreError(wrapped));
    }
  }
}

export async function saveBatchToFirestore(items: MuralItem[]): Promise<void> {
  if (!dbInstance || !authInstance?.currentUser) {
    throw new Error('Faça login com a conta Google autorizada para gravar no Firestore.');
  }
  const authorUid = authInstance.currentUser.uid;
  try {
    const batch = writeBatch(dbInstance);
    for (const item of items) {
      const docRef = doc(dbInstance, MURAL_COLLECTION, item.id);
      batch.set(docRef, buildCreatePayload(item, authorUid));
    }
    await batch.commit();
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, MURAL_COLLECTION);
    } catch (wrapped) {
      throw new Error(formatUserFriendlyFirestoreError(wrapped));
    }
  }
}

export async function authorizeRepresentativeUidInFirestore(
  targetUid: string,
  label: string
): Promise<void> {
  if (!dbInstance || !authInstance?.currentUser) {
    throw new Error('Faça login com a conta Google autorizada primeiro.');
  }
  const cleanUid = targetUid.trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanUid)) {
    throw new Error('UID inválido. Use o identificador alfanumérico exibido no Firebase Authentication.');
  }
  const cleanLabel = label.trim().slice(0, 80);
  if (cleanLabel.length < 2) {
    throw new Error('Informe um nome curto para identificar o representante.');
  }
  const path = `${REPRESENTATIVES_COLLECTION}/${cleanUid}`;
  try {
    await setDoc(doc(dbInstance, REPRESENTATIVES_COLLECTION, cleanUid), {
      role: 'representative',
      label: cleanLabel,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.CREATE, path);
    } catch (wrapped) {
      throw new Error(formatUserFriendlyFirestoreError(wrapped));
    }
  }
}
