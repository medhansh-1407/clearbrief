// Firebase removed - using Express API instead
// Auth is now handled via Express API endpoints
// See: src/services/firestoreService.ts for API mappings

export interface User {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  photoURL?: string;
  providerData?: any[];
  isAnonymous?: boolean;
  tenantId?: string;
  metadata?: {
    creationTime: string;
    lastSignInTime: string;
  };
}

export interface AuthState {
  currentUser: User | null;
  isAuthenticated: boolean;
  loading: boolean;
}

// Local session-based auth (no Firebase)
let currentUser: User | null = null;

export const auth = {
  getCurrentUser: () => currentUser,
  setIsAuthenticated: (user: User | null) => {
    currentUser = user;
  },
};

// Google Auth provider - now uses Express OAuth endpoint
export const googleProvider = {
  signIn: async () => {
    // Redirect to Google OAuth endpoint
    window.location.href = '/api/auth/google';
  },
};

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
    operationType,
    path,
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
  };
  console.error('API Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  // No longer using Firebase - just test API connectivity
  try {
    const response = await fetch('/api/');
    if (!response.ok) {
      console.error('API connection failed');
    }
  } catch (error) {
    console.error('Network error:', error);
  }
}

testConnection();