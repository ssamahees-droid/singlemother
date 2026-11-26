import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import {
  DocumentReference,
  collection,
  doc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  formatUserFriendlyError,
  reportFirestoreError,
} from '../lib/firebase';
import type {
  AppRole,
  AppView,
  DailyEnergy,
  Language,
  ShortcutId,
  UserPrivatePreferences,
  UserProfile,
} from '../types';

export interface AppNotice {
  id: number;
  type: 'error' | 'success';
  message: string;
}

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  profile: UserProfile | null;
  profileLoaded: boolean;
  privatePrefs: UserPrivatePreferences | null;
  privatePrefsLoaded: boolean;
  role: AppRole;
  isStaff: boolean;
  lang: Language;
  setLang: (lang: Language) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  innerSubTab: string | null;
  setInnerSubTab: (tab: string | null) => void;
  lifeSubTab: string | null;
  setLifeSubTab: (tab: string | null) => void;
  authError: string | null;
  authNotice: string | null;
  clearAuthError: () => void;
  appNotice: AppNotice | null;
  notifyError: (error: unknown, fallbackAr?: string, fallbackEn?: string) => void;
  notifySuccess: (ar: string, en: string) => void;
  clearAppNotice: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<boolean>;
  signOut: () => Promise<void>;
  completeOnboarding: (displayName: string, consentAccepted: boolean, aiConsentAccepted?: boolean) => Promise<void>;
  updateEnergy: (energy: DailyEnergy) => Promise<void>;
  updateShortcuts: (shortcuts: ShortcutId[]) => Promise<void>;
  updateProfileName: (displayName: string) => Promise<void>;
  updateProfileDetails: (details: {
    displayName?: string;
    bio?: string;
    avatarPreset?: string;
    monthlyBudget?: number;
  }) => Promise<void>;
  localAvatarUrl: string | null;
  setLocalAvatarUrl: (dataUrl: string | null) => void;
  updatePrivatePrefs: (prefs: Partial<Omit<UserPrivatePreferences, 'uid' | 'updatedAt'>>) => Promise<void>;
  blockMember: (targetUid: string) => Promise<void>;
  unblockMember: (targetUid: string) => Promise<void>;
  hidePost: (postId: string) => Promise<void>;
  exportAllUserData: () => Promise<Record<string, unknown>>;
  deleteAccountAndData: (password?: string) => Promise<void>;
  openShortcut: (id: ShortcutId) => void;
  getIdToken: () => Promise<string | null>;
}

const DEFAULT_SHORTCUTS: ShortcutId[] = ['mood', 'brain_dump', 'busy_day', 'finance_add'];

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authRefreshTick, setAuthRefreshTick] = useState(0);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [privatePrefs, setPrivatePrefs] = useState<UserPrivatePreferences | null>(null);
  const [privatePrefsLoaded, setPrivatePrefsLoaded] = useState(false);
  const [staffRole, setStaffRole] = useState<AppRole>('member');
  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem('sm_lang');
    return saved === 'en' ? 'en' : 'ar';
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('sm_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [activeView, setActiveView] = useState<AppView>('home');
  const [innerSubTab, setInnerSubTab] = useState<string | null>(null);
  const [lifeSubTab, setLifeSubTab] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [appNotice, setAppNotice] = useState<AppNotice | null>(null);
  const [localAvatarUrl, setLocalAvatarState] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const clearAppNotice = useCallback(() => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
    setAppNotice(null);
  }, []);

  const notifyError = useCallback(
    (error: unknown, fallbackAr?: string, fallbackEn?: string) => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = null;
      }
      const formatted = formatUserFriendlyError(error, lang);
      const isGeneric =
        formatted.startsWith('حدث خطأ غير متوقع') || formatted.startsWith('An unexpected error occurred');
      const message =
        isGeneric && (fallbackAr || fallbackEn)
          ? lang === 'ar'
            ? fallbackAr || formatted
            : fallbackEn || formatted
          : formatted;
      setAppNotice({ id: Date.now(), type: 'error', message });
    },
    [lang]
  );

  const notifySuccess = useCallback(
    (ar: string, en: string) => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      setAppNotice({
        id: Date.now(),
        type: 'success',
        message: lang === 'ar' ? ar : en,
      });
      noticeTimerRef.current = window.setTimeout(() => {
        setAppNotice(null);
        noticeTimerRef.current = null;
      }, 4000);
    },
    [lang]
  );

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setLocalAvatarState(null);
      return;
    }
    try {
      setLocalAvatarState(localStorage.getItem(`sm_avatar_${user.uid}`));
    } catch {
      setLocalAvatarState(null);
    }
  }, [user, authRefreshTick]);

  const setLocalAvatarUrl = (dataUrl: string | null) => {
    if (!user) return;
    try {
      if (dataUrl) {
        localStorage.setItem(`sm_avatar_${user.uid}`, dataUrl);
      } else {
        localStorage.removeItem(`sm_avatar_${user.uid}`);
      }
      setLocalAvatarState(dataUrl);
    } catch {
      setLocalAvatarState(dataUrl);
    }
  };

  // Sync HTML dir/lang
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('sm_lang', lang);
  }, [lang]);

  // Sync dark class
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('sm_theme', theme);
  }, [theme]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setPrivatePrefs(null);
        setPrivatePrefsLoaded(true);
        setProfileLoaded(true);
        setStaffRole('member');
      }
    });
    return unsub;
  }, []);

  // User profile, private prefs, and RBAC staff role listeners
  useEffect(() => {
    if (!authReady || !user) return;
    if (!user.emailVerified) {
      setProfile(null);
      setPrivatePrefs(null);
      setPrivatePrefsLoaded(true);
      setProfileLoaded(true);
      setStaffRole('member');
      return;
    }
    setProfileLoaded(false);
    setPrivatePrefsLoaded(false);

    const profilePath = `users/${user.uid}`;
    const unsubProfile = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile(data);
          if (data.language && (data.language === 'ar' || data.language === 'en')) {
            setLangState(data.language);
          }
        } else {
          setProfile(null);
        }
        setProfileLoaded(true);
      },
      (err) => {
        reportFirestoreError(err, OperationType.GET, profilePath);
        notifyError(err, 'تعذر تحميل ملفكِ الشخصي مؤقتاً.', 'Unable to load your profile right now.');
        setProfileLoaded(true);
      }
    );

    const prefsPath = `users/${user.uid}/private/preferences`;
    const unsubPrefs = onSnapshot(
      doc(db, 'users', user.uid, 'private', 'preferences'),
      (snap) => {
        if (snap.exists()) {
          setPrivatePrefs(snap.data() as UserPrivatePreferences);
        } else {
          setPrivatePrefs(null);
        }
        setPrivatePrefsLoaded(true);
      },
      (err) => {
        reportFirestoreError(err, OperationType.GET, prefsPath);
        notifyError(err, 'تعذر تحميل إعدادات الخصوصية مؤقتاً.', 'Unable to load privacy preferences right now.');
        setPrivatePrefsLoaded(true);
      }
    );

    const unsubRole = onSnapshot(
      doc(db, 'staff_roles', user.uid),
      (snap) => {
        if (user.email === BOOTSTRAPPED_ADMIN_EMAIL && user.emailVerified) {
          setStaffRole('admin');
          return;
        }
        if (snap.exists()) {
          const data = snap.data() as { role?: AppRole };
          setStaffRole(data.role || 'member');
        } else {
          setStaffRole('member');
        }
      },
      () => {
        if (user.email === BOOTSTRAPPED_ADMIN_EMAIL && user.emailVerified) {
          setStaffRole('admin');
        } else {
          setStaffRole('member');
        }
      }
    );

    return () => {
      unsubProfile();
      unsubPrefs();
      unsubRole();
    };
  }, [authReady, user, authRefreshTick, notifyError]);

  const setLang = async (newLang: Language) => {
    setLangState(newLang);
    if (user && profile) {
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          language: newLang,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        reportFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
        notifyError(err, 'تم تغيير اللغة محلياً، لكن تعذر حفظها سحابياً.', 'Language switched locally, but cloud sync failed.');
      }
    }
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const formatAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      return lang === 'ar'
        ? 'تسجيل البريد الإلكتروني وكلمة المرور غير مفعّل بعد في Firebase Console (Authentication > Sign-in method). يمكنكِ تفعيله من لوحة Firebase أو الدخول مباشرة بحساب Google.'
        : 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication > Sign-in method). Enable it there or continue with Google.';
    }
    if (code === 'auth/email-already-in-use') {
      return lang === 'ar'
        ? 'هذا البريد الإلكتروني مسجل بالفعل. جرّبي تسجيل الدخول أو استعادة كلمة المرور.'
        : 'This email is already registered. Try signing in or resetting your password.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return lang === 'ar'
        ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
        : 'Invalid email or password.';
    }
    if (code === 'auth/weak-password') {
      return lang === 'ar'
        ? 'يفضل اختيار كلمة مرور لا تقل عن 6 أحرف وأرقام.'
        : 'Please choose a password of at least 6 characters.';
    }
    if (code === 'auth/too-many-requests') {
      return lang === 'ar'
        ? 'محاولات متكررة، يرجى الانتظار قليلاً ثم المحاولة مجدداً.'
        : 'Too many attempts. Please wait a moment and try again.';
    }
    return formatUserFriendlyError(err, lang);
  };

  const signInWithGoogle = async () => {
    setAuthError(null);
    setAuthNotice(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  };

  const signUpWithEmail = async (email: string, password: string, displayName: string) => {
    setAuthError(null);
    setAuthNotice(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const cleanName = displayName.trim().slice(0, 80);
      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName });
      }
      await sendEmailVerification(cred.user);
      setAuthNotice(
        lang === 'ar'
          ? 'تم إنشاء الحساب وإرسال رابط التحقق إلى بريدكِ الإلكتروني.'
          : 'Account created. A verification link has been sent to your email.'
      );
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  };

  const sendPasswordReset = async (email: string) => {
    setAuthError(null);
    setAuthNotice(null);
    if (!email.trim()) {
      setAuthError(lang === 'ar' ? 'أدخلي بريدكِ الإلكتروني أولاً.' : 'Please enter your email address first.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setAuthNotice(
        lang === 'ar'
          ? 'تم إرسال رابط استعادة كلمة المرور إلى بريدكِ الإلكتروني.'
          : 'Password reset link sent to your email.'
      );
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    setAuthNotice(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setAuthNotice(
        lang === 'ar'
          ? 'تم إعادة إرسال رسالة التحقق إلى بريدكِ الإلكتروني.'
          : 'Verification email resent.'
      );
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  };

  const refreshAuthUser = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setAuthError(null);
    await auth.currentUser.reload();
    const updated = auth.currentUser;
    setUser(updated);
    setAuthRefreshTick((tick) => tick + 1);
    return Boolean(updated?.emailVerified);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setAuthError(null);
    setAuthNotice(null);
    clearAppNotice();
    setActiveView('home');
  };

  const completeOnboarding = async (
    displayName: string,
    consentAccepted: boolean,
    aiConsentAccepted = false
  ) => {
    if (!user) return;
    const cleanName = displayName.trim().slice(0, 80) || (lang === 'ar' ? 'أم مستقلة' : 'Member');
    const batch = writeBatch(db);
    const userRef = doc(db, 'users', user.uid);
    const prefsRef = doc(db, 'users', user.uid, 'private', 'preferences');

    batch.set(userRef, {
      uid: user.uid,
      displayName: cleanName,
      language: lang,
      dailyEnergy: 'medium',
      shortcutModules: DEFAULT_SHORTCUTS,
      bio: '',
      avatarPreset: 'berry_sprout',
      monthlyBudget: 0,
      consentAccepted,
      accountStatus: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(prefsRef, {
      uid: user.uid,
      email: user.email || '',
      notificationsEnabled: true,
      communityReminders: true,
      defaultAnonymousPosts: false,
      aiConsentAccepted,
      blockedUserIds: [],
      hiddenPostIds: [],
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (err) {
      reportFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      throw err;
    }
  };

  const updateEnergy = async (dailyEnergy: DailyEnergy) => {
    if (!user || !profile) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        dailyEnergy,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      notifyError(err, 'تعذر حفظ مستوى طاقتكِ اليومية.', 'Could not save your daily energy level.');
    }
  };

  const updateShortcuts = async (shortcutModules: ShortcutId[]) => {
    if (!user || !profile) return;
    const bounded = shortcutModules.slice(0, 4);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        shortcutModules: bounded,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      notifyError(err, 'تعذر حفظ الاختصارات السريعة.', 'Could not update your quick shortcuts.');
    }
  };

  const updateProfileName = async (displayName: string) => {
    if (!user || !profile) return;
    const cleanName = displayName.trim().slice(0, 80);
    if (!cleanName) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: cleanName,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      notifyError(err, 'تعذر تحديث الاسم الظاهر.', 'Could not update your display name.');
    }
  };

  const updateProfileDetails = async (details: {
    displayName?: string;
    bio?: string;
    avatarPreset?: string;
    monthlyBudget?: number;
  }) => {
    if (!user || !profile) return;
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (details.displayName !== undefined) {
      const cleanName = details.displayName.trim().slice(0, 80);
      if (cleanName) payload.displayName = cleanName;
    }
    if (details.bio !== undefined) {
      payload.bio = details.bio.trim().slice(0, 280);
    }
    if (details.avatarPreset !== undefined) {
      payload.avatarPreset = details.avatarPreset.slice(0, 40);
    }
    if (details.monthlyBudget !== undefined) {
      payload.monthlyBudget = Math.max(0, Math.min(100000000, Number(details.monthlyBudget) || 0));
    }
    try {
      await updateDoc(doc(db, 'users', user.uid), payload);
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      notifyError(err, 'تعذر حفظ بيانات الملف الشخصي.', 'Could not save profile changes.');
      throw err;
    }
  };

  const updatePrivatePrefs = async (
    prefs: Partial<Omit<UserPrivatePreferences, 'uid' | 'updatedAt'>>
  ) => {
    if (!user) return;
    const ref = doc(db, 'users', user.uid, 'private', 'preferences');
    try {
      if (privatePrefs) {
        await updateDoc(ref, {
          email: user.email || '',
          notificationsEnabled: prefs.notificationsEnabled ?? privatePrefs.notificationsEnabled,
          communityReminders: prefs.communityReminders ?? privatePrefs.communityReminders,
          defaultAnonymousPosts: prefs.defaultAnonymousPosts ?? privatePrefs.defaultAnonymousPosts,
          aiConsentAccepted: prefs.aiConsentAccepted ?? privatePrefs.aiConsentAccepted ?? false,
          blockedUserIds: (prefs.blockedUserIds ?? privatePrefs.blockedUserIds ?? []).slice(0, 100),
          hiddenPostIds: (prefs.hiddenPostIds ?? privatePrefs.hiddenPostIds ?? []).slice(0, 200),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          uid: user.uid,
          email: user.email || '',
          notificationsEnabled: prefs.notificationsEnabled ?? true,
          communityReminders: prefs.communityReminders ?? true,
          defaultAnonymousPosts: prefs.defaultAnonymousPosts ?? false,
          aiConsentAccepted: prefs.aiConsentAccepted ?? false,
          blockedUserIds: (prefs.blockedUserIds ?? []).slice(0, 100),
          hiddenPostIds: (prefs.hiddenPostIds ?? []).slice(0, 200),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      reportFirestoreError(err, OperationType.WRITE, `users/${user.uid}/private/preferences`);
      notifyError(err, 'تعذر تحديث إعدادات الخصوصية.', 'Could not update privacy preferences.');
      throw err;
    }
  };

  const blockMember = async (targetUid: string) => {
    if (!user || !targetUid || targetUid === user.uid || targetUid === 'anonymous') return;
    const current = privatePrefs?.blockedUserIds ?? [];
    if (current.includes(targetUid)) return;
    await updatePrivatePrefs({ blockedUserIds: [...current, targetUid].slice(0, 100) });
  };

  const unblockMember = async (targetUid: string) => {
    if (!user) return;
    const current = privatePrefs?.blockedUserIds ?? [];
    await updatePrivatePrefs({ blockedUserIds: current.filter((id) => id !== targetUid) });
  };

  const hidePost = async (postId: string) => {
    if (!user || !postId) return;
    const current = privatePrefs?.hiddenPostIds ?? [];
    if (current.includes(postId)) return;
    const next = [...current, postId].slice(-200);
    await updatePrivatePrefs({ hiddenPostIds: next });
  };

  const exportAllUserData = async () => {
    if (!user) return {};
    const subcollections = [
      'moods',
      'brain_dumps',
      'cbt_records',
      'journal_entries',
      'tasks',
      'children',
      'meal_plans',
      'finance_entries',
      'beyond_items',
      'projects',
    ];
    const exportObj: Record<string, unknown> = {
      exportedAt: new Date().toISOString(),
      profile,
      preferences: privatePrefs,
    };

    for (const sub of subcollections) {
      try {
        const snap = await getDocs(collection(db, 'users', user.uid, sub));
        exportObj[sub] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      } catch (err) {
        reportFirestoreError(err, OperationType.LIST, `users/${user.uid}/${sub}`);
        notifyError(err, 'تعذر تصدير بعض سجلاتكِ الشخصية.', 'Could not export all personal records.');
        throw err;
      }
    }
    return exportObj;
  };

  const deleteAccountAndData = async (password?: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    const targetUid = currentUser.uid;
    const providers = currentUser.providerData.map((p) => p.providerId);

    // 1. Always verify / re-authenticate BEFORE deleting any Firestore documents
    if (providers.includes('password')) {
      const cleanPass = password?.trim() || '';
      if (!cleanPass) {
        const err = new Error('auth/missing-password') as Error & { code?: string };
        err.code = 'auth/missing-password';
        throw err;
      }
      if (!currentUser.email) {
        const err = new Error('auth/requires-recent-login') as Error & { code?: string };
        err.code = 'auth/requires-recent-login';
        throw err;
      }
      const credential = EmailAuthProvider.credential(currentUser.email, cleanPass);
      await reauthenticateWithCredential(currentUser, credential);
    } else if (providers.includes('google.com')) {
      const provider = new GoogleAuthProvider();
      await reauthenticateWithPopup(currentUser, provider);
    }

    // 2. Delete all user subcollections and profile document using chunked batches
    const subcollections = [
      'moods',
      'brain_dumps',
      'cbt_records',
      'journal_entries',
      'tasks',
      'children',
      'meal_plans',
      'finance_entries',
      'beyond_items',
      'projects',
      'private',
    ];

    const refsToDelete: DocumentReference[] = [];
    for (const sub of subcollections) {
      try {
        const snap = await getDocs(collection(db, 'users', targetUid, sub));
        for (const d of snap.docs) {
          refsToDelete.push(doc(db, 'users', targetUid, sub, d.id));
        }
      } catch (err) {
        reportFirestoreError(err, OperationType.LIST, `users/${targetUid}/${sub}`);
        throw err;
      }
    }
    refsToDelete.push(doc(db, 'users', targetUid));

    const BATCH_LIMIT = 450;
    for (let i = 0; i < refsToDelete.length; i += BATCH_LIMIT) {
      const chunk = refsToDelete.slice(i, i + BATCH_LIMIT);
      const batch = writeBatch(db);
      for (const ref of chunk) {
        batch.delete(ref);
      }
      try {
        await batch.commit();
      } catch (err) {
        reportFirestoreError(err, OperationType.DELETE, `users/${targetUid}`);
        throw err;
      }
    }

    // 3. Delete Firebase Auth account
    await deleteUser(currentUser);

    // 4. Clean local device data only after account deletion succeeded
    try {
      localStorage.removeItem(`sm_avatar_${targetUid}`);
    } catch {
      // ignore storage errors
    }
    setLocalAvatarState(null);
    clearAppNotice();
    setActiveView('home');
  };

  const openShortcut = (id: ShortcutId) => {
    switch (id) {
      case 'mood':
        setInnerSubTab('mood');
        setActiveView('inner_space');
        break;
      case 'brain_dump':
        setInnerSubTab('brain_dump');
        setActiveView('inner_space');
        break;
      case 'hard_day':
        setInnerSubTab('hard_day');
        setActiveView('inner_space');
        break;
      case 'journal':
        setInnerSubTab('journal');
        setActiveView('inner_space');
        break;
      case 'busy_day':
        setLifeSubTab('busy_day');
        setActiveView('life_organizer');
        break;
      case 'finance_add':
        setActiveView('finance');
        break;
      case 'community_vent':
        setActiveView('community');
        break;
      case 'companion':
        setActiveView('companion');
        break;
    }
  };

  const getIdToken = async () => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  };

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      authReady,
      profile,
      profileLoaded,
      privatePrefs,
      privatePrefsLoaded,
      role: staffRole,
      isStaff: staffRole !== 'member',
      lang,
      setLang,
      theme,
      toggleTheme,
      activeView,
      setActiveView,
      innerSubTab,
      setInnerSubTab,
      lifeSubTab,
      setLifeSubTab,
      authError,
      authNotice,
      clearAuthError: () => {
        setAuthError(null);
        setAuthNotice(null);
      },
      appNotice,
      notifyError,
      notifySuccess,
      clearAppNotice,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      refreshAuthUser,
      signOut,
      completeOnboarding,
      updateEnergy,
      updateShortcuts,
      updateProfileName,
      updateProfileDetails,
      localAvatarUrl,
      setLocalAvatarUrl,
      updatePrivatePrefs,
      blockMember,
      unblockMember,
      hidePost,
      exportAllUserData,
      deleteAccountAndData,
      openShortcut,
      getIdToken,
    }),
    [
      user,
      authRefreshTick,
      authReady,
      profile,
      profileLoaded,
      privatePrefs,
      privatePrefsLoaded,
      staffRole,
      lang,
      theme,
      activeView,
      innerSubTab,
      lifeSubTab,
      authError,
      authNotice,
      appNotice,
      notifyError,
      notifySuccess,
      clearAppNotice,
      localAvatarUrl,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
