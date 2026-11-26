import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const BOOTSTRAPPED_ADMIN_EMAIL = 's.samah.ees@gmail.com';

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

function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return {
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
}

export function reportFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = reportFirestoreError(error, operationType, path);
  throw new Error(JSON.stringify(errInfo));
}

export function formatUserFriendlyError(error: unknown, lang: 'ar' | 'en' = 'ar'): string {
  const code = (error as { code?: string })?.code || '';
  const rawMsg = error instanceof Error ? error.message : String(error || '');
  const lower = rawMsg.toLowerCase();

  if (code === 'auth/missing-password') {
    return lang === 'ar'
      ? 'يرجى إدخال كلمة المرور الحالية لتأكيد هويتكِ قبل حذف الحساب.'
      : 'Please enter your current password to verify your identity before deleting your account.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
    return lang === 'ar'
      ? 'كلمة المرور غير صحيحة. لم يتم حذف أي بيانات.'
      : 'Incorrect password. No data was deleted.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return lang === 'ar'
      ? 'تم إغلاق نافذة التحقق قبل إتمام التأكيد. لم يتم حذف أي بيانات.'
      : 'Verification popup was closed before confirmation. No data was modified.';
  }
  if (code === 'auth/requires-recent-login') {
    return lang === 'ar'
      ? 'لأمان حسابكِ، يرجى إعادة تأكيد تسجيل الدخول ثم المحاولة مجدداً.'
      : 'For your security, please re-authenticate and try again.';
  }
  if (code === 'auth/network-request-failed' || lower.includes('network') || lower.includes('offline')) {
    return lang === 'ar'
      ? 'تعذر الاتصال بالشبكة حالياً. تحققي من اتصالكِ بالإنترنت وحاولي مجدداً.'
      : 'Network connection error. Please check your connection and try again.';
  }
  if (
    code === 'permission-denied' ||
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions')
  ) {
    return lang === 'ar'
      ? 'تعذر حفظ التغيير: تأكدي من توثيق بريدكِ الإلكتروني، حالة حسابكِ، وصحة البيانات المدخلة.'
      : 'Action could not be completed due to permissions or account validation rules.';
  }
  if (code === 'unavailable' || code === 'deadline-exceeded' || lower.includes('unavailable')) {
    return lang === 'ar'
      ? 'الخدمة مشغولة أو غير متاحة مؤقتاً. لم تُفقد بياناتكِ، يرجى المحاولة بعد لحظات.'
      : 'The service is temporarily unavailable. Please try again in a moment.';
  }
  if (code === 'not-found' || lower.includes('no document to update')) {
    return lang === 'ar'
      ? 'العنصر المطلوب غير موجود أو تم حذفه مسبقاً.'
      : 'The requested item could not be found or was already removed.';
  }

  return lang === 'ar'
    ? 'حدث خطأ غير متوقع أثناء تنفيذ العملية. يرجى المحاولة مرة أخرى.'
    : 'An unexpected error occurred while processing your request. Please try again.';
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
