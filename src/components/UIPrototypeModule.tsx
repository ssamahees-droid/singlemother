import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  CalendarDays,
  Check,
  CheckCircle2,
  Compass,
  EyeOff,
  FileText,
  Globe,
  Heart,
  HeartPulse,
  Home,
  MessageCircle,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { BrandEmblem, BrandLogoLockup } from './BrandMark';
import communityCircleImg from '../assets/images/community_circle_1795692009694.jpg';
import opportunityStudioImg from '../assets/images/opportunity_studio_1795692009783.jpg';
import beyondMotherhoodImg from '../assets/images/beyond_motherhood_art_1795692009705.jpg';
import brandPortraitImg from '../assets/images/brand_editorial_portrait_1795693229359.jpg';

type ScreenId =
  | 'home'
  | 'inner_space'
  | 'life_organizer'
  | 'community'
  | 'opportunities'
  | 'finance'
  | 'beyond';

type MoodLevel = 'calm' | 'hopeful' | 'tired' | 'heavy' | 'steady';

export const UIPrototypeModule: React.FC = () => {
  const { lang, setLang } = useApp();
  const isAr = lang === 'ar';
  const DirArrow = isAr ? ArrowLeft : ArrowRight;

  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [energy, setEnergy] = useState<'low' | 'medium' | 'steady'>('medium');

  // 1. Inner Space interactive preview state
  const [selectedMood, setSelectedMood] = useState<MoodLevel>('calm');
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [journalDraft, setJournalDraft] = useState('');
  const [openCopingId, setOpenCopingId] = useState<string>('grounding');

  // 2. Life Organizer interactive preview state
  const [selectedDayIdx, setSelectedDayIdx] = useState(1);
  const [busyMode, setBusyMode] = useState(false);
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>(['t2']);

  // 3. Community interactive preview state
  const [commFilter, setCommFilter] = useState<'all' | 'vent' | 'experience' | 'wins'>('all');
  const [postAnonymous, setPostAnonymous] = useState(true);
  const [draftPost, setDraftPost] = useState('');
  const [supportedIds, setSupportedIds] = useState<string[]>(['p1']);

  // 4. Opportunities interactive preview state
  const [oppSubTab, setOppSubTab] = useState<'learn' | 'jobs' | 'cv'>('learn');
  const [cvName, setCvName] = useState(isAr ? 'سارة محمود' : 'Sarah Mahmoud');
  const [cvRole, setCvRole] = useState(
    isAr ? 'منسقة محتوى وخدمة عملاء عن بُعد' : 'Remote Content & Client Coordinator'
  );
  const [cvSkills, setCvSkills] = useState(
    isAr ? 'إدارة المهام، كتابة المحتوى، جداول البيانات، التواصل الهادئ' : 'Task Systems, Copywriting, Spreadsheets, Client Care'
  );

  // 5. Finance interactive preview state
  const [allocations, setAllocations] = useState({
    bills: 4200,
    kids: 2400,
    home: 1900,
    saving: 900,
  });
  const monthlyIncome = 10000;

  // 6. Beyond Motherhood interactive preview state
  const [activeSpark, setActiveSpark] = useState<'craft' | 'reading' | 'movement' | 'skill'>('craft');
  const [dreamChecks, setDreamChecks] = useState<string[]>(['d2']);

  useEffect(() => {
    if (!breathingActive) return;
    const phases: ('inhale' | 'hold' | 'exhale')[] = ['inhale', 'hold', 'exhale'];
    let idx = 0;
    const id = window.setInterval(() => {
      idx = (idx + 1) % phases.length;
      setBreathPhase(phases[idx]);
    }, 3500);
    return () => window.clearInterval(id);
  }, [breathingActive]);

  const screens: { id: ScreenId; labelAr: string; labelEn: string; icon: React.ReactNode }[] = [
    { id: 'home', labelAr: 'الرئيسية', labelEn: 'Home', icon: <Home className="w-4 h-4" /> },
    { id: 'inner_space', labelAr: 'مساحة لنفسي', labelEn: 'Inner Space', icon: <HeartPulse className="w-4 h-4" /> },
    { id: 'life_organizer', labelAr: 'يومي وحياتي', labelEn: 'Life Organizer', icon: <CalendarDays className="w-4 h-4" /> },
    { id: 'community', labelAr: 'مجتمعنا', labelEn: 'Community', icon: <Users className="w-4 h-4" /> },
    { id: 'opportunities', labelAr: 'فرصتي', labelEn: 'Opportunities', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'finance', labelAr: 'بيتي وفلوسي', labelEn: 'Home & Finance', icon: <Wallet className="w-4 h-4" /> },
    { id: 'beyond', labelAr: 'أنا مش بس أم', labelEn: 'Beyond Motherhood', icon: <Compass className="w-4 h-4" /> },
  ];

  const bottomTabs: { id: ScreenId; labelAr: string; labelEn: string; icon: React.ReactNode }[] = [
    { id: 'home', labelAr: 'الرئيسية', labelEn: 'Home', icon: <Home className="w-5 h-5" /> },
    { id: 'inner_space', labelAr: 'لنفسي', labelEn: 'Inner', icon: <HeartPulse className="w-5 h-5" /> },
    { id: 'life_organizer', labelAr: 'حياتي', labelEn: 'Life', icon: <CalendarDays className="w-5 h-5" /> },
    { id: 'community', labelAr: 'مجتمعنا', labelEn: 'Community', icon: <Users className="w-5 h-5" /> },
    { id: 'finance', labelAr: 'فلوسي', labelEn: 'Finance', icon: <Wallet className="w-5 h-5" /> },
  ];

  // SVG Donut math for Finance screen
  const financeDonut = useMemo(() => {
    const totalSpent = allocations.bills + allocations.kids + allocations.home + allocations.saving;
    const remaining = monthlyIncome - totalSpent;
    const items = [
      { key: 'bills', labelAr: 'السكن والفواتير', labelEn: 'Housing & Bills', val: allocations.bills, color: '#633B52' },
      { key: 'kids', labelAr: 'احتياجات الأبناء', labelEn: 'Children Needs', val: allocations.kids, color: '#C9826B' },
      { key: 'home', labelAr: 'المنزل والغذاء', labelEn: 'Home & Food', val: allocations.home, color: '#879783' },
      { key: 'saving', labelAr: 'صندوق الطوارئ', labelEn: 'Emergency Buffer', val: allocations.saving, color: '#EAD8DC' },
    ];
    const r = 56;
    const c = 2 * Math.PI * r;
    let offset = 0;
    const segments = items.map((item) => {
      const ratio = totalSpent > 0 ? item.val / totalSpent : 0.25;
      const dash = ratio * c;
      const seg = { ...item, dash, offset: -offset };
      offset += dash;
      return seg;
    });
    return { totalSpent, remaining, segments, circumference: c };
  }, [allocations]);

  const sampleTasks = [
    {
      id: 't1',
      titleAr: 'تحضير حقيبة المدرسة وملابس الصباح قبل النوم',
      titleEn: 'Pack school bag and morning clothes before sleep',
      tagAr: 'أساسي · 10 دقائق',
      tagEn: 'Essential · 10 min',
      essential: true,
    },
    {
      id: 't2',
      titleAr: 'متابعة موعد طبيب الأسنان وتأكيد الحجز',
      titleEn: 'Confirm pediatric dental appointment',
      tagAr: 'مواعيد · صباحاً',
      tagEn: 'Appointments · Morning',
      essential: true,
    },
    {
      id: 't3',
      titleAr: 'فرز أوراق المدرسة وتجديد الاشتراك',
      titleEn: 'Sort school notices and renew activity pass',
      tagAr: 'مرن · عند التفرغ',
      tagEn: 'Flexible · When available',
      essential: false,
    },
    {
      id: 't4',
      titleAr: '15 دقيقة قراءة هادئة بدون مقاطعة',
      titleEn: '15 minutes of uninterrupted quiet reading',
      tagAr: 'مساحتي الخاصة · مساءً',
      tagEn: 'Personal space · Evening',
      essential: false,
    },
  ];

  const visibleTasks = busyMode ? sampleTasks.filter((t) => t.essential) : sampleTasks;

  const samplePosts = [
    {
      id: 'p1',
      section: 'vent' as const,
      authorAr: 'عضوة مجهولة',
      authorEn: 'Anonymous Member',
      metaAr: 'فضفضة بدون أحكام · قبل 20 دقيقة',
      metaEn: 'Judgment-free vent · 20m ago',
      titleAr: 'أول أسبوع أرتب فيه يومي بدون إحساس بالذنب لو الأكل كان بسيطاً',
      titleEn: 'First week organizing my days without guilt over keeping dinner simple',
      bodyAr:
        'اكتشفت أن العشاء البسيط السريع يمنحني ساعة هدوء مع أطفالي بدلاً من الوقوف ساعة ونصف في المطبخ وأنا منهكة.',
      bodyEn:
        'Keeping dinner simple gave me an actual calm hour with my kids instead of spending 90 exhausted minutes in the kitchen.',
      replies: 6,
      supports: 14,
    },
    {
      id: 'p2',
      section: 'experience' as const,
      authorAr: 'نورا · أم لطفلين',
      authorEn: 'Noura · Mom of two',
      metaAr: 'مريت بنفس التجربة · قبل ساعتين',
      metaEn: 'Been there · 2h ago',
      titleAr: 'كيف قسمت مصروف البيت الشهري بأربعة أظرف واضحة؟',
      titleEn: 'How I split monthly household expenses into 4 clear envelopes',
      bodyAr:
        'فصلت المصروفات الثابتة عن اليومية من أول يوم في الشهر، ومع أن الميزانية محدودة، القلق قلّ للنصف.',
      bodyEn:
        'Separating fixed bills from daily groceries on day one cut my financial anxiety in half, even on a tight budget.',
      replies: 9,
      supports: 21,
    },
    {
      id: 'p3',
      section: 'wins' as const,
      authorAr: 'عضوة مجهولة',
      authorEn: 'Anonymous Member',
      metaAr: 'انتصارات صغيرة · اليوم',
      metaEn: 'Small wins · Today',
      titleAr: 'أنهيت أول مسار تدريبي أونلاين وحدثت سيرتي الذاتية أخيراً',
      titleEn: 'Finished my first online skill track and finally updated my CV',
      bodyAr:
        '20 دقيقة فقط بعد نوم الأولاد لمدة ثلاثة أسابيع. الخطوات الصغيرة فعلاً تصنع فارقاً.',
      bodyEn:
        'Just 20 minutes after bedtime for three weeks. Small consistent steps really do compound.',
      replies: 11,
      supports: 27,
    },
  ];

  const filteredPosts =
    commFilter === 'all' ? samplePosts : samplePosts.filter((p) => p.section === commFilter);

  return (
    <div className="space-y-6 text-[#343139] dark:text-[#F8F3EF]">
      {/* Honest UI Prototype Context Bar */}
      <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <BrandEmblem size={28} surface="ivory" adaptiveDark className="shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#633B52] dark:text-[#EAD8DC] truncate">
              {isAr
                ? 'نموذج واجهات وتجربة مستخدم تفاعلي — SINGLE MOTHER (UI/UX Prototype)'
                : 'Interactive UI/UX Screen Prototype — SINGLE MOTHER'}
            </p>
            <p className="text-[11px] text-[#6E6670] dark:text-[#C8BAC4]">
              {isAr
                ? 'معاينة بصرية وتفاعلية للانتقال بين الشاشات فقط — لا يتم حفظ هذه التجارب في قاعدة البيانات.'
                : 'Visual screen flow and interaction preview only — prototype actions do not write to the database.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setLang(isAr ? 'en' : 'ar')}
            className="min-h-[44px] px-3.5 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] bg-[#F8F3EF] dark:bg-[#19161A] text-xs font-semibold inline-flex items-center gap-2 hover:border-[#633B52]/50 whitespace-nowrap"
          >
            <Globe className="w-4 h-4 text-[#633B52] dark:text-[#C9826B]" />
            <span>{isAr ? 'English (LTR)' : 'العربية (RTL)'}</span>
          </button>
        </div>
      </div>

      {/* Main Prototype Shell: Desktop Screen Rail + Active Screen Canvas + Persistent Bottom Nav */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Screen Navigator */}
        <aside className="lg:col-span-3 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-5 space-y-5 lg:sticky lg:top-20">
          <div className="pb-4 border-b border-[#EAD8DC] dark:border-[#3A323B]">
            <BrandLogoLockup variant="secondary" surface="ivory" adaptiveDark compact />
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-[#6E6670] dark:text-[#C8BAC4] px-2 pb-1">
              {isAr ? 'شاشات التطبيق (7 شاشات)' : 'App Screens (7 Screens)'}
            </p>
            {screens.map((sc) => {
              const active = activeScreen === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setActiveScreen(sc.id)}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#633B52] text-[#F8F3EF]'
                      : 'text-[#343139] dark:text-[#F8F3EF] hover:bg-[#F8F3EF] dark:hover:bg-[#19161A]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    {sc.icon}
                    <span className="truncate">{isAr ? sc.labelAr : sc.labelEn}</span>
                  </span>
                  {active && <DirArrow className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Official Palette Legend */}
          <div className="pt-4 border-t border-[#EAD8DC] dark:border-[#3A323B] space-y-2.5">
            <p className="text-[11px] font-semibold text-[#6E6670] dark:text-[#C8BAC4]">
              {isAr ? 'الهوية اللونية المعتمدة' : 'Approved Color System'}
            </p>
            <div className="grid grid-cols-6 gap-1.5">
              {[
                { hex: '#633B52', name: 'Deep Berry' },
                { hex: '#C9826B', name: 'Soft Terracotta' },
                { hex: '#879783', name: 'Sage Green' },
                { hex: '#EAD8DC', name: 'Dusty Rose' },
                { hex: '#F8F3EF', name: 'Warm Ivory' },
                { hex: '#343139', name: 'Charcoal' },
              ].map((c) => (
                <div
                  key={c.hex}
                  title={`${c.name} (${c.hex})`}
                  className="h-7 rounded-lg border border-[#EAD8DC] dark:border-[#3A323B]"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>
        </aside>

        {/* Active Interactive Screen Frame */}
        <section className="lg:col-span-9 space-y-5">
          {/* Mobile Horizontal Screen Strip (so all 7 screens remain 1-tap reachable on small phones too) */}
          <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1">
            {screens.map((sc) => {
              const active = activeScreen === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setActiveScreen(sc.id)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#633B52] text-[#F8F3EF]'
                      : 'bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B]'
                  }`}
                >
                  {sc.icon}
                  <span>{isAr ? sc.labelAr : sc.labelEn}</span>
                </button>
              );
            })}
          </div>

          <div className="bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl overflow-hidden flex flex-col">
            {/* Screen Top Header */}
            <div className="bg-white/90 dark:bg-[#231E24]/90 backdrop-blur-md border-b border-[#EAD8DC] dark:border-[#3A323B] px-5 sm:px-7 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <BrandLogoLockup variant="secondary" surface="ivory" adaptiveDark compact />
              </div>
              <span className="text-xs font-semibold text-[#633B52] dark:text-[#EAD8DC] whitespace-nowrap shrink-0">
                {isAr
                  ? screens.find((s) => s.id === activeScreen)?.labelAr
                  : screens.find((s) => s.id === activeScreen)?.labelEn}
              </span>
            </div>

            {/* Dynamic Screen Body */}
            <div className="p-5 sm:p-7 lg:p-8 space-y-7 flex-1">
              {/* ==================== SCREEN 0: HOME ==================== */}
              {activeScreen === 'home' && (
                <div className="space-y-7">
                  {/* Editorial Welcome Hero + Energy Pace */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                    <div className="xl:col-span-7 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                      <div className="space-y-3">
                        <p className="text-xs font-semibold text-[#C9826B]">
                          {isAr ? 'صباح متّزن · يومكِ على مقاسكِ' : 'Grounded Morning · On Your Terms'}
                        </p>
                        <h1
                          className="text-2xl sm:text-3xl font-bold leading-snug text-[#343139] dark:text-[#F8F3EF]"
                          style={{ textWrap: 'balance' }}
                        >
                          {isAr
                            ? 'يومكِ لا يحتاج مثالياً ليكون كافياً — خذي ما يناسبكِ اليوم فقط.'
                            : 'Your day does not need perfection to be enough — take only what fits today.'}
                        </h1>
                        <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
                          {energy === 'low'
                            ? isAr
                              ? 'في الأيام الثقيلة، مهمة واحدة أساسية ولحظة تنفّس قصيرة تكفيان تماماً.'
                              : 'On low-energy days, one essential step and a quiet breath are more than enough.'
                            : energy === 'steady'
                            ? isAr
                              ? 'يوم مناسب لترتيب خطوة في مستقبلكِ المهني أو تخصيص 15 دقيقة لهواية تحبينها.'
                              : 'A steady rhythm for advancing a career goal or claiming 15 minutes for yourself.'
                            : isAr
                            ? 'إيقاع متوازن بين ضروريات البيت وهدوئكِ النفسي دون استنزاف.'
                            : 'A balanced pace between daily household essentials and your own peace of mind.'}
                        </p>
                      </div>

                      <div className="space-y-2.5 pt-4 border-t border-[#EAD8DC] dark:border-[#3A323B]">
                        <p className="text-xs font-semibold text-[#6E6670] dark:text-[#C8BAC4]">
                          {isAr ? 'كيف طاقتكِ الآن؟' : 'How is your energy right now?'}
                        </p>
                        <div className="grid grid-cols-3 gap-2.5">
                          {(
                            [
                              { id: 'low', ar: 'طاقة منخفضة', en: 'Low' },
                              { id: 'medium', ar: 'متوسطة', en: 'Balanced' },
                              { id: 'steady', ar: 'ثابتة', en: 'Steady' },
                            ] as const
                          ).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setEnergy(item.id)}
                              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                                energy === item.id
                                  ? 'bg-[#633B52] text-[#F8F3EF]'
                                  : 'bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] hover:border-[#633B52]/40'
                              }`}
                            >
                              {isAr ? item.ar : item.en}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Featured Sanctuary Callout (Deep Berry) */}
                    <div className="xl:col-span-5 bg-[#633B52] text-[#F8F3EF] rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6 relative overflow-hidden">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-[#EAD8DC] font-semibold">
                          {isAr ? 'ابدئي من هنا' : 'Start Here'}
                        </span>
                        <BrandEmblem size={44} surface="berry" />
                      </div>
                      <div className="space-y-2.5">
                        <h2 className="text-xl sm:text-2xl font-bold leading-snug">
                          {isAr ? 'مساحة لنفسي — 3 دقائق هدوء قبل كل شيء' : 'My Inner Space — 3 calm minutes first'}
                        </h2>
                        <p className="text-xs sm:text-sm text-[#EAD8DC]/90 leading-relaxed">
                          {isAr
                            ? 'سجّلي شعوركِ الحالي بدون تجميل، أو جرّبي تمرين التنفّس البطيء لإعادة توازن يومكِ.'
                            : 'Check in honestly with how you feel or open a brief guided breathing reset.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveScreen('inner_space')}
                        className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#F8F3EF] text-[#343139] hover:bg-[#EAD8DC] text-xs font-bold inline-flex items-center justify-between gap-3 transition-colors"
                      >
                        <span>{isAr ? 'الدخول إلى مساحة لنفسي' : 'Open My Inner Space'}</span>
                        <DirArrow className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Diverse Quick-Access Workspace (Asymmetric Split + Visual Variety) */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                    {/* Life Organizer Interactive Snapshot */}
                    <button
                      type="button"
                      onClick={() => setActiveScreen('life_organizer')}
                      className="md:col-span-7 text-start bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] hover:border-[#633B52] rounded-3xl p-6 flex flex-col justify-between gap-4 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-3 w-full">
                        <div className="flex items-center gap-3">
                          <span className="w-11 h-11 rounded-2xl bg-[#879783]/15 text-[#879783] flex items-center justify-center shrink-0">
                            <CalendarDays className="w-5 h-5" />
                          </span>
                          <div>
                            <h3 className="text-base font-bold">{isAr ? 'يومي وحياتي' : 'Life Organizer'}</h3>
                            <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
                              {isAr ? 'تركيز اليوم · 2 مهام أساسية' : 'Today Focus · 2 Essential Tasks'}
                            </p>
                          </div>
                        </div>
                        <DirArrow className="w-4 h-4 text-[#633B52] dark:text-[#EAD8DC] shrink-0" />
                      </div>
                      <div className="space-y-2 pt-2 border-t border-[#EAD8DC] dark:border-[#3A323B] w-full text-xs">
                        <div className="flex items-center justify-between py-1">
                          <span>{isAr ? 'تحضير حقيبة المدرسة قبل النوم' : 'Pack school bag before sleep'}</span>
                          <span className="text-[#879783] font-semibold">{isAr ? 'أساسي' : 'Essential'}</span>
                        </div>
                        <div className="flex items-center justify-between py-1">
                          <span>{isAr ? 'تأكيد موعد طبيب الأسنان' : 'Confirm dental checkup'}</span>
                          <span className="text-[#C9826B] font-semibold">{isAr ? 'صباحاً' : 'Morning'}</span>
                        </div>
                      </div>
                    </button>

                    {/* Finance Quick Ring Snapshot */}
                    <button
                      type="button"
                      onClick={() => setActiveScreen('finance')}
                      className="md:col-span-5 text-start bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] hover:border-[#633B52] rounded-3xl p-6 flex flex-col justify-between gap-4 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-3 w-full">
                        <span className="w-11 h-11 rounded-2xl bg-[#C9826B]/15 text-[#C9826B] flex items-center justify-center shrink-0">
                          <Wallet className="w-5 h-5" />
                        </span>
                        <DirArrow className="w-4 h-4 text-[#633B52] dark:text-[#EAD8DC] shrink-0" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-base font-bold">{isAr ? 'بيتي وفلوسي' : 'Home & Finance'}</h3>
                        <p className="text-2xl font-bold font-mono-nums text-[#633B52] dark:text-[#EAD8DC]">
                          {financeDonut.remaining.toLocaleString()}
                        </p>
                        <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
                          {isAr ? 'المتبقي التقديري من الميزانية الشهرية' : 'Estimated monthly cushion remaining'}
                        </p>
                      </div>
                    </button>
                  </div>

                  {/* Three Editorial Media Portals (Community, Opportunities, Beyond Motherhood) */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {[
                      {
                        id: 'community' as ScreenId,
                        titleAr: 'مجتمعنا',
                        titleEn: 'Our Community',
                        descAr: 'حوارات آمنة وإمكانية النشر دون إظهار الهوية.',
                        descEn: 'Safe conversations with optional anonymous posting.',
                        img: communityCircleImg,
                      },
                      {
                        id: 'opportunities' as ScreenId,
                        titleAr: 'فرصتي',
                        titleEn: 'Opportunities',
                        descAr: 'تطوير المهارات، فرص عمل مرنة، وسيرة ذاتية.',
                        descEn: 'Skill tracks, flexible roles, and live CV builder.',
                        img: opportunityStudioImg,
                      },
                      {
                        id: 'beyond' as ScreenId,
                        titleAr: 'أنا مش بس أم',
                        titleEn: 'Beyond Motherhood',
                        descAr: 'مساحتكِ الخاصة لأحلامكِ ومواهبكِ.',
                        descEn: 'Your own dreams, hobbies, and personal identity.',
                        img: beyondMotherhoodImg,
                      },
                    ].map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => setActiveScreen(card.id)}
                        className="group text-start bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] hover:border-[#633B52] rounded-3xl overflow-hidden flex flex-col justify-between transition-colors"
                      >
                        <div className="h-32 w-full overflow-hidden bg-[#EAD8DC]/30">
                          <img
                            src={card.img}
                            alt={isAr ? card.titleAr : card.titleEn}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                          />
                        </div>
                        <div className="p-5 space-y-2 flex-1 flex flex-col justify-between w-full">
                          <div className="space-y-1">
                            <h3 className="text-sm font-bold">{isAr ? card.titleAr : card.titleEn}</h3>
                            <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
                              {isAr ? card.descAr : card.descEn}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#633B52] dark:text-[#EAD8DC] pt-1">
                            <span>{isAr ? 'فتح الشاشة' : 'Open screen'}</span>
                            <DirArrow className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ==================== SCREEN 1: INNER SPACE ==================== */}
              {activeScreen === 'inner_space' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EAD8DC] dark:border-[#3A323B] pb-4">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-[#879783]">
                        {isAr ? 'خصوصية تامة · مساحتكِ النفسية' : 'Private Sanctuary · Emotional Wellbeing'}
                      </p>
                      <h1 className="text-2xl font-bold">{isAr ? 'مساحة لنفسي' : 'My Inner Space'}</h1>
                    </div>
                    <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
                      {isAr ? 'لا يوجد شعور صحيح أو خاطئ هنا.' : 'There is no right or wrong emotion here.'}
                    </p>
                  </div>

                  {/* Interactive Mood Check + Guided Breathing Circle */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                    {/* Mood Spectrum */}
                    <div className="xl:col-span-7 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-5">
                      <h2 className="text-base font-bold">
                        {isAr ? '1. متابعة المشاعر اليومية' : '1. Daily Mood Check-In'}
                      </h2>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                        {(
                          [
                            { id: 'calm', ar: 'هادئة', en: 'Calm', color: '#879783' },
                            { id: 'hopeful', ar: 'متفائلة', en: 'Hopeful', color: '#C9826B' },
                            { id: 'steady', ar: 'متماسكة', en: 'Steady', color: '#633B52' },
                            { id: 'tired', ar: 'مُرهقة', en: 'Tired', color: '#EAD8DC' },
                            { id: 'heavy', ar: 'مثقلة', en: 'Heavy', color: '#343139' },
                          ] as const
                        ).map((m) => {
                          const active = selectedMood === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setSelectedMood(m.id)}
                              className={`min-h-[54px] px-3 py-2.5 rounded-2xl border text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition-colors ${
                                active
                                  ? 'bg-[#633B52] text-[#F8F3EF] border-[#633B52]'
                                  : 'bg-[#F8F3EF] dark:bg-[#19161A] border-[#EAD8DC] dark:border-[#3A323B] hover:border-[#633B52]/50'
                              }`}
                            >
                              <span
                                className="w-3 h-3 rounded-full border border-black/10"
                                style={{ backgroundColor: m.color }}
                              />
                              <span>{isAr ? m.ar : m.en}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="p-4 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs leading-relaxed text-[#343139] dark:text-[#EAD8DC]">
                        {selectedMood === 'heavy' || selectedMood === 'tired'
                          ? isAr
                            ? 'الإرهاق ليس ضعفاً؛ إنه إشارة صادقة لأنكِ تحملين الكثير وحدكِ. خفّفي قائمة اليوم إلى ضرورة واحدة فقط.'
                            : 'Exhaustion is not weakness; it is an honest signal that you carry a lot solo. Shrink today to one essential step.'
                          : isAr
                          ? 'شكراً لمنح نفسكِ دقيقة لملاحظة ما تشعرين به. الاحتواء يبدأ بالإنصات الهادئ لذاتكِ.'
                          : 'Thank you for giving yourself a moment to notice how you feel. Grounding begins with listening inward.'}
                      </div>
                    </div>

                    {/* Guided Breathing Interactive Visual */}
                    <div className="xl:col-span-5 bg-[#633B52] text-[#F8F3EF] rounded-3xl p-6 flex flex-col items-center justify-between gap-4 text-center">
                      <div className="w-full flex items-center justify-between text-xs text-[#EAD8DC]">
                        <span>{isAr ? '2. تمرين تنفس (4-4-4)' : '2. Breathing Reset (4-4-4)'}</span>
                        <span>{isAr ? 'دقيقتان' : '2 min'}</span>
                      </div>

                      <div className="relative w-36 h-36 flex items-center justify-center">
                        <div
                          className={`absolute inset-0 rounded-full border-2 border-[#EAD8DC]/40 transition-transform duration-1000 ${
                            breathingActive && breathPhase === 'inhale'
                              ? 'scale-105 bg-[#879783]/25'
                              : breathingActive && breathPhase === 'hold'
                              ? 'scale-105 bg-[#C9826B]/25'
                              : 'scale-90 bg-[#F8F3EF]/10'
                          }`}
                        />
                        <div className="relative z-10 flex flex-col items-center gap-1">
                          <BrandEmblem size={42} surface="berry" />
                          <span className="text-xs font-bold tracking-wide">
                            {!breathingActive
                              ? isAr
                                ? 'جاهزة للبدء'
                                : 'Ready'
                              : breathPhase === 'inhale'
                              ? isAr
                                ? 'شهيق هادئ'
                                : 'Inhale'
                              : breathPhase === 'hold'
                              ? isAr
                                ? 'ثبات لطيف'
                                : 'Hold'
                              : isAr
                              ? 'زفير مريح'
                              : 'Exhale'}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setBreathingActive((prev) => !prev)}
                        className="w-full min-h-[44px] px-4 rounded-xl bg-[#F8F3EF] text-[#343139] text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-[#EAD8DC] transition-colors"
                      >
                        {breathingActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        <span>
                          {breathingActive
                            ? isAr
                              ? 'إيقاف التمرين'
                              : 'Pause Reset'
                            : isAr
                            ? 'ابدئي تمرين التنفس'
                            : 'Start Breathing'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Cotton-Paper Journal + Coping Exercises Accordion */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    <div className="xl:col-span-7 bg-[#F8F3EF] dark:bg-[#231E24] brand-paper border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-base font-bold">{isAr ? '3. دفتر اليوميات الخاص' : '3. Private Journal'}</h2>
                        <span className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
                          {isAr ? 'كتابة حرة دون تقييم' : 'Unfiltered writing'}
                        </span>
                      </div>
                      <textarea
                        rows={4}
                        value={journalDraft}
                        onChange={(e) => setJournalDraft(e.target.value)}
                        placeholder={
                          isAr
                            ? 'اكتبي ما يدور في رأسكِ الآن لتخفيف الحمل الذهني...'
                            : 'Write what is on your mind to lighten the mental load...'
                        }
                        className="w-full p-4 rounded-2xl bg-white dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#633B52]"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-[11px] text-[#6E6670] dark:text-[#C8BAC4]">
                          {isAr ? 'معاينة التصميم — جاهزة للتدوين السريع' : 'UI preview — quick capture layout'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setJournalDraft('')}
                          className="min-h-[44px] px-5 rounded-xl bg-[#633B52] text-[#F8F3EF] text-xs font-semibold hover:bg-[#533044] transition-colors"
                        >
                          {isAr ? 'تفريغ الصفحة' : 'Clear Page'}
                        </button>
                      </div>
                    </div>

                    <div className="xl:col-span-5 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3">
                      <h2 className="text-base font-bold pb-1">
                        {isAr ? '4. محتوى التعامل مع الضغوط' : '4. Stress Coping Library'}
                      </h2>
                      {[
                        {
                          id: 'grounding',
                          titleAr: 'قاعدة 5-4-3-2-1 لتهدئة التوتر الفوري',
                          titleEn: '5-4-3-2-1 Sensory Grounding',
                          bodyAr: 'سمّي 5 أشياء ترينها حولكِ، و4 تلمسينها، و3 تسمعينها لتخرجي من دوامة القلق سريعاً.',
                          bodyEn: 'Name 5 things you see, 4 you touch, and 3 you hear to anchor quickly during overwhelm.',
                        },
                        {
                          id: 'compassion',
                          titleAr: 'إعادة صياغة جلد الذات',
                          titleEn: 'Reframing Self-Criticism',
                          bodyAr: 'اسألي نفسكِ: ماذا كنتُ سأقول لصديقتي لو كانت تمر بنفس اليوم بنفس الظروف؟',
                          bodyEn: 'Ask: what would I tell a close friend carrying this exact load today?',
                        },
                        {
                          id: 'micro_break',
                          titleAr: 'استراحة 90 ثانية في أصعب اللحظات',
                          titleEn: '90-Second Pause Protocol',
                          bodyAr: 'ضعي كوب ماء دافئ، أرخي كتفيكِ للأسفل، وتنفّسي ببطء قبل الرد على أي طلب جديد.',
                          bodyEn: 'Lower your shoulders, sip warm water, and breathe once before answering the next demand.',
                        },
                      ].map((item) => {
                        const open = openCopingId === item.id;
                        return (
                          <div
                            key={item.id}
                            className="border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() => setOpenCopingId(open ? '' : item.id)}
                              className="w-full min-h-[46px] px-4 py-3 text-start text-xs font-bold flex items-center justify-between gap-2 hover:bg-[#F8F3EF] dark:hover:bg-[#19161A]"
                            >
                              <span>{isAr ? item.titleAr : item.titleEn}</span>
                              <span className="text-[#C9826B]">{open ? '−' : '+'}</span>
                            </button>
                            {open && (
                              <div className="px-4 pb-4 text-xs text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
                                {isAr ? item.bodyAr : item.bodyEn}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ==================== SCREEN 2: LIFE ORGANIZER ==================== */}
              {activeScreen === 'life_organizer' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAD8DC] dark:border-[#3A323B] pb-4">
                    <div>
                      <h1 className="text-2xl font-bold">{isAr ? 'يومي وحياتي' : 'Life Organizer'}</h1>
                      <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
                        {isAr
                          ? 'تخطيط واقعي يراعي محدودية الوقت والطاقة دون افتراض دعم خارجي.'
                          : 'Realistic planning built for solo capacity without assuming extra hands.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBusyMode((prev) => !prev)}
                      className={`min-h-[44px] px-4 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap ${
                        busyMode
                          ? 'bg-[#C9826B] text-[#F8F3EF] border-[#C9826B]'
                          : 'bg-white dark:bg-[#231E24] border-[#EAD8DC] dark:border-[#3A323B]'
                      }`}
                    >
                      {busyMode
                        ? isAr
                          ? 'وضع اليوم المزدحم: مفعّل (الأساسيات فقط)'
                          : 'Busy Day Focus: ON (Essentials Only)'
                        : isAr
                        ? 'تفعيل وضع اليوم المزدحم'
                        : 'Enable Busy Day Focus'}
                    </button>
                  </div>

                  {/* Interactive 7-Day Horizontal Planner Strip */}
                  <div className="grid grid-cols-7 gap-2">
                    {(isAr
                      ? ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة']
                      : ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']
                    ).map((dayName, idx) => {
                      const active = selectedDayIdx === idx;
                      return (
                        <button
                          key={dayName}
                          type="button"
                          onClick={() => setSelectedDayIdx(idx)}
                          className={`min-h-[54px] rounded-2xl text-xs font-bold flex flex-col items-center justify-center gap-0.5 transition-colors ${
                            active
                              ? 'bg-[#633B52] text-[#F8F3EF]'
                              : 'bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B]'
                          }`}
                        >
                          <span className="truncate max-w-full px-1">{dayName}</span>
                          <span className="font-mono-nums text-[11px] opacity-80">{21 + idx}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    {/* Tasks Interactive Checklist */}
                    <div className="xl:col-span-7 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold">
                          {isAr ? 'مهام اليوم المرنة' : 'Flexible Daily Tasks'}
                        </h2>
                        <span className="text-xs font-mono-nums text-[#633B52] dark:text-[#EAD8DC]">
                          {completedTaskIds.length} / {visibleTasks.length}
                        </span>
                      </div>

                      <div className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B]">
                        {visibleTasks.map((task) => {
                          const done = completedTaskIds.includes(task.id);
                          return (
                            <button
                              key={task.id}
                              type="button"
                              onClick={() =>
                                setCompletedTaskIds((prev) =>
                                  prev.includes(task.id) ? prev.filter((x) => x !== task.id) : [...prev, task.id]
                                )
                              }
                              className="w-full min-h-[56px] py-3 text-start flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                                    done
                                      ? 'bg-[#879783] border-[#879783] text-white'
                                      : 'border-[#633B52]/40 bg-[#F8F3EF] dark:bg-[#19161A]'
                                  }`}
                                >
                                  {done && <Check className="w-4 h-4" />}
                                </span>
                                <div className="min-w-0">
                                  <p
                                    className={`text-sm font-medium ${
                                      done ? 'line-through text-[#6E6670]' : ''
                                    }`}
                                  >
                                    {isAr ? task.titleAr : task.titleEn}
                                  </p>
                                  <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
                                    {isAr ? task.tagAr : task.tagEn}
                                  </p>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Children Needs & Weekly Rhythm */}
                    <div className="xl:col-span-5 space-y-5">
                      <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
                        <h2 className="text-base font-bold">
                          {isAr ? 'احتياجات الأبناء والتنسيق' : 'Children Needs & Care'}
                        </h2>
                        <div className="space-y-3 text-xs">
                          <div className="p-3.5 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] flex items-center justify-between gap-3">
                            <div>
                              <p className="font-bold">{isAr ? 'الطفل الأول · المدرسة' : 'Child 1 · School'}</p>
                              <p className="text-[#6E6670] dark:text-[#C8BAC4]">
                                {isAr ? 'زي النشاط الرياضي · وجبة خفيفة' : 'Sports uniform · Snack box'}
                              </p>
                            </div>
                            <span className="font-mono-nums text-[#633B52] dark:text-[#EAD8DC] font-semibold">
                              07:30
                            </span>
                          </div>
                          <div className="p-3.5 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] flex items-center justify-between gap-3">
                            <div>
                              <p className="font-bold">{isAr ? 'الصحة والمواعيد' : 'Health & Follow-up'}</p>
                              <p className="text-[#6E6670] dark:text-[#C8BAC4]">
                                {isAr ? 'تطعيم موسمي · دفتر المتابعة' : 'Seasonal checkup · Health log'}
                              </p>
                            </div>
                            <span className="font-mono-nums text-[#C9826B] font-semibold">
                              {isAr ? 'الخميس' : 'Thu'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-[#EAD8DC]/45 dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-5 space-y-2">
                        <p className="text-xs font-bold text-[#633B52] dark:text-[#EAD8DC]">
                          {isAr ? 'خطة الوجبات السريعة للأسبوع' : 'Low-Effort Weekly Meal Anchor'}
                        </p>
                        <p className="text-xs text-[#343139]/85 dark:text-[#C8BAC4] leading-relaxed">
                          {isAr
                            ? 'وجبتان قابلتان للتجميد + 3 وجبات 20 دقيقة فقط لتقليل الضغط اليومي والمصروفات.'
                            : '2 batch-prep meals + 3 twenty-minute dinners to protect both evening calm and budget.'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ==================== SCREEN 3: COMMUNITY ==================== */}
              {activeScreen === 'community' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAD8DC] dark:border-[#3A323B] pb-4">
                    <div>
                      <h1 className="text-2xl font-bold">{isAr ? 'مجتمعنا' : 'Our Community'}</h1>
                      <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
                        {isAr
                          ? 'مساحة آمنة للانتماء وتبادل الخبرة الواقعية مع احترام الخصوصية الكاملة.'
                          : 'A grounded, moderated peer circle built on shared wisdom and privacy.'}
                      </p>
                    </div>
                  </div>

                  {/* Anonymous Post Composer */}
                  <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-sm font-bold">
                        {isAr ? 'شاركي سؤالكِ أو تجربتكِ' : 'Share a Question or Reflection'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPostAnonymous((p) => !p)}
                        className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 border transition-colors ${
                          postAnonymous
                            ? 'bg-[#633B52] text-[#F8F3EF] border-[#633B52]'
                            : 'bg-[#F8F3EF] dark:bg-[#19161A] border-[#EAD8DC] dark:border-[#3A323B]'
                        }`}
                      >
                        <EyeOff className="w-4 h-4" />
                        <span>
                          {postAnonymous
                            ? isAr
                              ? 'النشر بدون إظهار الهوية: مفعّل'
                              : 'Anonymous Mode: ON'
                            : isAr
                            ? 'النشر باسمي الظاهر'
                            : 'Posting with Display Name'}
                        </span>
                      </button>
                    </div>

                    <textarea
                      rows={2}
                      value={draftPost}
                      onChange={(e) => setDraftPost(e.target.value)}
                      placeholder={
                        postAnonymous
                          ? isAr
                            ? 'سيظهر منشوركِ باسم "عضوة مجهولة" لحماية خصوصيتكِ أمام الجميع...'
                            : 'Your post will appear as "Anonymous Member" to protect your privacy...'
                          : isAr
                          ? 'اكتبي مشاركتكِ للمجتمع...'
                          : 'Write your message to the community...'
                      }
                      className="w-full p-3.5 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm focus:outline-none focus:ring-2 focus:ring-[#633B52]"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#879783] font-semibold">
                        <ShieldCheck className="w-4 h-4" />
                        <span>
                          {isAr
                            ? 'مساحة خاضعة للإشراف والمراجعة الهادئة'
                            : 'Moderated circle · Zero judgment'}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setDraftPost('')}
                        className="min-h-[44px] px-5 rounded-xl bg-[#C9826B] text-[#F8F3EF] text-xs font-bold hover:opacity-95"
                      >
                        {isAr ? 'معاينة النشر' : 'Preview Post'}
                      </button>
                    </div>
                  </div>

                  {/* Filter Tabs */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {(
                      [
                        { id: 'all', ar: 'الكل', en: 'All' },
                        { id: 'vent', ar: 'فضفضة', en: 'Vent Space' },
                        { id: 'experience', ar: 'خبرات وتجارب', en: 'Shared Wisdom' },
                        { id: 'wins', ar: 'انتصارات صغيرة', en: 'Small Wins' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setCommFilter(f.id)}
                        className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                          commFilter === f.id
                            ? 'bg-[#633B52] text-[#F8F3EF]'
                            : 'bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B]'
                        }`}
                      >
                        {isAr ? f.ar : f.en}
                      </button>
                    ))}
                  </div>

                  {/* Thread Feed */}
                  <div className="space-y-4">
                    {filteredPosts.map((post) => {
                      const supported = supportedIds.includes(post.id);
                      return (
                        <article
                          key={post.id}
                          className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6670] dark:text-[#C8BAC4]">
                            <span className="font-bold text-[#633B52] dark:text-[#EAD8DC]">
                              {isAr ? post.authorAr : post.authorEn}
                            </span>
                            <span>{isAr ? post.metaAr : post.metaEn}</span>
                          </div>
                          <h3 className="text-base font-bold leading-snug">
                            {isAr ? post.titleAr : post.titleEn}
                          </h3>
                          <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
                            {isAr ? post.bodyAr : post.bodyEn}
                          </p>
                          <div className="flex items-center gap-3 pt-2 border-t border-[#EAD8DC] dark:border-[#3A323B]">
                            <button
                              type="button"
                              onClick={() =>
                                setSupportedIds((prev) =>
                                  prev.includes(post.id) ? prev.filter((x) => x !== post.id) : [...prev, post.id]
                                )
                              }
                              className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
                                supported
                                  ? 'bg-[#EAD8DC] text-[#633B52]'
                                  : 'bg-[#F8F3EF] dark:bg-[#19161A] text-[#343139] dark:text-[#F8F3EF]'
                              }`}
                            >
                              <Heart className="w-4 h-4" />
                              <span className="font-mono-nums">
                                {post.supports + (supported ? 1 : 0)} · {isAr ? 'دعم' : 'Support'}
                              </span>
                            </button>
                            <span className="min-h-[44px] px-3 inline-flex items-center gap-2 text-xs text-[#6E6670] dark:text-[#C8BAC4] font-mono-nums">
                              <MessageCircle className="w-4 h-4" />
                              <span>
                                {post.replies} {isAr ? 'ردود' : 'Replies'}
                              </span>
                            </span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ==================== SCREEN 4: OPPORTUNITIES ==================== */}
              {activeScreen === 'opportunities' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAD8DC] dark:border-[#3A323B] pb-4">
                    <div>
                      <h1 className="text-2xl font-bold">{isAr ? 'فرصتي' : 'Opportunities'}</h1>
                      <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
                        {isAr
                          ? 'مسارات تعلم مرنة، فرص عمل موثقة، وبناء سيرة ذاتية احترافية.'
                          : 'Flexible skill building, vetted jobs, and live CV preparation.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {(
                        [
                          { id: 'learn', ar: 'التعلم والمهارات', en: 'Learning' },
                          { id: 'jobs', ar: 'فرص العمل', en: 'Jobs' },
                          { id: 'cv', ar: 'السيرة الذاتية', en: 'CV Builder' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setOppSubTab(t.id)}
                          className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap ${
                            oppSubTab === t.id
                              ? 'bg-[#633B52] text-[#F8F3EF]'
                              : 'bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B]'
                          }`}
                        >
                          {isAr ? t.ar : t.en}
                        </button>
                      ))}
                    </div>
                  </div>

                  {oppSubTab === 'learn' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      {[
                        {
                          titleAr: 'التنسيق الإداري والعمل عن بُعد',
                          titleEn: 'Remote Admin & Operations',
                          metaAr: '4 ساعات · مجاني بالكامل',
                          metaEn: '4 hrs · Free access',
                          pct: 72,
                          color: '#633B52',
                        },
                        {
                          titleAr: 'كتابة المحتوى والتسويق الهادئ',
                          titleEn: 'Digital Writing & Content',
                          metaAr: '6 وحدات · تعلّم ذاتي',
                          metaEn: '6 modules · Self-paced',
                          pct: 45,
                          color: '#C9826B',
                        },
                        {
                          titleAr: 'أساسيات جداول البيانات والمالية',
                          titleEn: 'Spreadsheets & Bookkeeping',
                          metaAr: '3 ساعات · مستوى مبتدئ',
                          metaEn: '3 hrs · Beginner',
                          pct: 85,
                          color: '#879783',
                        },
                      ].map((track) => {
                        const r = 24;
                        const c = 2 * Math.PI * r;
                        const dash = (track.pct / 100) * c;
                        return (
                          <div
                            key={track.titleEn}
                            className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 flex flex-col justify-between gap-5"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <svg width="64" height="64" viewBox="0 0 64 64" className="shrink-0">
                                <circle cx="32" cy="32" r={r} fill="none" stroke="#EAD8DC" strokeWidth="5" />
                                <circle
                                  cx="32"
                                  cy="32"
                                  r={r}
                                  fill="none"
                                  stroke={track.color}
                                  strokeWidth="5"
                                  strokeLinecap="round"
                                  strokeDasharray={`${dash} ${c}`}
                                  transform="rotate(-90 32 32)"
                                />
                                <text
                                  x="32"
                                  y="36"
                                  textAnchor="middle"
                                  className="fill-[#343139] dark:fill-[#F8F3EF] text-[11px] font-bold font-mono-nums"
                                >
                                  {track.pct}%
                                </text>
                              </svg>
                              <BookOpen className="w-5 h-5 text-[#6E6670]" />
                            </div>
                            <div className="space-y-1.5">
                              <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
                                {isAr ? track.metaAr : track.metaEn}
                              </p>
                              <h3 className="text-base font-bold leading-snug">
                                {isAr ? track.titleAr : track.titleEn}
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => setOppSubTab('cv')}
                              className="min-h-[44px] px-4 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-semibold hover:border-[#633B52] text-center"
                            >
                              {isAr ? 'إضافة المهارة لسيرتي' : 'Add skill to CV'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {oppSubTab === 'jobs' && (
                    <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl divide-y divide-[#EAD8DC] dark:divide-[#3A323B]">
                      {[
                        {
                          roleAr: 'منسقة دعم عملاء (عمل من المنزل)',
                          roleEn: 'Remote Customer Support Coordinator',
                          org: 'Noor Workspace',
                          metaAr: 'عن بُعد بالكامل · دوام جزئي مرن',
                          metaEn: '100% Remote · Flexible part-time',
                        },
                        {
                          roleAr: 'مساعدة إدارية وتنظيم مواعيد',
                          roleEn: 'Virtual Operations Assistant',
                          org: 'Khatwa Studio',
                          metaAr: 'عن بُعد · 20 ساعة أسبوعياً',
                          metaEn: 'Remote · 20 hrs/week',
                        },
                        {
                          roleAr: 'مدققة لغوية وكاتبة محتوى تعليمي',
                          roleEn: 'Educational Content Editor',
                          org: 'Bayt Al-Ilm',
                          metaAr: 'عمل حر بالقطعة · وقت مرن',
                          metaEn: 'Freelance · Flexible hours',
                        },
                      ].map((job) => (
                        <div
                          key={job.roleEn}
                          className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-[#C9826B]">
                              {job.org} · {isAr ? job.metaAr : job.metaEn}
                            </p>
                            <h3 className="text-base font-bold">{isAr ? job.roleAr : job.roleEn}</h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => setOppSubTab('cv')}
                            className="min-h-[44px] px-4 rounded-xl bg-[#633B52] text-[#F8F3EF] text-xs font-semibold whitespace-nowrap shrink-0"
                          >
                            {isAr ? 'تجهيز السيرة للفرصة' : 'Tailor CV'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {oppSubTab === 'cv' && (
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                      <div className="xl:col-span-5 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-[#633B52] dark:text-[#EAD8DC]" />
                          <h2 className="text-base font-bold">
                            {isAr ? 'تحرير بيانات السيرة الذاتية' : 'Live CV Editor'}
                          </h2>
                        </div>
                        <div className="space-y-3">
                          <input
                            type="text"
                            value={cvName}
                            onChange={(e) => setCvName(e.target.value)}
                            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
                          />
                          <input
                            type="text"
                            value={cvRole}
                            onChange={(e) => setCvRole(e.target.value)}
                            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
                          />
                          <textarea
                            rows={3}
                            value={cvSkills}
                            onChange={(e) => setCvSkills(e.target.value)}
                            className="w-full p-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
                          />
                        </div>
                      </div>

                      <div className="xl:col-span-7 bg-[#F8F3EF] brand-paper border border-[#EAD8DC] rounded-3xl p-7 text-[#343139] space-y-5">
                        <div className="border-b border-[#633B52]/20 pb-4 flex items-start justify-between gap-4">
                          <div>
                            <h3 className="text-xl font-bold text-[#633B52]">{cvName}</h3>
                            <p className="text-sm font-medium text-[#343139]/80">{cvRole}</p>
                          </div>
                          <span className="text-xs font-mono-nums text-[#879783] font-semibold">CV · PREVIEW</span>
                        </div>
                        <div className="space-y-2">
                          <p className="text-xs font-bold uppercase tracking-wider text-[#C9826B]">
                            {isAr ? 'المهارات الأساسية' : 'Core Strengths'}
                          </p>
                          <p className="text-sm leading-relaxed">{cvSkills}</p>
                        </div>
                        <div className="space-y-2">
                          <p className="text-xs font-bold uppercase tracking-wider text-[#879783]">
                            {isAr ? 'ملخص مهني' : 'Professional Note'}
                          </p>
                          <p className="text-xs text-[#343139]/80 leading-relaxed">
                            {isAr
                              ? 'قدرة عالية على تنظيم الأولويات، الالتزام بالمواعيد عن بُعد، وحل المشكلات اليومية بهدوء وكفاءة.'
                              : 'Strong remote prioritization, dependable asynchronous delivery, and calm problem-solving.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ==================== SCREEN 5: HOME & FINANCE ==================== */}
              {activeScreen === 'finance' && (
                <div className="space-y-6">
                  <div className="border-b border-[#EAD8DC] dark:border-[#3A323B] pb-4 space-y-1">
                    <h1 className="text-2xl font-bold">{isAr ? 'بيتي وفلوسي' : 'Home & Finance'}</h1>
                    <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
                      {isAr
                        ? 'توزيع واقعي للمصروفات والادخار بدون ربط بنكي أو تعقيد.'
                        : 'Clear monthly expense envelopes and savings tracking without bank coupling.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                    {/* Bespoke SVG Donut Visualization */}
                    <div className="xl:col-span-5 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 flex flex-col items-center justify-between gap-5">
                      <div className="w-full flex items-center justify-between text-xs text-[#6E6670] dark:text-[#C8BAC4]">
                        <span>{isAr ? 'التوزيع الشهري' : 'Monthly Allocation'}</span>
                        <span className="font-mono-nums font-bold text-[#633B52] dark:text-[#EAD8DC]">
                          {monthlyIncome.toLocaleString()} {isAr ? 'دخل متاح' : 'Budget'}
                        </span>
                      </div>

                      <div className="relative flex items-center justify-center">
                        <svg width="170" height="170" viewBox="0 0 170 170">
                          {financeDonut.segments.map((seg) => (
                            <circle
                              key={seg.key}
                              cx="85"
                              cy="85"
                              r="56"
                              fill="none"
                              stroke={seg.color}
                              strokeWidth="18"
                              strokeDasharray={`${seg.dash} ${financeDonut.circumference}`}
                              strokeDashoffset={seg.offset}
                              transform="rotate(-90 85 85)"
                            />
                          ))}
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                          <span className="text-[11px] text-[#6E6670] dark:text-[#C8BAC4]">
                            {isAr ? 'المتبقي' : 'Left'}
                          </span>
                          <span
                            className={`text-lg font-bold font-mono-nums ${
                              financeDonut.remaining < 0 ? 'text-[#B91C1C]' : 'text-[#633B52] dark:text-[#F8F3EF]'
                            }`}
                          >
                            {financeDonut.remaining.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      <div className="w-full grid grid-cols-2 gap-2 text-xs">
                        {financeDonut.segments.map((seg) => (
                          <div key={seg.key} className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-sm shrink-0"
                              style={{ backgroundColor: seg.color }}
                            />
                            <span className="truncate">{isAr ? seg.labelAr : seg.labelEn}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Interactive Envelope Controls */}
                    <div className="xl:col-span-7 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-5">
                      <h2 className="text-base font-bold">
                        {isAr ? 'محاكاة ضبط الميزانية والأظرف' : 'Interactive Budget Envelopes'}
                      </h2>

                      <div className="space-y-4">
                        {financeDonut.segments.map((seg) => {
                          const key = seg.key as keyof typeof allocations;
                          return (
                            <div
                              key={seg.key}
                              className="p-3.5 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] flex items-center justify-between gap-4"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-bold">{isAr ? seg.labelAr : seg.labelEn}</p>
                                <p className="text-xs font-mono-nums text-[#6E6670] dark:text-[#C8BAC4]">
                                  {seg.val.toLocaleString()}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setAllocations((p) => ({ ...p, [key]: Math.max(0, p[key] - 200) }))
                                  }
                                  className="min-w-[44px] min-h-[44px] rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] bg-white dark:bg-[#231E24] text-sm font-bold hover:border-[#633B52]"
                                >
                                  −
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAllocations((p) => ({ ...p, [key]: p[key] + 200 }))}
                                  className="min-w-[44px] min-h-[44px] rounded-xl bg-[#633B52] text-[#F8F3EF] text-sm font-bold hover:bg-[#533044]"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Savings Buffer Meter */}
                      <div className="pt-2 space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span>{isAr ? 'صندوق الأمان الشخصي' : 'Personal Safety Cushion Goal'}</span>
                          <span className="font-mono-nums text-[#879783]">
                            {Math.min(100, Math.round((allocations.saving / 1500) * 100))}%
                          </span>
                        </div>
                        <div className="h-3 rounded-full bg-[#EAD8DC]/50 dark:bg-[#3A323B] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#879783] transition-all duration-200"
                            style={{ width: `${Math.min(100, (allocations.saving / 1500) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ==================== SCREEN 6: BEYOND MOTHERHOOD ==================== */}
              {activeScreen === 'beyond' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                    <div className="xl:col-span-7 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                      <div className="space-y-3">
                        <p className="text-xs font-semibold text-[#C9826B]">
                          {isAr ? 'هويتكِ المستقلة · أحلامكِ ومواهبكِ' : 'Independent Identity · Curiosities & Craft'}
                        </p>
                        <h1 className="text-2xl sm:text-3xl font-bold leading-snug">
                          {isAr
                            ? 'أنا مش بس أم — لي عالمي وشغفي الذي ينمو معي.'
                            : 'Beyond Motherhood — a living world of my own interests and ambitions.'}
                        </h1>
                        <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
                          {isAr
                            ? 'تجارب صغيرة مدتها 15 دقيقة بدون تكلفة إضافية أو تفرغ كامل، لتستعيدي اتصالكِ بمواهبكِ وأحلامكِ.'
                            : '15-minute zero-cost micro-experiments built around real solo schedules so your personal identity keeps growing.'}
                        </p>
                      </div>

                      {/* 15-Minute Spark Picker */}
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {(
                            [
                              { id: 'craft', ar: 'حِرفة باليدين', en: 'Craft' },
                              { id: 'reading', ar: 'قراءة وكتابة', en: 'Words' },
                              { id: 'movement', ar: 'حركة وطبيعة', en: 'Movement' },
                              { id: 'skill', ar: 'مهارة مؤجلة', en: 'Skill' },
                            ] as const
                          ).map((sp) => (
                            <button
                              key={sp.id}
                              type="button"
                              onClick={() => setActiveSpark(sp.id)}
                              className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold transition-colors ${
                                activeSpark === sp.id
                                  ? 'bg-[#633B52] text-[#F8F3EF]'
                                  : 'bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B]'
                              }`}
                            >
                              {isAr ? sp.ar : sp.en}
                            </button>
                          ))}
                        </div>

                        <div className="p-4 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs leading-relaxed">
                          {activeSpark === 'craft' &&
                            (isAr
                              ? 'فكرة 15 دقيقة: صمّمي صفحة بصرية أو التقطي 5 صور لإضاءة الصباح بدون هدف سوى متعتكِ.'
                              : '15-min idea: sketch freely or capture 5 quiet morning-light photos strictly for yourself.')}
                          {activeSpark === 'reading' &&
                            (isAr
                              ? 'فكرة 15 دقيقة: اقرئي 6 صفحات من كتاب غير مرتبط بالتربية أو استمعي لبودكاست فني.'
                              : '15-min idea: read 6 pages unrelated to parenting chores or listen to a creative podcast.')}
                          {activeSpark === 'movement' &&
                            (isAr
                              ? 'فكرة 15 دقيقة: تمارين إطالة هادئة أو العناية بنبتة جديدة على شرفتكِ.'
                              : '15-min idea: gentle stretching session or tending a single potted plant by the window.')}
                          {activeSpark === 'skill' &&
                            (isAr
                              ? 'فكرة 15 دقيقة: استرجعي مهارة قديمة كانت تسعدكِ وخصّصي لها مسودة صغيرة اليوم.'
                              : '15-min idea: revisit one dormant ambition and outline a tiny first milestone today.')}
                        </div>
                      </div>
                    </div>

                    <div className="xl:col-span-5 rounded-3xl overflow-hidden border border-[#EAD8DC] dark:border-[#3A323B] bg-[#EAD8DC]/30 min-h-[260px] relative">
                      <img
                        src={brandPortraitImg}
                        alt={isAr ? 'امرأة واثقة في إضاءة دافئة' : 'Confident woman in warm natural light'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-[#343139]/85 via-[#343139]/40 to-transparent text-[#F8F3EF]">
                        <p className="font-editorial text-lg">
                          {isAr ? 'نمو هادئ خارج دائرة المهام اليومية.' : 'Growth beyond daily responsibilities.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Personal Dreams & Milestones Interactive List */}
                  <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-bold">
                        {isAr ? 'قائمة أهدافي ومواهبي الشخصية' : 'Personal Goals & Talents Board'}
                      </h2>
                      <Sparkles className="w-4 h-4 text-[#C9826B]" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {[
                        {
                          id: 'd1',
                          kindAr: 'موهبة · تصوير',
                          kindEn: 'Talent · Photography',
                          titleAr: 'إنشاء ألبوم بصري شخصي لإضاءة المنزل',
                          titleEn: 'Build a personal home-light photo series',
                        },
                        {
                          id: 'd2',
                          kindAr: 'تطور ذاتي · لغة',
                          kindEn: 'Growth · Language',
                          titleAr: 'إتقان المحادثة الإنجليزية للعمل المرن',
                          titleEn: 'Practice conversational fluency for flexible work',
                        },
                        {
                          id: 'd3',
                          kindAr: 'حلم مؤجل · مشروع',
                          kindEn: 'Dream · Micro-Studio',
                          titleAr: 'تخطيط مشروع يدوي صغير من المنزل',
                          titleEn: 'Outline a small craft studio from home',
                        },
                      ].map((d) => {
                        const checked = dreamChecks.includes(d.id);
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() =>
                              setDreamChecks((prev) =>
                                prev.includes(d.id) ? prev.filter((x) => x !== d.id) : [...prev, d.id]
                              )
                            }
                            className={`p-4 rounded-2xl border text-start flex flex-col justify-between gap-3 transition-colors ${
                              checked
                                ? 'bg-[#879783]/15 border-[#879783]'
                                : 'bg-[#F8F3EF] dark:bg-[#19161A] border-[#EAD8DC] dark:border-[#3A323B]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 w-full">
                              <span className="text-[11px] font-semibold text-[#6E6670] dark:text-[#C8BAC4]">
                                {isAr ? d.kindAr : d.kindEn}
                              </span>
                              <CheckCircle2
                                className={`w-4 h-4 shrink-0 ${
                                  checked ? 'text-[#879783]' : 'text-[#6E6670]/40'
                                }`}
                              />
                            </div>
                            <p className="text-sm font-bold leading-snug">{isAr ? d.titleAr : d.titleEn}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Prototype Persistent Bottom Navigation Bar (5 Ergonomic Touch Targets >= 44px) */}
            <nav
              aria-label={isAr ? 'شريط التنقل السفلي للنموذج' : 'Prototype Bottom Navigation'}
              className="bg-white/95 dark:bg-[#231E24]/95 border-t border-[#EAD8DC] dark:border-[#3A323B] grid grid-cols-5 items-center h-16 px-2"
            >
              {bottomTabs.map((tab) => {
                const active = activeScreen === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveScreen(tab.id)}
                    className={`min-h-[48px] h-full flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                      active
                        ? 'text-[#633B52] dark:text-[#C9826B]'
                        : 'text-[#6E6670] dark:text-[#C8BAC4] hover:text-[#343139] dark:hover:text-[#F8F3EF]'
                    }`}
                  >
                    {tab.icon}
                    <span className="text-[11px] font-semibold truncate max-w-[74px]">
                      {isAr ? tab.labelAr : tab.labelEn}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        </section>
      </div>
    </div>
  );
};
