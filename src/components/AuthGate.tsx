import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Globe,
  KeyRound,
  LayoutGrid,
  Mail,
  Palette,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatUserFriendlyError } from '../lib/firebase';
import { getT } from '../i18n/translations';
import { PWAInstallButton } from './PWAControls';
import { BrandLogoLockup } from './BrandMark';
import { BrandIdentityModule } from './BrandIdentityModule';
import { UIPrototypeModule } from './UIPrototypeModule';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';
import brandStationeryImg from '../assets/images/brand_editorial_stationery_1795693228309.jpg';

export const AuthGate: React.FC<{ mode: 'signin' | 'verify_email' | 'onboarding' }> = ({ mode }) => {
  const {
    user,
    lang,
    setLang,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    refreshAuthUser,
    authError,
    authNotice,
    clearAuthError,
    completeOnboarding,
    signOut,
  } = useApp();
  const t = getT(lang);

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [consentChecked, setConsentChecked] = useState(false);
  const [aiConsentChecked, setAiConsentChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [previewPanel, setPreviewPanel] = useState<'auth' | 'ui' | 'brand'>('auth');
  const [privacyOpen, setPrivacyOpen] = useState(false);

  // Email/password auth tab state
  const [emailTab, setEmailTab] = useState<'login' | 'signup' | 'reset'>('login');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [signupNameInput, setSignupNameInput] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [onboardError, setOnboardError] = useState<string | null>(null);

  const handleOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentChecked || submitting) return;
    setSubmitting(true);
    setOnboardError(null);
    try {
      await completeOnboarding(displayName, true, aiConsentChecked);
    } catch (err) {
      setOnboardError(formatUserFriendlyError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailBusy(true);
    try {
      if (emailTab === 'login') {
        await signInWithEmail(emailInput, passwordInput);
      } else if (emailTab === 'signup') {
        await signUpWithEmail(emailInput, passwordInput, signupNameInput);
      } else {
        await sendPasswordReset(emailInput);
      }
    } finally {
      setEmailBusy(false);
    }
  };

  const handleCheckVerified = async () => {
    setEmailBusy(true);
    setVerifyMsg(null);
    try {
      const verified = await refreshAuthUser();
      if (!verified) {
        setVerifyMsg(
          lang === 'ar'
            ? 'لم يتم تأكيد البريد بعد. افتحي الرسالة واضغطي رابط التأكيد ثم حاولي مجدداً.'
            : 'Email is not verified yet. Please click the verification link in your inbox, then check again.'
        );
      }
    } finally {
      setEmailBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F3EF] dark:bg-[#19161A] text-[#343139] dark:text-[#F8F3EF] flex flex-col">
      <header className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-[#EAD8DC]/70 dark:border-[#3A323B]">
        <button
          type="button"
          onClick={() => setPreviewPanel('auth')}
          className="shrink-0 text-start focus:outline-none min-h-[44px] flex items-center"
        >
          <BrandLogoLockup variant="secondary" surface="ivory" adaptiveDark compact />
        </button>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setPreviewPanel((prev) => (prev === 'ui' ? 'auth' : 'ui'))}
            className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              previewPanel === 'ui'
                ? 'bg-[#633B52] text-[#F8F3EF]'
                : 'border border-[#EAD8DC] dark:border-[#3A323B] bg-white/80 dark:bg-[#231E24] hover:border-[#633B52]/50'
            }`}
          >
            {previewPanel === 'ui' ? (
              <>
                <ArrowLeft className="w-4 h-4" />
                <span>{lang === 'ar' ? 'العودة للدخول' : 'Back to Sign In'}</span>
              </>
            ) : (
              <>
                <LayoutGrid className="w-4 h-4 text-[#C9826B]" />
                <span>{t.nav.ui_showcase}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setPreviewPanel((prev) => (prev === 'brand' ? 'auth' : 'brand'))}
            className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              previewPanel === 'brand'
                ? 'bg-[#633B52] text-[#F8F3EF]'
                : 'border border-[#EAD8DC] dark:border-[#3A323B] bg-white/80 dark:bg-[#231E24] hover:border-[#633B52]/50'
            }`}
          >
            {previewPanel === 'brand' ? (
              <>
                <ArrowLeft className="w-4 h-4" />
                <span>{lang === 'ar' ? 'العودة للدخول' : 'Back to Sign In'}</span>
              </>
            ) : (
              <>
                <Palette className="w-4 h-4 text-[#633B52] dark:text-[#EAD8DC]" />
                <span>{t.nav.brand}</span>
              </>
            )}
          </button>

          <PWAInstallButton compact />

          <button
            type="button"
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] bg-white/70 dark:bg-[#231E24] text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap"
          >
            <Globe className="w-4 h-4" />
            <span>{t.common.switchLang}</span>
          </button>
        </div>
      </header>

      {previewPanel === 'ui' ? (
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <UIPrototypeModule />
        </main>
      ) : previewPanel === 'brand' ? (
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <BrandIdentityModule />
        </main>
      ) : (
        <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-8 flex items-center">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-7 lg:p-9 flex flex-col justify-between space-y-6">
              {mode === 'signin' ? (
                <>
                  <div className="space-y-3">
                    <p className="text-xs font-semibold tracking-wider uppercase text-[#633B52] dark:text-[#C9826B]">
                      {lang === 'ar' ? 'مساحة دعم وتنظيم واقعية' : 'Grounded Support & Life Organization'}
                    </p>
                    <h1
                      className="text-2xl lg:text-3xl font-bold leading-snug"
                      style={{ textWrap: 'balance' }}
                    >
                      {t.auth.signInHeading}
                    </h1>
                    <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
                      {t.auth.signInSub}
                    </p>
                  </div>

                  <div className="space-y-4 pt-3 border-t border-[#EAD8DC] dark:border-[#3A323B]">
                    {authError && (
                      <div className="p-3 rounded-xl bg-[#B91C1C]/10 border border-[#B91C1C]/30 text-xs text-[#B91C1C] leading-relaxed">
                        {authError}
                      </div>
                    )}
                    {authNotice && (
                      <div className="p-3 rounded-xl bg-[#879783]/15 border border-[#879783]/40 text-xs text-[#343139] dark:text-[#F8F3EF] leading-relaxed">
                        {authNotice}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={signInWithGoogle}
                      className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-[#633B52] hover:bg-[#533044] text-[#F8F3EF] font-semibold text-sm transition-colors flex items-center justify-center gap-3"
                    >
                      <ShieldCheck className="w-5 h-5" />
                      <span>{t.auth.signInGoogle}</span>
                    </button>

                    <div className="flex items-center gap-3 text-[11px] text-[#6E6670] dark:text-[#C8BAC4]">
                      <div className="flex-1 h-px bg-[#EAD8DC] dark:bg-[#3A323B]" />
                      <span>{lang === 'ar' ? 'أو بالبريد الإلكتروني' : 'Or with Email'}</span>
                      <div className="flex-1 h-px bg-[#EAD8DC] dark:bg-[#3A323B]" />
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B]">
                      {[
                        { id: 'login', ar: 'تسجيل الدخول', en: 'Sign In' },
                        { id: 'signup', ar: 'حساب جديد', en: 'Create Account' },
                        { id: 'reset', ar: 'نسيت كلمة المرور', en: 'Reset' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            clearAuthError();
                            setEmailTab(tab.id as 'login' | 'signup' | 'reset');
                          }}
                          className={`min-h-[36px] px-2 rounded-lg text-xs font-semibold transition-colors ${
                            emailTab === tab.id
                              ? 'bg-[#633B52] text-white'
                              : 'text-[#6E6670] dark:text-[#C8BAC4]'
                          }`}
                        >
                          {lang === 'ar' ? tab.ar : tab.en}
                        </button>
                      ))}
                    </div>

                    <form onSubmit={handleEmailAuth} className="space-y-3">
                      {emailTab === 'signup' && (
                        <input
                          type="text"
                          required
                          maxLength={80}
                          value={signupNameInput}
                          onChange={(e) => setSignupNameInput(e.target.value)}
                          placeholder={lang === 'ar' ? 'الاسم الظاهر (مثال: أم لينة)' : 'Display name'}
                          className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
                        />
                      )}
                      <input
                        type="email"
                        required
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder={lang === 'ar' ? 'البريد الإلكتروني' : 'Email address'}
                        className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
                      />
                      {emailTab !== 'reset' && (
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder={lang === 'ar' ? 'كلمة المرور (6 أحرف فأكثر)' : 'Password (6+ chars)'}
                          className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
                        />
                      )}
                      <button
                        type="submit"
                        disabled={emailBusy}
                        className="w-full min-h-[44px] px-5 rounded-xl border border-[#633B52] text-[#633B52] dark:text-[#EAD8DC] hover:bg-[#633B52]/10 disabled:opacity-50 font-semibold text-xs inline-flex items-center justify-center gap-2"
                      >
                        {emailTab === 'reset' ? <KeyRound className="w-4 h-4" /> : <Mail className="w-4 h-4" />}
                        <span>
                          {emailBusy
                            ? t.common.loading
                            : emailTab === 'login'
                            ? lang === 'ar'
                              ? 'دخول بالبريد الإلكتروني'
                              : 'Sign In with Email'
                            : emailTab === 'signup'
                            ? lang === 'ar'
                              ? 'إنشاء حساب وإرسال رابط التحقق'
                              : 'Create Account & Verify Email'
                            : lang === 'ar'
                            ? 'إرسال رابط استعادة كلمة المرور'
                            : 'Send Reset Link'}
                        </span>
                      </button>
                    </form>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setPrivacyOpen(true)}
                        className="text-xs font-semibold text-[#633B52] dark:text-[#EAD8DC] underline underline-offset-4"
                      >
                        {lang === 'ar' ? 'قراءة سياسة الخصوصية وحماية البيانات' : 'Read Privacy & Data Policy'}
                      </button>
                    </div>
                  </div>
                </>
              ) : mode === 'verify_email' ? (
                <div className="space-y-6 my-auto">
                  <div className="space-y-2">
                    <div className="w-11 h-11 rounded-2xl bg-[#633B52]/10 flex items-center justify-center text-[#633B52] dark:text-[#EAD8DC]">
                      <Mail className="w-5 h-5" />
                    </div>
                    <h1 className="text-2xl font-bold">
                      {lang === 'ar' ? 'تأكيد البريد الإلكتروني' : 'Verify Your Email'}
                    </h1>
                    <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
                      {lang === 'ar'
                        ? `لحماية مساحتكِ الخاصة، يرجى فتح رسالة التحقق المرسلة إلى (${user?.email || ''}) والضغط على الرابط قبل المتابعة.`
                        : `To protect your private workspace, please open the verification link sent to (${user?.email || ''}) before continuing.`}
                    </p>
                  </div>

                  {(authError || verifyMsg) && (
                    <div className="p-3 rounded-xl bg-[#B91C1C]/10 border border-[#B91C1C]/30 text-xs text-[#B91C1C]">
                      {verifyMsg || authError}
                    </div>
                  )}
                  {authNotice && (
                    <div className="p-3 rounded-xl bg-[#879783]/15 border border-[#879783]/40 text-xs text-[#343139] dark:text-[#F8F3EF]">
                      {authNotice}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={emailBusy}
                      onClick={handleCheckVerified}
                      className="flex-1 min-h-[46px] px-5 rounded-xl bg-[#633B52] text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>{lang === 'ar' ? 'تم التفعيل، متابعة' : 'I Verified, Continue'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={resendVerificationEmail}
                      className="min-h-[46px] px-4 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-semibold"
                    >
                      {lang === 'ar' ? 'إعادة إرسال الرابط' : 'Resend Link'}
                    </button>
                    <button
                      type="button"
                      onClick={signOut}
                      className="min-h-[46px] px-4 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-medium"
                    >
                      {t.auth.signOut}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleOnboarding} className="space-y-5">
                  <div className="space-y-2">
                    <h1 className="text-2xl font-bold">{t.auth.consentTitle}</h1>
                    <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
                      {t.auth.consentBody}
                    </p>
                    <button
                      type="button"
                      onClick={() => setPrivacyOpen(true)}
                      className="text-xs font-semibold text-[#633B52] dark:text-[#EAD8DC] underline underline-offset-4"
                    >
                      {lang === 'ar' ? 'الاطلاع على سياسة الخصوصية الكاملة' : 'Read Full Privacy Policy'}
                    </button>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium" htmlFor="displayNameInput">
                      {t.auth.displayNameLabel}
                    </label>
                    <input
                      id="displayNameInput"
                      type="text"
                      required
                      maxLength={80}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={lang === 'ar' ? 'مثلاً: سارة أو أم ليلى' : 'e.g. Sarah'}
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm focus:outline-none focus:ring-2 focus:ring-[#633B52]"
                    />
                  </div>

                  <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      className="mt-1 w-4 h-4 accent-[#633B52]"
                      required
                    />
                    <span className="text-xs leading-relaxed text-[#343139] dark:text-[#F8F3EF]">
                      {t.auth.consentCheck}
                    </span>
                  </label>

                  <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={aiConsentChecked}
                      onChange={(e) => setAiConsentChecked(e.target.checked)}
                      className="mt-1 w-4 h-4 accent-[#633B52]"
                    />
                    <span className="text-xs leading-relaxed text-[#6E6670] dark:text-[#C8BAC4]">
                      <strong className="text-[#343139] dark:text-[#F8F3EF] inline-flex items-center gap-1 me-1">
                        <Sparkles className="w-3.5 h-3.5 text-[#C9826B]" />
                        {lang === 'ar' ? '(اختياري)' : '(Optional)'}
                      </strong>
                      {lang === 'ar'
                        ? 'أوافق على تفعيل المساعد العملي بالذكاء الاصطناعي وفرز الأفكار (يعالج فقط ما أكتبه عند الطلب، ويمكن إيقافه لاحقاً من حسابي).'
                        : 'Enable optional Smart Companion & AI Brain-Dump triage (processes only text I explicitly submit; reversible anytime in Account).'}
                    </span>
                  </label>

                  {onboardError && (
                    <div
                      role="alert"
                      className="p-3 rounded-xl bg-[#B91C1C]/10 border border-[#B91C1C]/30 text-xs text-[#B91C1C] leading-relaxed"
                    >
                      {onboardError}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      disabled={!consentChecked || submitting}
                      className="flex-1 min-h-[48px] px-6 py-3 rounded-xl bg-[#633B52] hover:bg-[#533044] disabled:opacity-50 text-[#F8F3EF] font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{submitting ? t.common.loading : t.auth.saveAndEnter}</span>
                    </button>
                    <button
                      type="button"
                      onClick={signOut}
                      className="min-h-[48px] px-4 py-3 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] text-sm font-medium hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      {t.auth.signOut}
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="lg:col-span-6 rounded-3xl overflow-hidden border border-[#EAD8DC] dark:border-[#3A323B] bg-[#EAD8DC]/40 dark:bg-[#231E24] relative min-h-[320px]">
              {!imgFailed ? (
                <img
                  src={brandStationeryImg}
                  alt={lang === 'ar' ? 'هوية SINGLE MOTHER الدافئة الهادئة' : 'SINGLE MOTHER warm editorial atmosphere'}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover lg:h-full"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-8 text-center text-sm text-[#6E6670]">
                  {t.tagline}
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-[#343139]/85 via-[#343139]/45 to-transparent text-[#F8F3EF]">
                <p className="text-sm font-medium leading-relaxed">{t.tagline}</p>
              </div>
            </div>
          </div>
        </main>
      )}

      <PrivacyPolicyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} lang={lang} />
    </div>
  );
};
