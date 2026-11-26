import React, { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import {
  BookOpenCheck,
  Briefcase,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Lightbulb,
  Trash2,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { OperationType, db, reportFirestoreError } from '../lib/firebase';
import { sanitizeExternalUrl } from '../lib/crisisDetection';
import type { CareerProject, LearningResource, VerifiedJob } from '../types';

type OppTab = 'learn' | 'jobs' | 'career_prep' | 'micro_biz';

// Real public free learning platforms (verified public URLs, zero fabricated courses)
const PUBLIC_FREE_PORTALS = [
  {
    id: 'edraak',
    titleAr: 'منصة إدراك — مسارات المهارات الرقمية والعمل الحر واللغات',
    titleEn: 'Edraak — Free Arabic Courses in Digital & Career Skills',
    category: 'digital',
    provider: 'Edraak',
    url: 'https://www.edraak.org',
  },
  {
    id: 'google_skillshop',
    titleAr: 'مهارات من Google — أساسيات التسويق الرقمي والعمل عبر الإنترنت',
    titleEn: 'Google Skillshop / Digital Garage — Digital Foundations',
    category: 'career',
    provider: 'Google',
    url: 'https://skillshop.withgoogle.com',
  },
  {
    id: 'khan',
    titleAr: 'أكاديمية خان — الثقافة المالية الشخصية وإدارة الميزانية',
    titleEn: 'Khan Academy — Personal Finance & Financial Literacy',
    category: 'financial',
    provider: 'Khan Academy',
    url: 'https://www.khanacademy.org/college-careers-more/personal-finance',
  },
];

export const OpportunitiesModule: React.FC = () => {
  const { user, lang, notifyError, notifySuccess } = useApp();
  const [tab, setTab] = useState<OppTab>('learn');
  const [jobs, setJobs] = useState<VerifiedJob[]>([]);
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [projects, setProjects] = useState<CareerProject[]>([]);

  // Career Prep CV & Interview Rehearsal state
  const [cvTitle, setCvTitle] = useState('');
  const [cvSkills, setCvSkills] = useState('');
  const [cvSummary, setCvSummary] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [rehearsalPromptIdx, setRehearsalPromptIdx] = useState(0);
  const [rehearsalDraft, setRehearsalDraft] = useState('');
  const [savingCv, setSavingCv] = useState(false);

  // Micro-business state
  const [bizTitle, setBizTitle] = useState('');
  const [bizCost, setBizCost] = useState('0');
  const [bizFirstStep, setBizFirstStep] = useState('');
  const [bizMarketing, setBizMarketing] = useState('');
  const [bizSummary, setBizSummary] = useState('');
  const [savingBiz, setSavingBiz] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const unsubJobs = onSnapshot(
      query(collection(db, 'verified_jobs'), where('isPublished', '==', true)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as VerifiedJob))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setJobs(list);
      },
      () => setJobs([])
    );

    const unsubRes = onSnapshot(
      query(collection(db, 'learning_resources'), where('isPublished', '==', true)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as LearningResource))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setResources(list);
      },
      () => setResources([])
    );

    let unsubProj = () => {};
    if (user) {
      unsubProj = onSnapshot(
        query(collection(db, 'users', user.uid, 'projects'), orderBy('createdAt', 'desc')),
        (snap) => setProjects(snap.docs.map((d) => ({ id: d.id, ...d.data() } as CareerProject))),
        (err) => {
          reportFirestoreError(err, OperationType.LIST, `users/${user.uid}/projects`);
          notifyError(err, 'تعذر تحميل ملفاتكِ ومشاريعكِ حالياً.', 'Could not load your saved profiles and projects.');
        }
      );
    }

    return () => {
      unsubJobs();
      unsubRes();
      unsubProj();
    };
  }, [user, notifyError]);

  const saveCvProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !cvTitle.trim() || savingCv) return;
    setSavingCv(true);
    try {
      await addDoc(collection(db, 'users', user.uid, 'projects'), {
        userId: user.uid,
        kind: 'cv_profile',
        title: cvTitle.trim().slice(0, 160),
        skills: cvSkills.trim().slice(0, 800),
        summary: cvSummary.trim().slice(0, 2000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCvTitle('');
      setCvSkills('');
      setCvSummary('');
      notifySuccess('تم حفظ الملف المهني بنجاح.', 'Career profile saved.');
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, `users/${user.uid}/projects`);
      notifyError(err, 'تعذر حفظ الملف المهني حالياً.', 'Could not save career profile.');
    } finally {
      setSavingCv(false);
    }
  };

  const saveMicroBiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !bizTitle.trim() || savingBiz) return;
    setSavingBiz(true);
    const costNum = Math.max(0, Number(bizCost) || 0);
    try {
      await addDoc(collection(db, 'users', user.uid, 'projects'), {
        userId: user.uid,
        kind: 'micro_business',
        title: bizTitle.trim().slice(0, 160),
        estimatedCost: costNum,
        firstStep: bizFirstStep.trim().slice(0, 600),
        marketingPlan: bizMarketing.trim().slice(0, 1000),
        summary: bizSummary.trim().slice(0, 2000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setBizTitle('');
      setBizCost('0');
      setBizFirstStep('');
      setBizMarketing('');
      setBizSummary('');
      notifySuccess('تم حفظ خطة المشروع بنجاح.', 'Micro-business plan saved.');
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, `users/${user.uid}/projects`);
      notifyError(err, 'تعذر حفظ خطة المشروع حالياً.', 'Could not save micro-business plan.');
    } finally {
      setSavingBiz(false);
    }
  };

  const deleteProject = async (id: string) => {
    if (!user || deletingId === id) return;
    setDeletingId(id);
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'projects', id));
      notifySuccess('تم حذف العنصر.', 'Item removed.');
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `users/${user.uid}/projects/${id}`);
      notifyError(err, 'تعذر حذف العنصر حالياً.', 'Could not remove item.');
    } finally {
      setDeletingId(null);
    }
  };

  const tabs: { id: OppTab; ar: string; en: string; icon: React.ReactNode }[] = [
    { id: 'learn', ar: 'أتعلم', en: 'Learn', icon: <BookOpenCheck className="w-4 h-4" /> },
    { id: 'jobs', ar: 'فرص العمل الموثّقة', en: 'Verified Jobs', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'career_prep', ar: 'أجهز نفسي للعمل', en: 'Career & CV Prep', icon: <FileText className="w-4 h-4" /> },
    { id: 'micro_biz', ar: 'مشروعي الصغير', en: 'Micro-Business', icon: <Lightbulb className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">{lang === 'ar' ? 'فرصتي' : 'My Opportunities'}</h1>
        <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4]">
          {lang === 'ar'
            ? 'بناء مهارات عملية، فرص عمل مراجعة وموثّقة المصدر، وتخطيط مشاريع صغيرة واقعية.'
            : 'Skill building, source-verified jobs, CV preparation, and realistic micro-business planning.'}
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${
              tab === item.id
                ? 'bg-[#633B52] text-white'
                : 'bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B]'
            }`}
          >
            {item.icon}
            <span>{lang === 'ar' ? item.ar : item.en}</span>
          </button>
        ))}
      </div>

      {tab === 'learn' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...resources.map((r) => ({ ...r, safeUrl: sanitizeExternalUrl(r.url) })), ...PUBLIC_FREE_PORTALS.map((p) => ({
            id: p.id,
            titleAr: p.titleAr,
            titleEn: p.titleEn,
            category: p.category,
            provider: p.provider,
            isFree: true,
            safeUrl: p.url,
          }))].map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-[#6E6670]">
                  <span>{item.provider}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.isFree ? (lang === 'ar' ? 'مجاني' : 'Free') : lang === 'ar' ? 'مدفوع' : 'Paid'}</span>
                </div>
                <h3 className="text-sm font-bold leading-snug">
                  {lang === 'ar' ? item.titleAr : item.titleEn}
                </h3>
              </div>
              {item.safeUrl && (
                <a
                  href={item.safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#633B52] dark:text-[#EAD8DC]"
                >
                  <span>{lang === 'ar' ? 'الانتقال للمسار' : 'Open Track'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'jobs' && (
        <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold">
              {lang === 'ar' ? 'فرص العمل الموثّقة' : 'Verified Job Opportunities'}
            </h2>
            <p className="text-xs text-[#6E6670]">
              {lang === 'ar'
                ? 'لا نعرض أي وظائف وهمية؛ كل فرصة تُنشر هنا يراجعها مدير المحتوى مع رابط المصدر الأصلي وتاريخ التحقق.'
                : 'Zero unverified listings—every opportunity here is reviewed with its original source URL and verification date.'}
            </p>
          </div>
          {jobs.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-center space-y-2">
              <p className="text-sm font-semibold">
                {lang === 'ar' ? 'لا توجد وظائف منشورة حالياً' : 'No verified jobs published right now'}
              </p>
              <p className="text-xs text-[#6E6670]">
                {lang === 'ar'
                  ? 'يمكن لمدير المحتوى أو الإدارة إضافة فرص موثّقة من لوحة الإدارة، ويمكنكِ الآن تجهيز سيرتكِ الذاتية في تبويب "أجهز نفسي للعمل".'
                  : 'Content Managers and Admins can publish verified openings from the Admin Dashboard.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {jobs.map((job) => {
                const safeUrl = sanitizeExternalUrl(job.sourceUrl);
                return (
                  <div
                    key={job.id}
                    className="p-5 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] space-y-3"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6670]">
                      <span className="font-semibold text-[#343139] dark:text-[#F8F3EF]">
                        {job.organization}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{job.remoteMode}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-nums">
                        {lang === 'ar' ? 'تحقق:' : 'Verified:'} {job.verifiedDate}
                      </span>
                    </div>
                    <h3 className="text-base font-bold">{job.title}</h3>
                    <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
                      {job.description}
                    </p>
                    <p className="text-xs">
                      <strong>{lang === 'ar' ? 'المهارات:' : 'Skills:'}</strong> {job.skillsRequired}
                    </p>
                    <p className="text-xs">
                      <strong>{lang === 'ar' ? 'شروط التقديم:' : 'Requirements:'}</strong> {job.requirements}
                    </p>
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#633B52] dark:text-[#EAD8DC]"
                      >
                        <span>{lang === 'ar' ? 'رابط المصدر الأصلي' : 'Original Source'}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'career_prep' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={saveCvProfile}
            className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold">
              {lang === 'ar' ? 'إعداد الملف المهني والسيرة الذاتية' : 'Build Your CV & Career Profile'}
            </h2>
            <input
              type="text"
              required
              maxLength={160}
              value={cvTitle}
              onChange={(e) => setCvTitle(e.target.value)}
              placeholder={lang === 'ar' ? 'المسمى الوظيفي المستهدف (مثلاً: منسقة خدمة عملاء عن بُعد)' : 'Target role (e.g. Remote Support Coordinator)'}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
            />
            <textarea
              rows={3}
              maxLength={800}
              value={cvSkills}
              onChange={(e) => setCvSkills(e.target.value)}
              placeholder={lang === 'ar' ? 'المهارات والأدوات التي تجيدينها (حتى مهارات التنظيم وإدارة الوقت والمنزل)...' : 'Skills & tools (including organizational and transferable skills)...'}
              className="w-full p-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
            />
            <textarea
              rows={4}
              maxLength={2000}
              value={cvSummary}
              onChange={(e) => setCvSummary(e.target.value)}
              placeholder={lang === 'ar' ? 'نبذة مهنية + خبرات سابقة أو أعمال مستقلة...' : 'Professional summary & relevant experience...'}
              className="w-full p-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
            />
            <button
              type="submit"
              disabled={savingCv}
              className="w-full min-h-[44px] rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-sm font-semibold"
            >
              {savingCv
                ? lang === 'ar'
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : lang === 'ar'
                ? 'حفظ الملف المهني'
                : 'Save Career Profile'}
            </button>
          </form>

          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3">
              <h3 className="text-base font-bold">
                {lang === 'ar' ? 'تمرين عملي لمقابلات العمل' : 'Interactive Interview Rehearsal'}
              </h3>
              <div className="flex flex-wrap gap-2">
                {[
                  {
                    ar: 'فجوة زمنية في العمل',
                    en: 'Career break',
                    qAr: 'كيف تشرحين فجوة زمنية في العمل بثقة وتركيز مهني؟',
                    qEn: 'How would you explain a career gap confidently?',
                  },
                  {
                    ar: 'ساعات العمل الواقعية',
                    en: 'Realistic hours',
                    qAr: 'ما ساعات العمل التي تستطيعين الالتزام بها بانتظام؟',
                    qEn: 'What working hours can you reliably sustain?',
                  },
                  {
                    ar: 'قيمة إدارتكِ للوقت',
                    en: 'Transferable skills',
                    qAr: 'ما المهارات العملية التي اكتسبتِها من إدارة المسؤوليات اليومية؟',
                    qEn: 'Which organizational strengths do you bring to this role?',
                  },
                ].map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setRehearsalPromptIdx(idx)}
                    className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold ${
                      rehearsalPromptIdx === idx
                        ? 'bg-[#633B52] text-white'
                        : 'bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B]'
                    }`}
                  >
                    {lang === 'ar' ? item.ar : item.en}
                  </button>
                ))}
              </div>
              <p className="text-xs font-semibold text-[#633B52] dark:text-[#EAD8DC]">
                {rehearsalPromptIdx === 0
                  ? lang === 'ar'
                    ? 'كيف تشرحين فجوة زمنية في العمل بثقة وتركيز مهني؟'
                    : 'How would you explain a career gap confidently?'
                  : rehearsalPromptIdx === 1
                  ? lang === 'ar'
                    ? 'ما ساعات العمل التي تستطيعين الالتزام بها بانتظام؟'
                    : 'What working hours can you reliably sustain?'
                  : lang === 'ar'
                  ? 'ما المهارات العملية التي اكتسبتِها من إدارة المسؤوليات اليومية؟'
                  : 'Which organizational strengths do you bring to this role?'}
              </p>
              <textarea
                rows={3}
                value={rehearsalDraft}
                onChange={(e) => setRehearsalDraft(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'جرّبي صياغة إجابتكِ المختصرة هنا في 3 جمل واضحة...'
                    : 'Draft your concise 3-sentence response here...'
                }
                className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
              />
            </div>

            <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3">
              <h3 className="text-base font-bold">{lang === 'ar' ? 'ملفاتكِ المحفوظة' : 'Saved Profiles'}</h3>
              {projects.filter((p) => p.kind === 'cv_profile').map((p) => (
                <div key={p.id} className="p-4 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold">{p.title}</p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const txt = `${p.title}\n${p.skills ? `\n${p.skills}` : ''}${p.summary ? `\n\n${p.summary}` : ''}`;
                          navigator.clipboard?.writeText(txt);
                          setCopiedId(p.id);
                          setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="text-xs text-[#633B52] dark:text-[#EAD8DC] inline-flex items-center gap-1"
                      >
                        {copiedId === p.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedId === p.id ? (lang === 'ar' ? 'نُسخ' : 'Copied') : lang === 'ar' ? 'نسخ' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === p.id}
                        onClick={() => deleteProject(p.id)}
                        className="text-[#6E6670] hover:text-[#B91C1C] disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {p.skills && <p className="text-xs text-[#633B52] dark:text-[#EAD8DC]">{p.skills}</p>}
                  {p.summary && <p className="text-xs text-[#6E6670] whitespace-pre-line">{p.summary}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'micro_biz' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={saveMicroBiz}
            className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold">
              {lang === 'ar' ? 'تخطيط مشروعي الصغير برأس مال محدود' : 'Low-Risk Micro-Business Planner'}
            </h2>
            <input
              type="text"
              required
              maxLength={160}
              value={bizTitle}
              onChange={(e) => setBizTitle(e.target.value)}
              placeholder={lang === 'ar' ? 'فكرة المشروع (مثلاً: تفصيل، طبخ منزلي، تصميم، دروس تقوية)...' : 'Project idea...'}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
            />
            <div className="space-y-1">
              <label className="text-xs text-[#6E6670]">
                {lang === 'ar' ? 'التكلفة الإرشادية للبداية' : 'Indicative Startup Cost'}
              </label>
              <input
                type="number"
                min={0}
                value={bizCost}
                onChange={(e) => setBizCost(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm font-mono-nums"
              />
            </div>
            <input
              type="text"
              maxLength={600}
              value={bizFirstStep}
              onChange={(e) => setBizFirstStep(e.target.value)}
              placeholder={lang === 'ar' ? 'أول خطوة تجريبية بأقل مخاطرة' : 'First low-risk test step'}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
            />
            <input
              type="text"
              maxLength={1000}
              value={bizMarketing}
              onChange={(e) => setBizMarketing(e.target.value)}
              placeholder={lang === 'ar' ? 'خطة تسويق أولية (الدوائر القريبة / مجموعات محلية)' : 'Initial marketing plan'}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
            />
            <textarea
              rows={3}
              maxLength={2000}
              value={bizSummary}
              onChange={(e) => setBizSummary(e.target.value)}
              placeholder={lang === 'ar' ? 'تقييم الفكرة (من العميل المستهدف؟ وما الوقت المتاح يومياً؟)' : 'Idea evaluation: target buyer & daily hours available'}
              className="w-full p-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
            />
            <button
              type="submit"
              disabled={savingBiz}
              className="w-full min-h-[44px] rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-sm font-semibold"
            >
              {savingBiz
                ? lang === 'ar'
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : lang === 'ar'
                ? 'حفظ خطة المشروع'
                : 'Save Micro-Business Plan'}
            </button>
          </form>

          <div className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold">{lang === 'ar' ? 'سجل متابعة مشاريعي' : 'My Project Tracker'}</h3>
            {projects.filter((p) => p.kind === 'micro_business').length === 0 ? (
              <p className="text-xs text-[#6E6670]">
                {lang === 'ar' ? 'لم تسجلي مشروعاً بعد.' : 'No micro-business plans yet.'}
              </p>
            ) : (
              <div className="space-y-3">
                {projects
                  .filter((p) => p.kind === 'micro_business')
                  .map((p) => (
                    <div key={p.id} className="p-4 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold">{p.title}</h4>
                        <button
                          type="button"
                          disabled={deletingId === p.id}
                          onClick={() => deleteProject(p.id)}
                          className="text-[#6E6670] hover:text-[#B91C1C] disabled:opacity-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs font-mono-nums text-[#633B52] dark:text-[#EAD8DC]">
                        {lang === 'ar' ? 'التكلفة التقديرية:' : 'Est. cost:'} {(p.estimatedCost || 0).toLocaleString()}
                      </p>
                      {p.firstStep && <p className="text-xs">{lang === 'ar' ? 'أول خطوة:' : 'First step:'} {p.firstStep}</p>}
                      {p.marketingPlan && <p className="text-xs text-[#6E6670]">{p.marketingPlan}</p>}
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
