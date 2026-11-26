import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useApp } from '../contexts/AppContext';
import { getT } from '../i18n/translations';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { lang } = useApp();
  const t = getT(lang);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-[#633B52]/30 bg-[#633B52]/10 text-[#633B52] dark:text-[#EAD8DC] dark:border-[#EAD8DC]/30 text-xs font-semibold hover:bg-[#633B52]/15 transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4" />
        {!compact && <span>{t.common.installApp}</span>}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-semibold text-[#343139] dark:text-[#F8F3EF] hover:bg-black/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          {!compact && <span>{t.common.installIOS}</span>}
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">
                  {lang === 'ar' ? 'تثبيت التطبيق على iPhone / iPad' : 'Install on iPhone / iPad'}
                </h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
                {lang === 'ar'
                  ? '1. اضغطي على زر المشاركة (Share) في شريط Safari.\n2. مرري للأسفل واختاري "إضافة إلى الشاشة الرئيسية" (Add to Home Screen).'
                  : '1. Tap the Share button in the Safari toolbar.\n2. Scroll down and tap Add to Home Screen.'}
              </p>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#633B52] text-[#F8F3EF] text-sm font-medium"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { lang } = useApp();
  const t = getT(lang);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-4 inset-x-4 lg:inset-x-auto lg:start-6 z-50 inline-flex items-center gap-2 rounded-xl bg-[#C9826B] px-3.5 py-2 text-xs font-medium text-[#F8F3EF] shadow-sm"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>{t.common.offlineNotice}</span>
    </div>
  );
};
