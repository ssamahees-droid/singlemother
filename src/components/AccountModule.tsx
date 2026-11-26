import React, { useEffect, useState } from 'react';
import {
  Camera,
  Download,
  FileText,
  Globe,
  LogOut,
  Moon,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  UserX,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatUserFriendlyError } from '../lib/firebase';
import { getT } from '../i18n/translations';
import { PWAInstallButton } from './PWAControls';
import { AVATAR_PRESETS, ProfileAvatar } from './ProfileAvatar';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';

function resizeAvatarToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Invalid image'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Read error'));
    reader.readAsDataURL(file);
  });
}

export const AccountModule: React.FC = () => {
  const {
    user,
    profile,
    privatePrefs,
    role,
    lang,
    setLang,
    theme,
    toggleTheme,
    updateProfileDetails,
    localAvatarUrl,
    setLocalAvatarUrl,
    updatePrivatePrefs,
    unblockMember,
    exportAllUserData,
    deleteAccountAndData,
    notifyError,
    notifySuccess,
    signOut,
  } = useApp();
  const t = getT(lang);

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [avatarPreset, setAvatarPreset] = useState(profile?.avatarPreset || 'berry_sprout');

  useEffect(() => {
    if (profile?.displayName) setDisplayName(profile.displayName);
    setBio(profile?.bio || '');
    setAvatarPreset(profile?.avatarPreset || 'berry_sprout');
  }, [profile?.displayName, profile?.bio, profile?.avatarPreset]);

  const [savingProfile, setSavingProfile] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [photoErr, setPhotoErr] = useState<string | null>(null);
  const [prefsBusy, setPrefsBusy] = useState(false);

  const hasPasswordProvider = Boolean(
    user?.providerData?.some((p) => p.providerId === 'password')
  );
  const hasGoogleProvider = Boolean(
    user?.providerData?.some((p) => p.providerId === 'google.com')
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    try {
      await updateProfileDetails({ displayName, bio, avatarPreset });
      setSavedMsg(true);
      notifySuccess('تم حفظ تغييرات الملف الشخصي.', 'Profile changes saved.');
      setTimeout(() => setSavedMsg(false), 2000);
    } catch {
      // error surfaced via notifyError in context
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoErr(null);
    try {
      const dataUrl = await resizeAvatarToDataUrl(file);
      setLocalAvatarUrl(dataUrl);
    } catch {
      setPhotoErr(lang === 'ar' ? 'تعذر قراءة الصورة المختارة.' : 'Could not load selected image.');
    }
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const data = await exportAllUserData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `single-mother-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notifySuccess('تم تجهيز ملف تصدير بياناتكِ بنجاح.', 'Your personal data export is ready.');
    } catch {
      // error surfaced via notifyError in context
    } finally {
      setExporting(false);
    }
  };

  const handlePrefUpdate = async (
    patch: Parameters<typeof updatePrivatePrefs>[0]
  ) => {
    if (prefsBusy) return;
    setPrefsBusy(true);
    try {
      await updatePrivatePrefs(patch);
    } catch {
      // error surfaced via notifyError in context
    } finally {
      setPrefsBusy(false);
    }
  };

  const handleUnblock = async (id: string) => {
    if (prefsBusy) return;
    setPrefsBusy(true);
    try {
      await unblockMember(id);
      notifySuccess('تم إلغاء حظر الحساب.', 'Member unblocked.');
    } catch (err) {
      notifyError(err, 'تعذر إلغاء الحظر حالياً.', 'Could not unblock member right now.');
    } finally {
      setPrefsBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleting || deleteText.trim().toUpperCase() !== 'DELETE') return;
    if (hasPasswordProvider && !deletePassword.trim()) {
      setDeleteErr(
        lang === 'ar'
          ? 'يرجى إدخال كلمة المرور الحالية لتأكيد هويتكِ قبل حذف الحساب.'
          : 'Please enter your current password to verify your identity before deleting your account.'
      );
      return;
    }
    setDeleting(true);
    setDeleteErr(null);
    try {
      await deleteAccountAndData(deletePassword);
    } catch (err) {
      setDeleteErr(formatUserFriendlyError(err, lang));
      setDeleting(false);
    }
  };

  const blockedIds = privatePrefs?.blockedUserIds || [];

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">{lang === 'ar' ? 'الحساب والخصوصية' : 'Account & Privacy'}</h1>
        <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4]">
          {lang === 'ar'
            ? 'تحكمي الكامل في بياناتكِ، خصوصيتكِ، اللغة، وتصدير أو حذف حسابكِ في أي وقت.'
            : 'Full control over your profile, privacy defaults, language, data export, and account deletion.'}
        </p>
      </div>

      {/* Profile & Appearance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveProfile}
          className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">{lang === 'ar' ? 'الملف الشخصي' : 'Profile'}</h2>
            <span className="text-xs text-[#6E6670]">{role}</span>
          </div>

          <div className="flex items-center gap-4">
            <ProfileAvatar
              displayName={displayName}
              preset={avatarPreset}
              localPhotoUrl={localAvatarUrl}
              size="lg"
            />
            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap gap-2">
                <label className="min-h-[36px] px-3 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-black/5 dark:hover:bg-white/5">
                  <Camera className="w-3.5 h-3.5 text-[#633B52]" />
                  <span>{lang === 'ar' ? 'صورة من جهازكِ' : 'Device Photo'}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" />
                </label>
                {localAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => setLocalAvatarUrl(null)}
                    className="min-h-[36px] px-2.5 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] text-xs inline-flex items-center gap-1 text-[#B91C1C]"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'إزالة' : 'Remove'}</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#6E6670] dark:text-[#C8BAC4]">
                {lang === 'ar'
                  ? 'الصورة المرفوعة تُحفظ على هذا المتصفح فقط لحماية الخصوصية (المزامنة السحابية للصور تتطلب تفعيل Firebase Storage).'
                  : 'Uploaded photos stay on this device only; cross-device sync requires Firebase Storage.'}
              </p>
              {photoErr && <p className="text-[11px] text-[#B91C1C]">{photoErr}</p>}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold block">
              {lang === 'ar' ? 'أو اختاري رمزاً محفوظاً:' : 'Or choose a synced emblem:'}
            </span>
            <div className="flex flex-wrap gap-2">
              {AVATAR_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setAvatarPreset(p.id)}
                  className={`min-h-[34px] px-3 rounded-xl text-xs font-medium border flex items-center gap-2 ${
                    avatarPreset === p.id
                      ? 'border-[#633B52] bg-[#633B52]/10 font-semibold'
                      : 'border-[#EAD8DC] dark:border-[#3A323B]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full inline-block"
                    style={{ backgroundColor: p.bg }}
                  />
                  <span>{lang === 'ar' ? p.labelAr : p.labelEn}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold">{t.auth.displayNameLabel}</label>
            <input
              type="text"
              required
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold">
              {lang === 'ar' ? 'نبذة قصيرة عنكِ (اختياري)' : 'Short Bio (Optional)'}
            </label>
            <textarea
              rows={2}
              maxLength={280}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={lang === 'ar' ? 'مثال: أم لطفلين، أتعلم التصميم عن بُعد...' : 'A short note about your journey...'}
              className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
            />
          </div>

          <p className="text-xs text-[#6E6670]">
            {lang === 'ar' ? 'البريد الإلكتروني (خاص بكِ فقط):' : 'Private Email:'} {user?.email}
          </p>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={savingProfile}
              className="min-h-[42px] px-5 rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-xs font-semibold"
            >
              {savingProfile ? t.common.loading : t.common.save}
            </button>
            {savedMsg && <span className="text-xs text-[#633B52]">{lang === 'ar' ? 'تم الحفظ' : 'Saved'}</span>}
          </div>
        </form>

        <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
          <h2 className="text-base font-bold">{lang === 'ar' ? 'اللغة والمظهر والتثبيت' : 'Language, Theme & App'}</h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="min-h-[42px] px-4 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-semibold inline-flex items-center gap-2"
            >
              <Globe className="w-4 h-4" />
              <span>{lang === 'ar' ? 'التبديل إلى English (LTR)' : 'Switch to العربية (RTL)'}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="min-h-[42px] px-4 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-semibold inline-flex items-center gap-2"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              <span>{theme === 'light' ? t.common.darkMode : t.common.lightMode}</span>
            </button>
            <PWAInstallButton />
          </div>
          <p className="text-xs text-[#6E6670] leading-relaxed">{t.auth.recoveryNote}</p>

          <div className="pt-3 border-t border-[#EAD8DC] dark:border-[#3A323B]">
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="min-h-[40px] px-4 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-semibold inline-flex items-center gap-2"
            >
              <FileText className="w-4 h-4 text-[#633B52]" />
              <span>{lang === 'ar' ? 'عرض سياسة الخصوصية وحماية البيانات' : 'View Privacy & Data Policy'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Privacy & Notifications */}
      <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#633B52]" />
          <h2 className="text-base font-bold">{lang === 'ar' ? 'إعدادات الخصوصية والإشعارات والذكاء الاصطناعي' : 'Privacy, Notifications & AI Consent'}</h2>
        </div>

        <div className="space-y-3">
          <label className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] cursor-pointer">
            <span className="text-sm">
              {lang === 'ar'
                ? 'تفعيل النشر بهوية مجهولة افتراضياً في المجتمع'
                : 'Default to anonymous identity when posting in Community'}
            </span>
            <input
              type="checkbox"
              disabled={prefsBusy}
              checked={privatePrefs?.defaultAnonymousPosts ?? false}
              onChange={(e) => handlePrefUpdate({ defaultAnonymousPosts: e.target.checked })}
              className="w-4 h-4 accent-[#633B52]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] cursor-pointer">
            <span className="text-sm">
              {lang === 'ar' ? 'تذكير لطيف داخل التطبيق' : 'Gentle in-app reminders'}
            </span>
            <input
              type="checkbox"
              disabled={prefsBusy}
              checked={privatePrefs?.notificationsEnabled ?? true}
              onChange={(e) => handlePrefUpdate({ notificationsEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#633B52]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] cursor-pointer">
            <div className="space-y-0.5">
              <span className="text-sm font-medium inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#C9826B]" />
                <span>
                  {lang === 'ar'
                    ? 'السماح بالمساعدة الذكية وفرز الأفكار بالذكاء الاصطناعي (اختياري)'
                    : 'Allow Smart Companion & AI Brain-Dump processing (Optional)'}
                </span>
              </span>
              <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
                {lang === 'ar'
                  ? 'لا يُرسل أي محتوى إلا عندما تضغطين بنفسكِ على زر المساعدة.'
                  : 'Nothing is sent automatically; only text you explicitly submit is processed.'}
              </p>
            </div>
            <input
              type="checkbox"
              disabled={prefsBusy}
              checked={privatePrefs?.aiConsentAccepted ?? false}
              onChange={(e) => handlePrefUpdate({ aiConsentAccepted: e.target.checked })}
              className="w-4 h-4 accent-[#633B52]"
            />
          </label>
        </div>
      </div>

      {/* Blocked Members */}
      <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <UserX className="w-4 h-4 text-[#C9826B]" />
          <h2 className="text-base font-bold">
            {lang === 'ar' ? 'الحسابات المحظورة في المجتمع' : 'Blocked Community Accounts'}
          </h2>
        </div>
        {blockedIds.length === 0 ? (
          <p className="text-xs text-[#6E6670]">
            {lang === 'ar' ? 'لا توجد حسابات محظورة حالياً.' : 'You have not blocked any community members.'}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {blockedIds.map((id, idx) => (
              <div
                key={id}
                className="px-3 py-2 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] flex items-center gap-2 text-xs"
              >
                <span>{lang === 'ar' ? `حساب محظور #${idx + 1}` : `Blocked Member #${idx + 1}`}</span>
                <button
                  type="button"
                  disabled={prefsBusy}
                  onClick={() => handleUnblock(id)}
                  className="text-[#633B52] dark:text-[#EAD8DC] font-semibold underline disabled:opacity-50"
                >
                  {lang === 'ar' ? 'إلغاء الحظر' : 'Unblock'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Export, Sign Out & Delete */}
      <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-5">
        <h2 className="text-base font-bold">{lang === 'ar' ? 'بياناتكِ وحسابكِ' : 'Your Data & Account'}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="min-h-[44px] px-5 rounded-xl bg-[#633B52] text-white text-xs font-semibold inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>
              {exporting
                ? t.common.loading
                : lang === 'ar'
                ? 'تصدير جميع بياناتي الشخصية (JSON)'
                : 'Export All My Data (JSON)'}
            </span>
          </button>

          <button
            type="button"
            onClick={signOut}
            className="min-h-[44px] px-5 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-semibold inline-flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.auth.signOut}</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmDelete(!confirmDelete)}
            className="min-h-[44px] px-5 rounded-xl border border-[#B91C1C]/40 text-[#B91C1C] text-xs font-semibold inline-flex items-center gap-2 ms-auto"
          >
            <Trash2 className="w-4 h-4" />
            <span>{lang === 'ar' ? 'حذف الحساب نهائياً' : 'Delete Account Permanently'}</span>
          </button>
        </div>

        {confirmDelete && (
          <div className="p-4 rounded-2xl bg-[#B91C1C]/10 border border-[#B91C1C]/30 space-y-3">
            <p className="text-xs text-[#B91C1C] leading-relaxed">
              {lang === 'ar'
                ? 'سيؤدي هذا إلى حذف دفتركِ وسجلاتكِ الشخصية وحسابكِ نهائياً دون إمكانية الاسترجاع. للتأكيد اكتبي DELETE ثم اضغطي تأكيد الحذف.'
                : 'This permanently deletes your journal, personal logs, and account. Type DELETE below to confirm.'}
            </p>
            {hasGoogleProvider && !hasPasswordProvider && (
              <p className="text-[11px] text-[#6E6670] dark:text-[#C8BAC4]">
                {lang === 'ar'
                  ? 'ستُفتح نافذة Google لإعادة التحقق من هويتكِ قبل حذف الحساب والبيانات.'
                  : 'A Google popup will ask you to re-verify your identity before any data is deleted.'}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={deleteText}
                onChange={(e) => setDeleteText(e.target.value)}
                placeholder="DELETE"
                className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#19161A] border border-[#B91C1C]/40 text-xs font-mono-nums"
              />
              {hasPasswordProvider && (
                <input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder={lang === 'ar' ? 'كلمة المرور الحالية للتأكيد' : 'Current password'}
                  className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#19161A] border border-[#B91C1C]/40 text-xs"
                />
              )}
              <button
                type="button"
                disabled={
                  deleting ||
                  deleteText.trim().toUpperCase() !== 'DELETE' ||
                  (hasPasswordProvider && !deletePassword.trim())
                }
                onClick={handleDeleteAccount}
                className="min-h-[40px] px-4 rounded-xl bg-[#B91C1C] disabled:opacity-50 text-white text-xs font-semibold"
              >
                {deleting ? t.common.loading : lang === 'ar' ? 'تأكيد الحذف النهائي' : 'Confirm Permanent Deletion'}
              </button>
            </div>
            {deleteErr && <p className="text-xs text-[#B91C1C]">{deleteErr}</p>}
          </div>
        )}
      </div>

      <PrivacyPolicyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} lang={lang} />
    </div>
  );
};
