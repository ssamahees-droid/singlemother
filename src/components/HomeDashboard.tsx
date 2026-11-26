import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CalendarDays,
  Compass,
  HeartHandshake,
  HeartPulse,
  Settings2,
  Sparkles,
  Users,
  Wallet,
  Check,
  Megaphone,
} from 'lucide-react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { useApp } from '../contexts/AppContext';
import { getT } from '../i18n/translations';
import { OperationType, db, reportFirestoreError } from '../lib/firebase';
import type { Announcement, AppView, DailyEnergy, FinanceEntry, ShortcutId } from '../types';
import communityCircleImg from '../assets/images/community_circle_1795692009694.jpg';
import opportunityStudioImg from '../assets/images/opportunity_studio_1795692009783.jpg';
import beyondMotherhoodImg from '../assets/images/beyond_motherhood_art_1795692009705.jpg';
import heroSanctuaryImg from '../assets/images/hero_sanctuary_1795692008857.jpg';

const ALL_SHORTCUTS: ShortcutId[] = [
  'mood',
  'brain_dump',
  'hard_day',
  'busy_day',
  'journal',
  'finance_add',
  'community_vent',
  'companion',
];

export const HomeDashboard: React.FC = () => {
  const {
    user,
    profile,
    lang,
    updateEnergy,
    updateShortcuts,
    openShortcut,
    setActiveView,
    notifyError,
    notifySuccess,
  } = useApp();
  const t = getT(lang);
  const DirArrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  const [editingShortcuts, setEditingShortcuts] = useState(false);
  const [selectedShortcuts, setSelectedShortcuts] = useState<ShortcutId[]>(
    profile?.shortcutModules || ['mood', 'brain_dump', 'busy_day', 'finance_add']
  );
  const [savingShortcuts, setSavingShortcuts] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [monthBalance, setMonthBalance] = useState<{ income: number; expense: number } | null>(null);
  const [openTasksCount, setOpenTasksCount] = useState<number | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (profile?.shortcutModules) {
      setSelectedShortcuts(profile.shortcutModules);
    }
  }, [profile?.shortcutModules]);

  useEffect(() => {
    if (!user) return;
    const unsubAnn = onSnapshot(
      query(collection(db, 'announcements'), where('isActive', '==', true)),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as Announcement))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setAnnouncements(items);
      },
      () => {
        setAnnouncements([]);
      }
    );

    const unsubTasks = onSnapshot(
      collection(db, 'users', user.uid, 'tasks'),
      (snap) => {
        const incomplete = snap.docs.filter((d) => !(d.data() as { completed?: boolean }).completed);
        setOpenTasksCount(incomplete.length);
      },
      (err) => {
        reportFirestoreError(err, OperationType.LIST, `users/${user.uid}/tasks`);
        notifyError(err, 'تعذر تحميل ملخص المهام.', 'Could not load tasks summary.');
      }
    );

    const unsubFinance = onSnapshot(
      collection(db, 'users', user.uid, 'finance_entries'),
      (snap) => {
        const entries = snap.docs.map((d) => d.data() as FinanceEntry);
        if (entries.length === 0) {
          setMonthBalance(null);
          return;
        }
        const income = entries.filter((e) => e.type === 'income').reduce((a, b) => a + b.amount, 0);
        const expense = entries
          .filter((e) => e.type === 'expense' || e.type === 'commitment')
          .reduce((a, b) => a + b.amount, 0);
        setMonthBalance({ income, expense });
      },
      (err) => {
        reportFirestoreError(err, OperationType.LIST, `users/${user.uid}/finance_entries`);
        notifyError(err, 'تعذر تحميل ملخص الميزانية.', 'Could not load finance summary.');
      }
    );

    return () => {
      unsubAnn();
      unsubTasks();
      unsubFinance();
    };
  }, [user, notifyError]);

  const currentEnergy: DailyEnergy = profile?.dailyEnergy || 'medium';

  const energyHint =
    currentEnergy === 'low'
      ? t.home.energyHintLow
      : currentEnergy === 'steady'
      ? t.home.energyHintSteady
      : t.home.energyHintMedium;

  const toggleShortcutChoice = (id: ShortcutId) => {
    setSelectedShortcuts((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const saveShortcuts = async () => {
    if (savingShortcuts) return;
    setSavingShortcuts(true);
    try {
      await updateShortcuts(selectedShortcuts);
      setEditingShortcuts(false);
      notifySuccess('تم حفظ اختصاراتكِ بنجاح.', 'Shortcuts updated.');
    } catch {
      // handled via notifyError in context
    } finally {
      setSavingShortcuts(false);
    }
  };

  const portals: {
    id: AppView;
    title: string;
    desc: string;
    image?: string;
    icon: React.ReactNode;
    meta?: string;
  }[] = [
    {
      id: 'inner_space',
      title: t.nav.inner_space,
      desc:
        lang === 'ar'
          ? 'تتبع المشاعر، تفريغ الأفكار، يوم صعب، محكمة الأفكار CBT، وضع الحدود، دفتركِ ومكتبة النفس.'
          : 'Mood check-ins, brain dump triage, hard day mode, CBT thought court, boundaries, private journal & library.',
      icon: <HeartPulse className="w-5 h-5" />,
    },
    {
      id: 'life_organizer',
      title: t.nav.life_organizer,
      desc:
        lang === 'ar'
          ? 'مخطط يومي وأسبوعي، وضع اليوم المزدحم، احتياجات الأبناء، وتخطيط وجبات يناسب وقتكِ وميزانيتكِ.'
          : 'Daily & weekly planner, busy day mode, children organizer, and budget/energy-aware meal planning.',
      icon: <CalendarDays className="w-5 h-5" />,
      meta:
        openTasksCount !== null
          ? lang === 'ar'
            ? `${openTasksCount} مهام مفتوحة`
            : `${openTasksCount} open tasks`
          : undefined,
    },
    {
      id: 'community',
      title: t.nav.community,
      desc:
        lang === 'ar'
          ? 'مجتمع آمن خاضع للإشراف، مساحات فضفضة وخبرات، إمكانية النشر المجهول، لقاءات ومجموعات موضوعية.'
          : 'Moderated supportive community, anonymous posting option, thematic circles, and online meetups.',
      image: communityCircleImg,
      icon: <Users className="w-5 h-5" />,
    },
    {
      id: 'opportunities',
      title: t.nav.opportunities,
      desc:
        lang === 'ar'
          ? 'تعلم مجاني، فرص عمل موثّقة، بناء السيرة الذاتية والمقابلات، وتخطيط مشروعكِ الصغير.'
          : 'Free learning tracks, verified job opportunities, CV & interview prep, and micro-business planning.',
      image: opportunityStudioImg,
      icon: <Briefcase className="w-5 h-5" />,
    },
    {
      id: 'finance',
      title: t.nav.finance,
      desc:
        lang === 'ar'
          ? 'سجل دخل ومصروفات مبني على أرقامكِ أنتِ فقط، متابعة التزامات البيت والأبناء وأهداف الادخار.'
          : 'Your own income, household & kids expense tracking, commitments, and realistic savings goals.',
      icon: <Wallet className="w-5 h-5" />,
      meta:
        monthBalance !== null
          ? lang === 'ar'
            ? `الصافي المسجل: ${(monthBalance.income - monthBalance.expense).toLocaleString()}`
            : `Recorded net: ${(monthBalance.income - monthBalance.expense).toLocaleString()}`
          : undefined,
    },
    {
      id: 'beyond',
      title: t.nav.beyond,
      desc:
        lang === 'ar'
          ? 'مستكشف الاهتمامات التفاعلي، قائمة أحلامكِ، هواياتكِ، تحديات صغيرة، وإنجازاتكِ الخاصة بكِ.'
          : 'Interactive curiosity explorer, personal dreams, hobbies, micro-challenges, and your own milestones.',
      image: beyondMotherhoodImg,
      icon: <Compass className="w-5 h-5" />,
    },
  ];

  const todayFormatted = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  return (
    <div className="space-y-8">
      {/* Top Sanctuary Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 lg:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6670] dark:text-[#C8BAC4]">
              <span>{todayFormatted}</span>
              <span aria-hidden="true">·</span>
              <span>{profile?.displayName}</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold leading-snug" style={{ textWrap: 'balance' }}>
              {lang === 'ar'
                ? `أهلاً ${profile?.displayName || ''} — خطوة هادئة تناسب يومكِ`
                : `Welcome back, ${profile?.displayName || ''} — pace today on your terms`}
            </h1>
            <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
              {energyHint}
            </p>
          </div>

          {/* Energy Check Selector */}
          <div className="space-y-2.5 pt-4 border-t border-[#EAD8DC] dark:border-[#3A323B]">
            <p className="text-xs font-semibold text-[#6E6670] dark:text-[#C8BAC4]">
              {t.home.energyQuestion}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'steady'] as DailyEnergy[]).map((level) => {
                const label =
                  level === 'low'
                    ? t.home.energyLow
                    : level === 'steady'
                    ? t.home.energySteady
                    : t.home.energyMedium;
                const active = currentEnergy === level;
                return (
                  <button
                    key={level}
                    onClick={() => updateEnergy(level)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#633B52] text-white'
                        : 'bg-[#F8F3EF] dark:bg-[#19161A] text-[#343139] dark:text-[#F8F3EF] hover:bg-black/5 dark:hover:bg-white/5 border border-[#EAD8DC] dark:border-[#3A323B]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl overflow-hidden border border-[#EAD8DC] dark:border-[#3A323B] bg-[#EAD8DC]/40 dark:bg-[#231E24] relative min-h-[220px]">
          {!imgErrors.hero ? (
            <img
              src={heroSanctuaryImg}
              alt={lang === 'ar' ? 'مساحة هادئة' : 'Calm sanctuary'}
              referrerPolicy="no-referrer"
              onError={() => setImgErrors((p) => ({ ...p, hero: true }))}
              className="w-full h-full object-cover lg:h-full"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-6 text-sm text-[#6E6670]">
              {t.tagline}
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/75 via-black/35 to-transparent flex items-end justify-between gap-4">
            <div className="text-white space-y-1">
              <p className="text-xs opacity-90">
                {lang === 'ar' ? 'المساعدة العملية' : 'Practical Support'}
              </p>
              <p className="text-sm font-semibold">
                {lang === 'ar' ? 'تفكيك المهام، كتابة الرسائل، والحدود' : 'Task breakdown, messages & boundaries'}
              </p>
            </div>
            <button
              onClick={() => setActiveView('companion')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-white text-[#343139] text-xs font-semibold hover:bg-[#F8F3EF] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#633B52]" />
              <span>{t.home.companionAction}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Active Announcements (if any exist in Firestore) */}
      {announcements.length > 0 && (
        <section className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-4 space-y-2">
          {announcements.slice(0, 2).map((ann) => (
            <div key={ann.id} className="flex items-start gap-3">
              <Megaphone className="w-4 h-4 text-[#633B52] dark:text-[#EAD8DC] mt-0.5 shrink-0" />
              <div className="space-y-0.5 text-sm">
                <p className="font-semibold">{lang === 'ar' ? ann.titleAr : ann.titleEn}</p>
                <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
                  {lang === 'ar' ? ann.bodyAr : ann.bodyEn}
                </p>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* User-Chosen Daily Shortcuts */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-bold">{t.home.shortcutsTitle}</h2>
          <button
            onClick={() => setEditingShortcuts(!editingShortcuts)}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-medium text-[#6E6670] dark:text-[#C8BAC4] hover:text-[#343139] dark:hover:text-white transition-colors"
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span>{t.home.customizeShortcuts}</span>
          </button>
        </div>

        {editingShortcuts ? (
          <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-5 space-y-4">
            <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">{t.home.shortcutsMaxHint}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {ALL_SHORTCUTS.map((id) => {
                const active = selectedShortcuts.includes(id);
                return (
                  <button
                    key={id}
                    onClick={() => toggleShortcutChoice(id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium border flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-[#633B52]/10 border-[#633B52] text-[#633B52] dark:text-[#EAD8DC]'
                        : 'bg-[#F8F3EF] dark:bg-[#19161A] border-[#EAD8DC] dark:border-[#3A323B]'
                    }`}
                  >
                    <span className="truncate">{t.shortcuts[id]}</span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setEditingShortcuts(false)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-medium"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={savingShortcuts}
                onClick={saveShortcuts}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-xs font-semibold"
              >
                {t.common.save}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {(profile?.shortcutModules || ['mood', 'brain_dump', 'busy_day', 'finance_add']).map((id) => (
              <button
                key={id}
                onClick={() => openShortcut(id)}
                className="min-h-[52px] px-4 py-3 rounded-2xl bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] hover:border-[#633B52] transition-colors flex items-center justify-between gap-2 text-start"
              >
                <span className="text-sm font-semibold truncate">{t.shortcuts[id]}</span>
                <DirArrow className="w-4 h-4 text-[#6E6670] shrink-0" />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 6 Visual Domain Portals */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold">{t.home.portalsTitle}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {portals.map((portal) => (
            <button
              key={portal.id}
              onClick={() => setActiveView(portal.id)}
              className="group text-start bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] hover:border-[#633B52] rounded-3xl overflow-hidden flex flex-col justify-between transition-colors"
            >
              {portal.image && !imgErrors[portal.id] && (
                <div className="w-full h-40 overflow-hidden bg-[#EAD8DC]/30">
                  <img
                    src={portal.image}
                    alt={portal.title}
                    referrerPolicy="no-referrer"
                    onError={() => setImgErrors((p) => ({ ...p, [portal.id]: true }))}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                </div>
              )}
              <div className="p-6 flex-1 flex flex-col justify-between gap-4 w-full">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-9 h-9 rounded-xl bg-[#633B52]/10 text-[#633B52] dark:text-[#EAD8DC] flex items-center justify-center shrink-0">
                      {portal.icon}
                    </span>
                    {portal.meta && (
                      <span className="text-xs font-mono-nums text-[#6E6670] dark:text-[#C8BAC4]">
                        {portal.meta}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold pt-1">{portal.title}</h3>
                  <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
                    {portal.desc}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#633B52] dark:text-[#EAD8DC]">
                  <span>{lang === 'ar' ? 'فتح المساحة' : 'Open Space'}</span>
                  <DirArrow className="w-3.5 h-3.5" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Urgent Safety Support Strip */}
      <section className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <HeartHandshake className="w-5 h-5 text-[#C9826B] mt-0.5 shrink-0" />
          <div className="space-y-0.5">
            <p className="text-sm font-semibold">{t.home.urgentStripTitle}</p>
            <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
              {lang === 'ar'
                ? 'أرقام الطوارئ المحلية وخطوات التهدئة الفورية والموارد الموثقة.'
                : 'Local emergency guidance, immediate grounding steps, and verified support lines.'}
            </p>
          </div>
        </div>
        <button
          onClick={() => setActiveView('safety')}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#C9826B]/40 text-[#C9826B] hover:bg-[#C9826B]/10 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          {t.home.urgentStripAction}
        </button>
      </section>
    </div>
  );
};
