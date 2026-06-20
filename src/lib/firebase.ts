import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  projectId: "gen-lang-client-0149050307",
  appId: "1:737437333878:web:c593189f4a1ddcce2ae257",
  apiKey: "AIzaSyBYTl_DN_Ou6y468ZVpn2BY5yFwmBwQal0",
  authDomain: "gen-lang-client-0149050307.firebaseapp.com",
  storageBucket: "gen-lang-client-0149050307.firebasestorage.app",
  messagingSenderId: "737437333878",
  measurementId: ""
};

const app = initializeApp(firebaseConfig);

// The deploy tool creates the database with a specific ID, but the web SDK connects to the default database unless specified otherwise.
// Since we used set_up_firebase, the database ID used in Firebase is 'ai-studio-b9517a38-4d03-468d-96cb-7ff8898c355e'
export const db = getFirestore(app, "ai-studio-b9517a38-4d03-468d-96cb-7ff8898c355e");
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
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
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

