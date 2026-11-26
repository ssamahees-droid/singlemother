import React, { useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Compass,
  Globe,
  HeartHandshake,
  HeartPulse,
  Home,
  LayoutGrid,
  Menu,
  Palette,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AppProvider, useApp } from './contexts/AppContext';
import { getT } from './i18n/translations';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { HomeDashboard } from './components/HomeDashboard';
import { InnerSpaceModule } from './components/InnerSpaceModule';
import { LifeOrganizerModule } from './components/LifeOrganizerModule';
import { CommunityModule } from './components/CommunityModule';
import { OpportunitiesModule } from './components/OpportunitiesModule';
import { FinanceModule } from './components/FinanceModule';
import { BeyondMotherhoodModule } from './components/BeyondMotherhoodModule';
import { SmartCompanionModule } from './components/SmartCompanionModule';
import { SafetyCenterModule } from './components/SafetyCenterModule';
import { AccountModule } from './components/AccountModule';
import { BrandIdentityModule } from './components/BrandIdentityModule';
import { UIPrototypeModule } from './components/UIPrototypeModule';
import { AdminDashboardModule } from './components/AdminDashboardModule';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { BrandLogoLockup } from './components/BrandMark';
import type { AppView } from './types';

function AppShell() {
  const {
    user,
    authReady,
    profile,
    profileLoaded,
    isStaff,
    lang,
    setLang,
    activeView,
    setActiveView,
    appNotice,
    clearAppNotice,
  } = useApp();
  const t = getT(lang);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!authReady || (user && !profileLoaded)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F3EF] dark:bg-[#19161A] text-sm text-[#6E6670] dark:text-[#C8BAC4]">
        {t.common.loading}
      </div>
    );
  }

  if (!user) {
    return <AuthGate mode="signin" />;
  }

  if (!user.emailVerified) {
    return <AuthGate mode="verify_email" />;
  }

  if (!profile || !profile.consentAccepted) {
    return <AuthGate mode="onboarding" />;
  }

  const navItems: { id: AppView; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: t.nav.home, icon: <Home className="w-4 h-4" /> },
    { id: 'inner_space', label: t.nav.inner_space, icon: <HeartPulse className="w-4 h-4" /> },
    { id: 'life_organizer', label: t.nav.life_organizer, icon: <CalendarDays className="w-4 h-4" /> },
    { id: 'community', label: t.nav.community, icon: <Users className="w-4 h-4" /> },
    { id: 'opportunities', label: t.nav.opportunities, icon: <Briefcase className="w-4 h-4" /> },
    { id: 'finance', label: t.nav.finance, icon: <Wallet className="w-4 h-4" /> },
    { id: 'beyond', label: t.nav.beyond, icon: <Compass className="w-4 h-4" /> },
    { id: 'companion', label: t.nav.companion, icon: <Sparkles className="w-4 h-4" /> },
    { id: 'safety', label: t.nav.safety, icon: <HeartHandshake className="w-4 h-4" /> },
    { id: 'account', label: t.nav.account, icon: <User className="w-4 h-4" /> },
    { id: 'ui_showcase', label: t.nav.ui_showcase, icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'brand', label: t.nav.brand, icon: <Palette className="w-4 h-4" /> },
    ...(isStaff
      ? [{ id: 'admin' as AppView, label: t.nav.admin, icon: <ShieldCheck className="w-4 h-4" /> }]
      : []),
  ];

  const mobileBottomTabs: { id: AppView; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: t.nav.home, icon: <Home className="w-5 h-5" /> },
    { id: 'inner_space', label: t.nav.inner_space, icon: <HeartPulse className="w-5 h-5" /> },
    { id: 'life_organizer', label: t.nav.life_organizer, icon: <CalendarDays className="w-5 h-5" /> },
    { id: 'community', label: t.nav.community, icon: <Users className="w-5 h-5" /> },
  ];

  const handleNavClick = (id: AppView) => {
    setActiveView(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F8F3EF] dark:bg-[#19161A] text-[#343139] dark:text-[#F8F3EF] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-e border-[#EAD8DC] dark:border-[#3A323B] bg-white dark:bg-[#231E24] p-5 justify-between sticky top-0 h-screen">
        <div className="space-y-6">
          <button
            onClick={() => handleNavClick('home')}
            className="px-1.5 py-1 text-start shrink-0 focus:outline-none"
          >
            <BrandLogoLockup variant="secondary" surface="ivory" adaptiveDark compact />
          </button>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-3 transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#633B52] text-[#F8F3EF]'
                      : 'text-[#6E6670] dark:text-[#C8BAC4] hover:bg-[#F8F3EF] dark:hover:bg-[#19161A] hover:text-[#343139] dark:hover:text-[#F8F3EF]'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-[#EAD8DC] dark:border-[#3A323B]">
          <PWAInstallButton />
          <button
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            className="w-full min-h-[44px] px-3 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-black/5 dark:hover:bg-white/5"
          >
            <Globe className="w-4 h-4" />
            <span>{t.common.switchLang}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Mobile Sticky Header (52px) & Desktop 3-Zone Top Bar */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 px-4 lg:px-8 border-b border-[#EAD8DC] dark:border-[#3A323B] bg-white/90 dark:bg-[#231E24]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 lg:hidden">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/5"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => handleNavClick('home')}
              className="shrink-0 focus:outline-none"
            >
              <BrandLogoLockup variant="secondary" surface="ivory" adaptiveDark compact />
            </button>
          </div>

          <div className="hidden lg:block text-sm font-semibold text-[#6E6670] dark:text-[#C8BAC4] whitespace-nowrap truncate">
            {navItems.find((n) => n.id === activeView)?.label}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => handleNavClick('ui_showcase')}
              className={`hidden md:inline-flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeView === 'ui_showcase'
                  ? 'border-[#633B52] bg-[#633B52] text-[#F8F3EF]'
                  : 'border-[#EAD8DC] dark:border-[#3A323B] text-[#633B52] dark:text-[#EAD8DC] hover:bg-[#EAD8DC]/40 dark:hover:bg-white/5'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>{t.nav.ui_showcase}</span>
            </button>
            <button
              onClick={() => handleNavClick('brand')}
              className={`hidden sm:inline-flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeView === 'brand'
                  ? 'border-[#633B52] bg-[#633B52] text-[#F8F3EF]'
                  : 'border-[#EAD8DC] dark:border-[#3A323B] text-[#633B52] dark:text-[#EAD8DC] hover:bg-[#EAD8DC]/40 dark:hover:bg-white/5'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>{t.nav.brand}</span>
            </button>
            <button
              onClick={() => handleNavClick('safety')}
              className="min-h-[44px] px-3.5 py-1.5 rounded-xl border border-[#C9826B]/50 text-[#C9826B] text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-[#C9826B]/10"
            >
              {t.nav.safety}
            </button>
          </div>
        </header>

        {/* Active Module Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {appNotice && (
            <div
              role={appNotice.type === 'error' ? 'alert' : 'status'}
              className={`mb-5 px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-xs leading-relaxed ${
                appNotice.type === 'error'
                  ? 'bg-[#B91C1C]/10 border-[#B91C1C]/30 text-[#B91C1C] dark:text-[#FCA5A5]'
                  : 'bg-[#879783]/15 border-[#879783]/40 text-[#343139] dark:text-[#F8F3EF]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {appNotice.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#879783]" />
                )}
                <span>{appNotice.message}</span>
              </div>
              <button
                type="button"
                onClick={clearAppNotice}
                aria-label={lang === 'ar' ? 'إغلاق التنبيه' : 'Dismiss notification'}
                className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          {activeView === 'home' && <HomeDashboard />}
          {activeView === 'inner_space' && <InnerSpaceModule />}
          {activeView === 'life_organizer' && <LifeOrganizerModule />}
          {activeView === 'community' && <CommunityModule />}
          {activeView === 'opportunities' && <OpportunitiesModule />}
          {activeView === 'finance' && <FinanceModule />}
          {activeView === 'beyond' && <BeyondMotherhoodModule />}
          {activeView === 'companion' && <SmartCompanionModule />}
          {activeView === 'safety' && <SafetyCenterModule />}
          {activeView === 'account' && <AccountModule />}
          {activeView === 'ui_showcase' && <UIPrototypeModule />}
          {activeView === 'brand' && <BrandIdentityModule />}
          {activeView === 'admin' && <AdminDashboardModule />}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (56px, thumb-zone ergonomic) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-white/95 dark:bg-[#231E24]/95 backdrop-blur-md border-t border-[#EAD8DC] dark:border-[#3A323B] grid grid-cols-4 items-center">
        {mobileBottomTabs.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 ${
                active ? 'text-[#633B52] dark:text-[#C9826B]' : 'text-[#6E6670] dark:text-[#C8BAC4]'
              }`}
            >
              {item.icon}
              <span className="text-[10px] font-semibold truncate max-w-[78px]">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Full Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#231E24] h-full p-5 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <BrandLogoLockup variant="secondary" surface="ivory" adaptiveDark compact />
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-1">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-3 ${
                      activeView === item.id
                        ? 'bg-[#633B52] text-[#F8F3EF]'
                        : 'text-[#343139] dark:text-[#F8F3EF]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2 pt-4 border-t border-[#EAD8DC] dark:border-[#3A323B]">
              <PWAInstallButton />
              <button
                onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-semibold inline-flex items-center justify-center gap-2"
              >
                <Globe className="w-4 h-4" />
                <span>{t.common.switchLang}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
