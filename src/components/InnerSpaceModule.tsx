import React, { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BookOpen,
  Brain,
  CheckCircle2,
  Feather,
  Heart,
  LifeBuoy,
  Scale,
  Shield,
  Sparkles,
  Trash2,
  ArrowUpRight,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { OperationType, db, formatUserFriendlyError, reportFirestoreError } from '../lib/firebase';
import { hasSafetyRiskSignal } from '../lib/crisisDetection';
import type {
  BrainDumpBucket,
  BrainDumpItem,
  CbtRecord,
  JournalCategory,
  JournalEntry,
  LibraryArticle,
  MoodEntry,
} from '../types';

type InnerTab = 'mood' | 'brain_dump' | 'hard_day' | 'cbt' | 'boundaries' | 'journal' | 'library';

const EMOTION_OPTIONS = [
  { id: 'calm', ar: 'هادئة', en: 'Calm' },
  { id: 'tired', ar: 'مرهقة', en: 'Exhausted' },
  { id: 'anxious', ar: 'قلقة', en: 'Anxious' },
  { id: 'overwhelmed', ar: 'مضغوطة', en: 'Overwhelmed' },
  { id: 'lonely', ar: 'وحيدة', en: 'Lonely' },
  { id: 'guilty', ar: 'أشعر بالذنب', en: 'Guilty' },
  { id: 'frustrated', ar: 'مُحبطة', en: 'Frustrated' },
  { id: 'hopeful', ar: 'متفائلة', en: 'Hopeful' },
];

const DISTORTIONS = [
  { id: 'all_or_nothing', ar: 'تفكير الكل أو لا شيء', en: 'All-or-Nothing Thinking' },
  { id: 'catastrophizing', ar: 'تهويل الأسوأ (الكارثية)', en: 'Catastrophizing' },
  { id: 'overgeneralization', ar: 'التعميم المفرط', en: 'Overgeneralization' },
  { id: 'personalization', ar: 'تضخيم اللوم الذاتي والذنب', en: 'Self-Blame / Personalization' },
  { id: 'mind_reading', ar: 'افتراض نوايا أو أحكام الآخرين', en: 'Mind Reading' },
  { id: 'should_statements', ar: 'سلطة "يجب أن أكون مثالية"', en: 'Rigid "Should" Statements' },
];

const BOUNDARY_SCENARIOS = [
  {
    id: 'family',
    domainAr: 'العلاقات الأسرية',
    domainEn: 'Extended Family',
    situationAr: 'أحد أفراد العائلة يعلّق باستمرار على أسلوب تربيتكِ أو يطلب زيارات مفاجئة دون مراعاة جدولكِ.',
    situationEn: 'A relative repeatedly criticizes your parenting or drops by unannounced regardless of your schedule.',
    options: [
      {
        toneAr: 'رد لطيف ومباشر',
        toneEn: 'Warm & Direct',
        textAr: 'أقدّر اهتمامكِ، لكنني أرتب يومنا حسب طاقة الأولاد ووقتي. يفضل أن ننسّق المواعيد قبلها بيوم.',
        textEn: 'I appreciate your care, and I plan our days around energy and school timing. Let us confirm visits a day ahead.',
        noteAr: 'مناسب عندما تريدين الحفاظ على الود مع وضع إطار واضح.',
        noteEn: 'Works well when keeping warmth while setting a clear scheduling rule.',
      },
      {
        toneAr: 'رد حازم ومختصر',
        toneEn: 'Firm & Brief',
        textAr: 'هذا قراري في تربية أولادي، ولا يناسبني فتح هذا النقاش الآن.',
        textEn: 'This is my parenting decision, and I am not opening this for debate right now.',
        noteAr: 'يوقف الجدال فوراً دون تبرير مطوّل.',
        noteEn: 'Closes repeated debate cleanly without over-explaining.',
      },
    ],
  },
  {
    id: 'intrusions',
    domainAr: 'التدخلات والأسئلة المحرجة',
    domainEn: 'Intrusive Questions',
    situationAr: 'شخص يسأل أسئلة شخصية عن حياتكِ الخاصة أو وضعكِ المالي أو أسباب انفصالكِ.',
    situationEn: 'Someone asks intrusive questions about your personal life, finances, or marital history.',
    options: [
      {
        toneAr: 'إغلاق هادئ',
        toneEn: 'Calm Redirection',
        textAr: 'أحتفظ بتفاصيل حياتي الخاصة لنفسي، شكراً لتفهمك.',
        textEn: 'I keep my private life personal. Thank you for understanding.',
        noteAr: 'يحمي خصوصيتكِ دون الدخول في صدام.',
        noteEn: 'Protects privacy without escalating.',
      },
      {
        toneAr: 'تغيير المسار',
        toneEn: 'Pivot',
        textAr: 'الأمور مستقرة والحمد لله، كيف حال عملكِ هذه الفترة؟',
        textEn: 'Things are steady—how has your week been going?',
        noteAr: 'مفيد في التجمعات الرسمية أو مع معارف غير مقربين.',
        noteEn: 'Useful in social gatherings with acquaintances.',
      },
    ],
  },
  {
    id: 'requests',
    domainAr: 'طلبات الآخرين',
    domainEn: 'Requests From Others',
    situationAr: 'صديقة أو قريبة تطلب منكِ خدمة أو وقتاً في يوم طاقتكِ فيه منخفضة جداً.',
    situationEn: 'A friend or relative asks for a favor on a day when your capacity is already depleted.',
    options: [
      {
        toneAr: 'رفض واضح دون اعتذار مبالغ فيه',
        toneEn: 'Clear No Without Guilt',
        textAr: 'لا أستطيع تلبية هذا الطلب هذا الأسبوع لأن جدولي ممتلئ.',
        textEn: 'I do not have the capacity to take this on this week.',
        noteAr: 'لا يترك مجالاً للضغط العاطفي.',
        noteEn: 'Clear boundary without inviting negotiation.',
      },
      {
        toneAr: 'بديل محدود',
        toneEn: 'Limited Alternative',
        textAr: 'لا أقدر اليوم، لكن يمكنني المساعدة لمدة 15 دقيقة يوم السبت إن ناسبكِ.',
        textEn: 'I cannot today, though I could spare 15 minutes on Saturday if that helps.',
        noteAr: 'يسمح بالمساعدة فقط ضمن حدود وقتكِ الفعلي.',
        noteEn: 'Offers help strictly inside your real capacity.',
      },
    ],
  },
  {
    id: 'work',
    domainAr: 'العلاقات المهنية',
    domainEn: 'Workplace',
    situationAr: 'مدير أو عميل يرسل مهاماً عاجلة خارج ساعات العمل المتفق عليها بشكل متكرر.',
    situationEn: 'A manager or client repeatedly sends urgent requests outside agreed working hours.',
    options: [
      {
        toneAr: 'حد مهني واضح',
        toneEn: 'Professional Schedule Boundary',
        textAr: 'استلمت رسالتك، وسأبدأ العمل عليها في بداية دوامي غداً صباحاً الساعة 9.',
        textEn: 'Received—I will pick this up first thing when my workday starts tomorrow at 9 AM.',
        noteAr: 'يؤكد الالتزام المهني مع حماية وقت بيتكِ وراحتكِ.',
        noteEn: 'Maintains reliability while protecting after-hours family time.',
      },
      {
        toneAr: 'مراجعة الأولويات',
        toneEn: 'Priority Check',
        textAr: 'هل نؤجل مهمة الغد لنُدرج هذا الطلب العاجل ضمن ساعات العمل المتاحة؟',
        textEn: 'Which existing task should we move to fit this urgent item within my regular hours?',
        noteAr: 'يجعل التكلفة الزمنية واضحة للطرف الآخر.',
        noteEn: 'Makes time trade-offs explicit.',
      },
    ],
  },
  {
    id: 'kids',
    domainAr: 'التعامل مع الأبناء',
    domainEn: 'Parenting Boundaries',
    situationAr: 'طفلكِ يلحّ على طلب غير مناسب أو يرفض روتين النوم في وقت تشعرين فيه بالإرهاق الشديد.',
    situationEn: 'Your child pushes back intensely on bedtime or a limit while you are completely exhausted.',
    options: [
      {
        toneAr: 'احتواء المشاعر + ثبات الحد',
        toneEn: 'Validate Feeling + Hold Limit',
        textAr: 'أفهم أنكِ غاضب لأن وقت اللعب انتهى، ومع ذلك وقت النوم الآن. سأبقى معكِ خمس دقائق لتهدأ.',
        textEn: 'I hear that you are upset playtime ended, and it is still bedtime now. I will sit with you for five minutes.',
        noteAr: 'يعترف بمشاعر الطفل دون التنازل عن النظام أو الانفجار غضباً.',
        noteEn: 'Acknowledges emotion while keeping the structure steady.',
      },
      {
        toneAr: 'أخذ هدنة قصيرة لنفسكِ',
        toneEn: 'Parent Pause',
        textAr: 'أنا محتاجة دقيقتين أشرب ماء وأهدأ ثم نكمل حديثنا بهدوء.',
        textEn: 'I need two minutes to drink water and steady myself, then we will finish talking.',
        noteAr: 'يعلّم الطفل تنظيم الانفعال ويحميكِ من ردة فعل قاسية.',
        noteEn: 'Models emotional regulation and prevents reactive escalation.',
      },
    ],
  },
  {
    id: 'draining',
    domainAr: 'الأشخاص المستنزِفون',
    domainEn: 'Draining Relationships',
    situationAr: 'علاقة تجعلكِ بعد كل محادثة تشعرين بالذنب أو التقليل من شأنكِ أو استنزاف الطاقة.',
    situationEn: 'An ongoing relationship consistently leaves you feeling guilty, diminished, or emotionally drained.',
    options: [
      {
        toneAr: 'تقليل التواصل تدريجياً',
        toneEn: 'Protect Bandwidth',
        textAr: 'أنا مشغولة جداً بترتيبات هذه الفترة، سأتواصل معكِ عندما يتسنى لي الوقت.',
        textEn: 'My plate is very full right now; I will reach out when I have bandwidth.',
        noteAr: 'لا يتطلب مواجهة كبيرة إذا كانت الطاقة لا تسمح.',
        noteEn: 'Conserves energy without forcing a major confrontation.',
      },
      {
        toneAr: 'مواجهة هادئة',
        toneEn: 'Direct Statement',
        textAr: 'أسلوب الحديث هذا يرهقني، وأحتاج أن يكون تواصلنا أكثر احتراماً لحدودي.',
        textEn: 'This way of speaking drains me, and I need our conversations to stay respectful.',
        noteAr: 'مناسب إذا كانت العلاقة تستحق محاولة تعديل واضحة.',
        noteEn: 'Appropriate if the relationship warrants a clear reset attempt.',
      },
    ],
  },
];

// Grounded psychoeducational library built on established public clinical frameworks (WHO / APA / Beck CBT) — zero fabricated citations
const CORE_LIBRARY_TOPICS = [
  {
    id: 'core_stress',
    topicAr: 'الضغط النفسي والإرهاق',
    topicEn: 'Stress & Burnout',
    titleAr: 'الفرق بين الضغط اليومي والإرهاق المزمن (Burnout)',
    titleEn: 'Daily Stress vs. Chronic Caregiver Burnout',
    summaryAr: 'كيف تميّزين إشارات استنزاف الجهاز العصبي ومتى تحتاجين لتقليص المتطلبات فوراً.',
    summaryEn: 'How to recognize nervous-system depletion and reduce demands before collapse.',
    bodyAr:
      'وفق إطار منظمة الصحة العالمية (WHO) حول الإجهاد والإرهاق، لا يحدث الإرهاق بسبب ضعف شخصي، بل نتيجة استمرار المطالب لفترة أطول من الموارد المتاحة للراحة والتعافي. للأم التي تتحمل المسؤولية وحدها، يظهر ذلك أحياناً كخدر عاطفي، عصبية سريعة، أو صعوبة في اتخاذ قرارات بسيطة.\n\nخطوات عملية: خفّضي معايير غير الضروريات لمدة 48 ساعة، استبدلي قوائم المهام الطويلة بمهمة أساسية واحدة، وراقبي إشارات الجسد الأساسية (الماء، النوم المتاح، وتقليل الضوضاء).',
    bodyEn:
      'According to the World Health Organization (WHO) framework on chronic stress, burnout is not a personal flaw—it occurs when ongoing demands exceed recovery resources for too long. For solo mothers, this often looks like emotional numbness, irritability, or decision fatigue.\n\nPractical step: Lower non-essential standards for 48 hours, shrink your daily list to one essential item, and address basic physical anchors first (hydration, rest windows, lower sensory load).',
    sourceAttribution: 'WHO Stress & Coping Framework (Doing What Matters in Times of Stress)',
  },
  {
    id: 'core_guilt',
    topicAr: 'الشعور بالذنب',
    topicEn: 'Parental Guilt',
    titleAr: 'تفكيك "ذنب الأمومة" بمعايير واقعية',
    titleEn: 'Untangling Maternal Guilt with Realistic Standards',
    summaryAr: 'لماذا يتضخم الشعور بالذنب عند تربية الأبناء بمفردكِ وكيف تختبرينه موضوعياً.',
    summaryEn: 'Why guilt intensifies when parenting solo and how to test it against reality.',
    bodyAr:
      'يشير علم النفس المعرفي (CBT) إلى أن الذنب المزمن كثيراً ما ينتج عن مقارنة واقعكِ الفعلي بصورة مثالية تفترض توفر شخصين ووقت ومال غير محدودين. التمييز بين "الخطأ الحقيقي القابل للإصلاح" و"الذنب غير الواقعي لعدم كوني مثالية" يحمي طاقتكِ.\n\nاسألي نفسكِ: هل كنتُ لأحكم بهذه القسوة على أم أخرى تمر بالظروف نفسها؟',
    bodyEn:
      'Cognitive Behavioral Therapy (CBT) highlights that chronic guilt often comes from measuring your real capacity against an idealized standard built for two parents with unlimited time. Separating repairable mistakes from unrealistic perfectionism protects your energy.\n\nAsk yourself: would I judge another mother in my exact circumstances this harshly?',
    sourceAttribution: 'Beck Institute Cognitive Restructuring Principles & APA Parenting Resources',
  },
  {
    id: 'core_boundaries',
    topicAr: 'الحدود وتقدير الذات',
    topicEn: 'Boundaries & Self-Worth',
    titleAr: 'الحدود الصحية ليست قسوة، بل حفظ للطاقة',
    titleEn: 'Healthy Boundaries Are Energy Preservation, Not Harshness',
    summaryAr: 'مبادئ أساسية في وضع الحدود دون تبرير مطوّل أو صدام مستنزف.',
    summaryEn: 'Core principles for setting boundaries without over-explaining or exhausting conflict.',
    bodyAr:
      'الحد الواضح يصف ما ستفعلينه أنتِ لحماية وقتكِ أو سلامكِ، وليس محاولة لإجبار الآخرين على تغيير طباعهم. كلما كانت الجملة قصيرة وهادئة ودون تبرير زائد، قلّت فرص الجدال. تذكري أن انزعاج الطرف الآخر من حدّكِ لا يعني أن الحد خطأ.',
    bodyEn:
      'A clear boundary states what you will do to protect your time and peace, rather than trying to force others to change. Short, calm statements without excessive justification leave less room for manipulation. Someone else feeling displeased does not mean your boundary is wrong.',
    sourceAttribution: 'APA Assertiveness & Interpersonal Boundaries Guidelines',
  },
  {
    id: 'core_help',
    topicAr: 'التربية تحت الضغط وطلب المساعدة',
    topicEn: 'Parenting Under Pressure',
    titleAr: 'متى وكيف تطلبين المساعدة دون شعور بالعجز',
    titleEn: 'When and How to Ask for Help Without Shame',
    summaryAr: 'تحويل طلب المساعدة إلى طلب محدد وقابل للتنفيذ في محيطكِ أو عبر الجهات المختصة.',
    summaryEn: 'Turning help into concrete, specific requests or reaching professional support.',
    bodyAr:
      'الاعتماد على النفس لا يعني حمل كل شيء بصمت حتى الانهيار. الطلبات المحددة (مثل: استلام طفل من المدرسة يوم الثلاثاء، أو مشاركة ساعة تحضير وجبات) أسهل في الاستجابة من الطلبات العامة. وإذا استمر القلق أو الحزن أو صعوبة النوم لفترة تعيق حياتكِ، فالتواصل مع مختص صحة نفسية خطوة قوة ومسؤولية.',
    bodyEn:
      'Self-reliance does not mean carrying everything in silence until exhaustion. Specific, bounded requests (such as Tuesday school pickup) are far easier for others to fulfill than vague ones. If persistent anxiety, low mood, or sleep disruption interferes with daily life, reaching out to a licensed mental health professional is a responsible step.',
    sourceAttribution: 'WHO Mental Health & Psychosocial Support (MHPSS) Guidance',
  },
];

export const InnerSpaceModule: React.FC = () => {
  const { user, lang, innerSubTab, setInnerSubTab, setActiveView } = useApp();
  const [activeTab, setActiveTab] = useState<InnerTab>('mood');

  useEffect(() => {
    if (
      innerSubTab &&
      ['mood', 'brain_dump', 'hard_day', 'cbt', 'boundaries', 'journal', 'library'].includes(innerSubTab)
    ) {
      setActiveTab(innerSubTab as InnerTab);
      setInnerSubTab(null);
    }
  }, [innerSubTab, setInnerSubTab]);

  const tabs: { id: InnerTab; ar: string; en: string; icon: React.ReactNode }[] = [
    { id: 'mood', ar: 'أنا حاسة بإيه؟', en: 'How Do I Feel?', icon: <Heart className="w-4 h-4" /> },
    { id: 'brain_dump', ar: 'مخّي مش سكرتير شكاوى!', en: 'Brain Dump', icon: <Brain className="w-4 h-4" /> },
    { id: 'hard_day', ar: 'يوم صعب', en: 'Hard Day', icon: <LifeBuoy className="w-4 h-4" /> },
    { id: 'cbt', ar: 'محكمة الأفكار', en: 'Thought Court', icon: <Scale className="w-4 h-4" /> },
    { id: 'boundaries', ar: 'حدودي', en: 'Boundaries', icon: <Shield className="w-4 h-4" /> },
    { id: 'journal', ar: 'دفتر أنا', en: 'My Journal', icon: <Feather className="w-4 h-4" /> },
    { id: 'library', ar: 'مكتبة النفس', en: 'Library', icon: <BookOpen className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">{lang === 'ar' ? 'مساحة لنفسي' : 'My Inner Space'}</h1>
        <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4]">
          {lang === 'ar'
            ? 'أدوات عملية لفهم مشاعركِ، تخفيف العبء الذهني، وحماية حدودكِ بخصوصية تامة.'
            : 'Practical tools to process emotions, offload mental clutter, and protect your boundaries privately.'}
        </p>
      </div>

      {/* Horizontal Scrollable Sub-Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#633B52] text-white'
                  : 'bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] text-[#343139] dark:text-[#F8F3EF] hover:border-[#633B52]'
              }`}
            >
              {tab.icon}
              <span>{lang === 'ar' ? tab.ar : tab.en}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'mood' && user && <MoodTrackerPanel uid={user.uid} lang={lang} onSafetyTrigger={() => setActiveView('safety')} />}
      {activeTab === 'brain_dump' && user && <BrainDumpPanel uid={user.uid} lang={lang} />}
      {activeTab === 'hard_day' && <HardDayPanel lang={lang} onOpenSafety={() => setActiveView('safety')} />}
      {activeTab === 'cbt' && user && <ThoughtCourtPanel uid={user.uid} lang={lang} />}
      {activeTab === 'boundaries' && <BoundariesTrainerPanel lang={lang} />}
      {activeTab === 'journal' && user && <PersonalJournalPanel uid={user.uid} lang={lang} onSafetyTrigger={() => setActiveView('safety')} />}
      {activeTab === 'library' && <PsychoLibraryPanel lang={lang} />}
    </div>
  );
};

// 1. Mood Tracker Panel
const MoodTrackerPanel: React.FC<{ uid: string; lang: 'ar' | 'en'; onSafetyTrigger: () => void }> = ({
  uid,
  lang,
  onSafetyTrigger,
}) => {
  const { notifyError, notifySuccess } = useApp();
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [emotion, setEmotion] = useState('tired');
  const [customEmotion, setCustomEmotion] = useState('');
  const [intensity, setIntensity] = useState(5);
  const [trigger, setTrigger] = useState('');
  const [needNow, setNeedNow] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [safetyAlert, setSafetyAlert] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'users', uid, 'moods'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => setMoods(snap.docs.map((d) => ({ id: d.id, ...d.data() } as MoodEntry))),
      (err) => {
        reportFirestoreError(err, OperationType.LIST, `users/${uid}/moods`);
        notifyError(err, 'تعذر تحميل سجل المشاعر حالياً.', 'Could not load mood history.');
      }
    );
  }, [uid, notifyError]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const chosenEmotion = customEmotion.trim() || emotion;
    const combined = `${chosenEmotion} ${trigger} ${needNow} ${note}`;
    if (hasSafetyRiskSignal(combined)) {
      setSafetyAlert(true);
    }
    setSaving(true);
    try {
      await addDoc(collection(db, 'users', uid, 'moods'), {
        userId: uid,
        emotion: chosenEmotion.slice(0, 80),
        intensity,
        trigger: trigger.trim().slice(0, 500),
        needNow: needNow.trim().slice(0, 500),
        note: note.trim().slice(0, 1000),
        createdAt: serverTimestamp(),
      });
      setCustomEmotion('');
      setTrigger('');
      setNeedNow('');
      setNote('');
      notifySuccess('تم تسجيل حالتكِ الشعورية.', 'Check-in saved.');
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, `users/${uid}/moods`);
      notifyError(err, 'تعذر حفظ تسجيل الشعور حالياً.', 'Could not save check-in.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId === id) return;
    setDeletingId(id);
    try {
      await deleteDoc(doc(db, 'users', uid, 'moods', id));
      notifySuccess('تم حذف التسجيل.', 'Entry removed.');
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `users/${uid}/moods/${id}`);
      notifyError(err, 'تعذر حذف التسجيل حالياً.', 'Could not delete entry.');
    } finally {
      setDeletingId(null);
    }
  };

  const emotionLabel = (val: string) => {
    const found = EMOTION_OPTIONS.find((e) => e.id === val);
    return found ? (lang === 'ar' ? found.ar : found.en) : val;
  };

  const recent10 = useMemo(() => moods.slice(0, 10).reverse(), [moods]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleSave}
        className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-5"
      >
        <h2 className="text-lg font-bold">
          {lang === 'ar' ? 'تسجيل الحالة الشعورية الآن' : 'Record How You Feel'}
        </h2>

        {safetyAlert && (
          <div className="p-4 rounded-2xl bg-[#B91C1C]/10 border border-[#B91C1C]/30 space-y-2">
            <p className="text-xs font-semibold text-[#B91C1C]">
              {lang === 'ar'
                ? 'لاحظنا إشارات ألم شديد فيما كتبتِ. لستِ مضطرة لحمل هذا وحدكِ.'
                : 'We noticed signs of heavy distress. Please consider reaching human support right away.'}
            </p>
            <button
              type="button"
              onClick={onSafetyTrigger}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold"
            >
              {lang === 'ar' ? 'فتح صفحة المساعدة العاجلة' : 'Open Urgent Help'}
            </button>
          </div>
        )}

        <div className="space-y-2">
          <label className="text-xs font-semibold text-[#6E6670] dark:text-[#C8BAC4]">
            {lang === 'ar' ? 'اختاري الشعور الأقرب الآن' : 'Select closest feeling'}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {EMOTION_OPTIONS.map((opt) => (
              <button
                type="button"
                key={opt.id}
                onClick={() => {
                  setEmotion(opt.id);
                  setCustomEmotion('');
                }}
                className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                  emotion === opt.id && !customEmotion
                    ? 'bg-[#633B52] text-white'
                    : 'bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B]'
                }`}
              >
                {lang === 'ar' ? opt.ar : opt.en}
              </button>
            ))}
          </div>
          <input
            type="text"
            maxLength={80}
            value={customEmotion}
            onChange={(e) => setCustomEmotion(e.target.value)}
            placeholder={lang === 'ar' ? 'أو اكتبي شعوركِ بكلماتكِ...' : 'Or write your emotion in your own words...'}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>{lang === 'ar' ? 'شدة الشعور' : 'Intensity'}</span>
            <span className="font-mono-nums text-[#633B52] dark:text-[#EAD8DC]">{intensity} / 10</span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            value={intensity}
            onChange={(e) => setIntensity(Number(e.target.value))}
            className="w-full accent-[#633B52]"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-[#6E6670] dark:text-[#C8BAC4]">
            {lang === 'ar' ? 'ما الذي حدث قبل هذا الشعور؟' : 'What happened right before this feeling?'}
          </label>
          <input
            type="text"
            maxLength={500}
            value={trigger}
            onChange={(e) => setTrigger(e.target.value)}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-[#6E6670] dark:text-[#C8BAC4]">
            {lang === 'ar' ? 'ماذا أحتاج الآن؟' : 'What do I need right now?'}
          </label>
          <input
            type="text"
            maxLength={500}
            value={needNow}
            onChange={(e) => setNeedNow(e.target.value)}
            placeholder={lang === 'ar' ? 'مثلاً: كوب ماء، 10 دقائق هدوء، تأجيل مهمة...' : 'e.g. 10 quiet minutes, water, postpone one task...'}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-[#6E6670] dark:text-[#C8BAC4]">
            {lang === 'ar' ? 'ملاحظة إضافية (اختياري)' : 'Optional note'}
          </label>
          <textarea
            rows={2}
            maxLength={1000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full p-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[44px] rounded-xl bg-[#633B52] hover:bg-[#533044] text-white text-sm font-semibold transition-colors"
        >
          {saving
            ? lang === 'ar'
              ? 'جاري الحفظ...'
              : 'Saving...'
            : lang === 'ar'
            ? 'تسجيل الشعور'
            : 'Save Check-In'}
        </button>
      </form>

      {/* Visual History & Chart */}
      <div className="lg:col-span-6 space-y-6">
        <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold">
            {lang === 'ar' ? 'تتبع شدة المشاعر بمرور الوقت' : 'Emotional Intensity Over Time'}
          </h3>
          {recent10.length === 0 ? (
            <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4] py-6">
              {lang === 'ar'
                ? 'سيظهر هنا الرسم البصري لمشاعركِ فور تسجيل أول حالة.'
                : 'A visual timeline will appear here once you log your first check-in.'}
            </p>
          ) : (
            <div className="flex items-end gap-2 h-36 pt-4 border-b border-[#EAD8DC] dark:border-[#3A323B] pb-2">
              {recent10.map((entry) => (
                <div key={entry.id} className="flex-1 flex flex-col items-center justify-end h-full gap-1.5">
                  <span className="text-[10px] font-mono-nums text-[#6E6670]">{entry.intensity}</span>
                  <div
                    className="w-full max-w-[28px] rounded-t-lg bg-[#633B52]/80 dark:bg-[#EAD8DC]/80 transition-all"
                    style={{ height: `${Math.max(12, entry.intensity * 10)}%` }}
                    title={`${emotionLabel(entry.emotion)} (${entry.intensity}/10)`}
                  />
                  <span className="text-[10px] text-[#6E6670] truncate max-w-[48px]">
                    {emotionLabel(entry.emotion)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold">
            {lang === 'ar' ? 'السجل الشعوري الخاص بكِ' : 'Your Emotion Log'}
          </h3>
          {moods.length === 0 ? (
            <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
              {lang === 'ar' ? 'لا توجد سجلات بعد.' : 'No entries recorded yet.'}
            </p>
          ) : (
            <div className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B] max-h-[340px] overflow-y-auto">
              {moods.map((m) => (
                <div key={m.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <span>{emotionLabel(m.emotion)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-xs font-mono-nums text-[#633B52] dark:text-[#EAD8DC]">
                        {m.intensity}/10
                      </span>
                    </div>
                    {m.trigger && (
                      <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
                        {lang === 'ar' ? 'قبلها:' : 'Before:'} {m.trigger}
                      </p>
                    )}
                    {m.needNow && (
                      <p className="text-xs text-[#633B52] dark:text-[#EAD8DC]">
                        {lang === 'ar' ? 'الاحتياج:' : 'Need:'} {m.needNow}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => handleDelete(m.id)}
                    aria-label="Delete"
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#6E6670] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// 2. Brain Dump ("مخّي مش سكرتير شكاوى!")
const BrainDumpPanel: React.FC<{ uid: string; lang: 'ar' | 'en' }> = ({ uid, lang }) => {
  const { getIdToken, profile, privatePrefs, updatePrivatePrefs, notifyError, notifySuccess } = useApp();
  const [items, setItems] = useState<BrainDumpItem[]>([]);
  const [text, setText] = useState('');
  const [bucket, setBucket] = useState<BrainDumpBucket>('today');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [aiRawText, setAiRawText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const aiConsented = Boolean(privatePrefs?.aiConsentAccepted);

  useEffect(() => {
    const q = query(collection(db, 'users', uid, 'brain_dumps'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() } as BrainDumpItem))),
      (err) => {
        reportFirestoreError(err, OperationType.LIST, `users/${uid}/brain_dumps`);
        notifyError(err, 'تعذر تحميل قائمة التفريغ الذهني حالياً.', 'Could not load brain dump items.');
      }
    );
  }, [uid, notifyError]);

  const addItem = async (itemText: string, targetBucket: BrainDumpBucket): Promise<boolean> => {
    if (!itemText.trim()) return false;
    try {
      await addDoc(collection(db, 'users', uid, 'brain_dumps'), {
        userId: uid,
        text: itemText.trim().slice(0, 500),
        bucket: targetBucket,
        convertedToTask: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return true;
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, `users/${uid}/brain_dumps`);
      notifyError(err, 'تعذر حفظ الفكرة حالياً.', 'Could not save item.');
      return false;
    }
  };

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || saving) return;
    setSaving(true);
    try {
      const ok = await addItem(text, bucket);
      if (ok) {
        setText('');
      }
    } finally {
      setSaving(false);
    }
  };

  const moveBucket = async (item: BrainDumpItem, newBucket: BrainDumpBucket) => {
    if (busyId === item.id) return;
    setBusyId(item.id);
    try {
      await updateDoc(doc(db, 'users', uid, 'brain_dumps', item.id), {
        bucket: newBucket,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `users/${uid}/brain_dumps/${item.id}`);
      notifyError(err, 'تعذر نقل العنصر حالياً.', 'Could not move item.');
    } finally {
      setBusyId(null);
    }
  };

  const convertToTask = async (item: BrainDumpItem) => {
    if (busyId === item.id) return;
    setBusyId(item.id);
    try {
      await addDoc(collection(db, 'users', uid, 'tasks'), {
        userId: uid,
        title: item.text.slice(0, 240),
        dueDate: new Date().toISOString().slice(0, 10),
        priority: item.bucket === 'today' ? 'essential' : 'normal',
        category: 'personal',
        completed: false,
        notes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'users', uid, 'brain_dumps', item.id), {
        convertedToTask: true,
        updatedAt: serverTimestamp(),
      });
      notifySuccess('تم تحويل العنصر إلى مهمة في مخططكِ.', 'Converted to planner task.');
    } catch (err) {
      reportFirestoreError(err, OperationType.WRITE, `users/${uid}/tasks`);
      notifyError(err, 'تعذر التحويل لمهمة حالياً.', 'Could not convert item to task.');
    } finally {
      setBusyId(null);
    }
  };

  const removeItem = async (id: string) => {
    if (busyId === id) return;
    setBusyId(id);
    try {
      await deleteDoc(doc(db, 'users', uid, 'brain_dumps', id));
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `users/${uid}/brain_dumps/${id}`);
      notifyError(err, 'تعذر حذف العنصر حالياً.', 'Could not remove item.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAiTriage = async () => {
    if (!aiRawText.trim() || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    setAiNote(null);
    try {
      const token = await getIdToken();
      const resp = await fetch('/api/companion/brain-triage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          text: aiRawText,
          energy: profile?.dailyEnergy || 'medium',
          lang,
        }),
      });
      const data = (await resp.json()) as {
        error?: string;
        safetyFlag?: boolean;
        today?: string[];
        later?: string[];
        help?: string[];
        drop?: string[];
        gentleNote?: string;
      };
      if (!resp.ok) {
        setAiError(data.error || formatUserFriendlyError(new Error('Request failed'), lang));
        return;
      }
      if (data.gentleNote) setAiNote(data.gentleNote);
      for (const s of data.today || []) await addItem(s, 'today');
      for (const s of data.later || []) await addItem(s, 'later');
      for (const s of data.help || []) await addItem(s, 'help');
      for (const s of data.drop || []) await addItem(s, 'drop');
      if (!data.safetyFlag) setAiRawText('');
    } catch (err) {
      setAiError(formatUserFriendlyError(err, lang));
    } finally {
      setAiLoading(false);
    }
  };

  const buckets: { id: BrainDumpBucket; ar: string; en: string }[] = [
    { id: 'today', ar: 'ما يجب أن أفعله اليوم', en: 'Must Do Today' },
    { id: 'later', ar: 'ما يمكن تأجيله', en: 'Can Wait / Later' },
    { id: 'help', ar: 'ما يحتاج إلى مساعدة', en: 'Needs Help' },
    { id: 'drop', ar: 'ما يمكن الاستغناء عنه', en: 'Can Let Go' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleManualAdd}
          className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold">
            {lang === 'ar' ? 'أفرغي فكرة أو عبئاً واحداً' : 'Add a Single Thought or Task'}
          </h2>
          <input
            type="text"
            required
            maxLength={500}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={lang === 'ar' ? 'اكتبي ما يشغل بالكِ الآن...' : 'Write what is weighing on your mind...'}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            {buckets.map((b) => (
              <button
                type="button"
                key={b.id}
                onClick={() => setBucket(b.id)}
                className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                  bucket === b.id
                    ? 'bg-[#633B52] text-white'
                    : 'bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B]'
                }`}
              >
                {lang === 'ar' ? b.ar : b.en}
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-sm font-semibold"
          >
            {saving
              ? lang === 'ar'
                ? 'جاري الإضافة...'
                : 'Adding...'
              : lang === 'ar'
              ? 'إضافة للتفريغ'
              : 'Add to Dump'}
          </button>
        </form>

        <div className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#633B52]" />
            <h2 className="text-base font-bold">
              {lang === 'ar' ? 'فرز فوري بالمساعد الذكي' : 'Smart Triage for Overwhelmed Paragraphs'}
            </h2>
          </div>
          {!aiConsented ? (
            <div className="p-4 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] space-y-3">
              <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
                {lang === 'ar'
                  ? 'يتطلب الفرز التلقائي موافقتكِ الاختيارية على إرسال النص الذي تكتبينه هنا فقط للمعالجة بالذكاء الاصطناعي. التفريغ اليدوي يعمل دائماً بدونها.'
                  : 'Automatic sorting requires your optional consent to process only the text you enter here. Manual sorting always works without it.'}
              </p>
              <button
                type="button"
                onClick={() => updatePrivatePrefs({ aiConsentAccepted: true })}
                className="min-h-[38px] px-4 rounded-xl bg-[#633B52] text-white text-xs font-semibold"
              >
                {lang === 'ar' ? 'تفعيل الفرز الذكي' : 'Enable AI Triage'}
              </button>
            </div>
          ) : (
            <>
              <textarea
                rows={3}
                maxLength={3000}
                value={aiRawText}
                onChange={(e) => setAiRawText(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'اكتبي كل ما يدور في رأسكِ دفعة واحدة وسنساعدكِ في تقسيمه إلى اليوم / التأجيل / المساعدة / الاستغناء...'
                    : 'Paste everything swirling in your head and sort it into Today / Later / Help / Drop...'
                }
                className="w-full p-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
              />
              {aiError && <p className="text-xs text-[#B91C1C]">{aiError}</p>}
              {aiNote && <p className="text-xs text-[#633B52] dark:text-[#EAD8DC] leading-relaxed">{aiNote}</p>}
              <button
                type="button"
                disabled={aiLoading || !aiRawText.trim()}
                onClick={handleAiTriage}
                className="w-full min-h-[44px] rounded-xl border border-[#633B52] text-[#633B52] dark:text-[#EAD8DC] hover:bg-[#633B52]/10 disabled:opacity-50 text-sm font-semibold"
              >
                {aiLoading
                  ? lang === 'ar'
                    ? 'جاري الفرز...'
                    : 'Sorting...'
                  : lang === 'ar'
                  ? 'تقسيم الأفكار تلقائياً'
                  : 'Sort Automatically'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* 4 Triage Buckets */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {buckets.map((b) => {
          const list = items.filter((i) => i.bucket === b.id);
          return (
            <div
              key={b.id}
              className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">{lang === 'ar' ? b.ar : b.en}</h3>
                <span className="text-xs font-mono-nums text-[#6E6670]">{list.length}</span>
              </div>
              {list.length === 0 ? (
                <p className="text-xs text-[#6E6670] py-3">
                  {lang === 'ar' ? 'فارغ حالياً' : 'Empty'}
                </p>
              ) : (
                <div className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B]">
                  {list.map((item) => (
                    <div key={item.id} className="py-3 space-y-2">
                      <p className="text-sm leading-relaxed">{item.text}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        {!item.convertedToTask ? (
                          <button
                            onClick={() => convertToTask(item)}
                            className="px-2.5 py-1 rounded-lg bg-[#633B52]/10 text-[#633B52] dark:text-[#EAD8DC] text-xs font-medium"
                          >
                            {lang === 'ar' ? 'تحويل لمهمة فعلية' : 'Convert to Task'}
                          </button>
                        ) : (
                          <span className="text-xs text-[#633B52] inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {lang === 'ar' ? 'أُضيفت للمهام' : 'Added to Planner'}
                          </span>
                        )}
                        <select
                          value={item.bucket}
                          onChange={(e) => moveBucket(item, e.target.value as BrainDumpBucket)}
                          className="px-2 py-1 rounded-lg bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
                        >
                          {buckets.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {lang === 'ar' ? opt.ar : opt.en}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="text-xs text-[#6E6670] hover:text-[#B91C1C] ms-auto"
                        >
                          {lang === 'ar' ? 'حذف' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// 3. Hard Day Interactive Flow ("يوم صعب")
const HardDayPanel: React.FC<{ lang: 'ar' | 'en'; onOpenSafety: () => void }> = ({
  lang,
  onOpenSafety,
}) => {
  const [cannotCarry, setCannotCarry] = useState<string[]>([]);
  const [bareMinimum, setBareMinimum] = useState('');
  const [tinyStep, setTinyStep] = useState('');
  const [releasedExpectations, setReleasedExpectations] = useState<string[]>([]);

  // Grounding & Breathing regulation widget
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathPhaseIdx, setBreathPhaseIdx] = useState(0);
  const [breathSecLeft, setBreathSecLeft] = useState(4);
  const [groundingDone, setGroundingDone] = useState<string[]>([]);

  const breathPhases = useMemo(
    () => [
      { secs: 4, ar: 'شهيق هادئ من الأنف (4 ثوانٍ)', en: 'Calm inhale through nose (4s)' },
      { secs: 4, ar: 'ثبات لطيف (4 ثوانٍ)', en: 'Gentle hold (4s)' },
      { secs: 6, ar: 'زفير بطيء من الفم (6 ثوانٍ)', en: 'Slow exhale through mouth (6s)' },
    ],
    []
  );

  useEffect(() => {
    if (!breathingActive) return;
    const timer = window.setInterval(() => {
      setBreathSecLeft((prev) => {
        if (prev > 1) return prev - 1;
        setBreathPhaseIdx((idx) => {
          const nextIdx = (idx + 1) % breathPhases.length;
          setBreathSecLeft(breathPhases[nextIdx].secs);
          return nextIdx;
        });
        return 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [breathingActive, breathPhases]);

  const groundingSteps = [
    { id: 'see', ar: '5 أشياء هادئة تَرينها حولكِ الآن', en: '5 things you can see around you' },
    { id: 'touch', ar: '4 أشياء تلمسينها (الكرسي، القماش، الأرض)', en: '4 physical surfaces you can feel' },
    { id: 'hear', ar: '3 أصوات تسمعينها في المكان', en: '3 sounds you can hear right now' },
    { id: 'smell', ar: '2 روائح أو نفس هواء نقي', en: '2 scents or fresh air breaths' },
    { id: 'anchor', ar: '1 جملة حقيقية: "أنا في هذه اللحظة وأتنفس بأمان"', en: '1 grounding truth: "Right now I am breathing safely"' },
  ];

  const loadChoices = [
    { id: 'cooking', ar: 'طبخ وجبة معقدة', en: 'Complex cooking' },
    { id: 'cleaning', ar: 'ترتيب البيت بالكامل', en: 'Full house cleaning' },
    { id: 'social', ar: 'الرد على كل الرسائل والمكالمات', en: 'Replying to every message' },
    { id: 'errands', ar: 'مشاوير غير عاجلة', en: 'Non-urgent errands' },
    { id: 'decisions', ar: 'اتخاذ قرارات مصيرية اليوم', en: 'Major life decisions today' },
  ];

  const minimumChoices = [
    { id: 'feed', ar: 'وجبة بسيطة للجميع + ماء كافٍ', en: 'Simple food for everyone + enough water' },
    { id: 'meds', ar: 'الالتزامات الصحية / المدرسية الأساسية فقط', en: 'Essential health/school basics only' },
    { id: 'safety', ar: 'الحفاظ على هدوء آمن في البيت دون مثالية', en: 'Keep home calm and safe without perfection' },
  ];

  const tinySteps = [
    { id: 'water', ar: 'شرب كوب ماء الآن والجلوس 3 دقائق', en: 'Drink a glass of water and sit for 3 minutes' },
    { id: 'wash', ar: 'غسل الوجه بماء فاتر وتخفيف الإضاءة', en: 'Rinse face with cool water and dim harsh lights' },
    { id: 'text', ar: 'إرسال رسالة قصيرة لجهة موثوقة أو تأجيل موعد واحد', en: 'Send one message postponing a non-essential obligation' },
  ];

  const toggleArr = (arr: string[], setArr: (v: string[]) => void, id: string) => {
    setArr(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  };

  return (
    <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 lg:p-8 space-y-8">
      <div className="space-y-2 max-w-2xl">
        <h2 className="text-xl font-bold">
          {lang === 'ar' ? 'خطة إنقاذ يوم منخفض الطاقة' : 'Low-Capacity Day Survival Plan'}
        </h2>
        <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
          {lang === 'ar'
            ? 'عندما تنفد الطاقة، الهدف ليس الإنجاز المثالي بل تقليل الاحتكاك وحماية سلامكِ وسلامة الأبناء.'
            : 'When energy runs out, the goal is not achievement—it is reducing friction and protecting safety and calm.'}
        </p>
      </div>

      {/* Step 1 */}
      <div className="space-y-3">
        <p className="text-sm font-bold">
          {lang === 'ar' ? '1. ما الذي لا تستطيعين تحمّله اليوم؟ (ضعي إشارة لإسقاطه دون ذنب)' : '1. What can you NOT carry today? (Select to drop without guilt)'}
        </p>
        <div className="flex flex-wrap gap-2">
          {loadChoices.map((c) => {
            const selected = cannotCarry.includes(c.id);
            return (
              <button
                key={c.id}
                onClick={() => toggleArr(cannotCarry, setCannotCarry, c.id)}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-medium border transition-colors ${
                  selected
                    ? 'bg-[#633B52] text-white border-[#633B52]'
                    : 'bg-[#F8F3EF] dark:bg-[#19161A] border-[#EAD8DC] dark:border-[#3A323B]'
                }`}
              >
                {lang === 'ar' ? c.ar : c.en}
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2 */}
      <div className="space-y-3">
        <p className="text-sm font-bold">
          {lang === 'ar' ? '2. اختاري الحد الأدنى الذي يكفي لإنقاذ اليوم' : '2. Pick the bare minimum that saves today'}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {minimumChoices.map((m) => (
            <button
              key={m.id}
              onClick={() => setBareMinimum(m.id)}
              className={`min-h-[54px] p-4 rounded-2xl text-xs font-medium text-start border transition-colors ${
                bareMinimum === m.id
                  ? 'bg-[#633B52]/10 border-[#633B52] text-[#633B52] dark:text-[#EAD8DC]'
                  : 'bg-[#F8F3EF] dark:bg-[#19161A] border-[#EAD8DC] dark:border-[#3A323B]'
              }`}
            >
              {lang === 'ar' ? m.ar : m.en}
            </button>
          ))}
        </div>
      </div>

      {/* Step 3 */}
      <div className="space-y-3">
        <p className="text-sm font-bold">
          {lang === 'ar' ? '3. تقليل الضغط الناتج عن التوقعات' : '3. Release unrealistic expectations today'}
        </p>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'screen', ar: 'زيادة وقت الشاشة قليلاً لأرتاح', en: 'A little extra screen time so I can rest' },
            { id: 'mess', ar: 'بقاء بعض الفوضى حتى الغد', en: 'Leaving minor clutter until tomorrow' },
            { id: 'simple_meal', ar: 'عشاء خفيف جاهز أو سندويتشات', en: 'Simple sandwiches or cold dinner' },
          ].map((item) => {
            const active = releasedExpectations.includes(item.id);
            return (
              <button
                key={item.id}
                onClick={() => toggleArr(releasedExpectations, setReleasedExpectations, item.id)}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-medium border ${
                  active
                    ? 'bg-[#633B52]/10 border-[#633B52] text-[#633B52] dark:text-[#EAD8DC]'
                    : 'bg-[#F8F3EF] dark:bg-[#19161A] border-[#EAD8DC] dark:border-[#3A323B]'
                }`}
              >
                {lang === 'ar' ? item.ar : item.en}
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 4 */}
      <div className="space-y-3">
        <p className="text-sm font-bold">
          {lang === 'ar' ? '4. خطوة صغيرة واحدة خلال الـ 10 دقائق القادمة' : '4. One tiny step for the next 10 minutes'}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {tinySteps.map((s) => (
            <button
              key={s.id}
              onClick={() => setTinyStep(s.id)}
              className={`min-h-[54px] p-4 rounded-2xl text-xs font-medium text-start border transition-colors ${
                tinyStep === s.id
                  ? 'bg-[#633B52] text-white border-[#633B52]'
                  : 'bg-[#F8F3EF] dark:bg-[#19161A] border-[#EAD8DC] dark:border-[#3A323B]'
              }`}
            >
              {lang === 'ar' ? s.ar : s.en}
            </button>
          ))}
        </div>
      </div>

      {/* Breathing & Grounding Immediate Regulation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        <div className="p-5 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#633B52] dark:text-[#EAD8DC]">
              {lang === 'ar' ? 'تمرين تنفس فوري (4-4-6)' : 'Immediate Breathing Pacer (4-4-6)'}
            </h3>
            <button
              type="button"
              onClick={() => {
                if (breathingActive) {
                  setBreathingActive(false);
                } else {
                  setBreathPhaseIdx(0);
                  setBreathSecLeft(breathPhases[0].secs);
                  setBreathingActive(true);
                }
              }}
              className="min-h-[34px] px-3.5 rounded-xl bg-[#633B52] text-white text-xs font-semibold"
            >
              {breathingActive ? (lang === 'ar' ? 'إيقاف' : 'Stop') : lang === 'ar' ? 'ابدئي دقيقة تهدئة' : 'Start 1-Min Calm'}
            </button>
          </div>
          {breathingActive ? (
            <div className="p-4 rounded-xl bg-white dark:bg-[#231E24] border border-[#633B52]/30 text-center space-y-1">
              <p className="text-2xl font-bold font-mono-nums text-[#633B52] dark:text-[#EAD8DC]">
                {breathSecLeft}s
              </p>
              <p className="text-xs font-semibold">
                {lang === 'ar' ? breathPhases[breathPhaseIdx].ar : breathPhases[breathPhaseIdx].en}
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
              {lang === 'ar'
                ? 'إيقاع زفير أطول من الشهيق يهدّئ تسارع القلب والتوتر خلال دقيقتين.'
                : 'A longer exhale signals your nervous system to downshift within two minutes.'}
            </p>
          )}
        </div>

        <div className="p-5 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] space-y-2.5">
          <h3 className="text-sm font-bold text-[#633B52] dark:text-[#EAD8DC]">
            {lang === 'ar' ? 'تمرين التثبيت الحسي (5-4-3-2-1)' : '5-4-3-2-1 Sensory Grounding'}
          </h3>
          <div className="space-y-1.5">
            {groundingSteps.map((step) => {
              const checked = groundingDone.includes(step.id);
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => toggleArr(groundingDone, setGroundingDone, step.id)}
                  className={`w-full text-start px-3 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-2 ${
                    checked
                      ? 'bg-[#879783]/20 text-[#343139] dark:text-[#F8F3EF] line-through'
                      : 'bg-white dark:bg-[#231E24]'
                  }`}
                >
                  <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${checked ? 'text-[#879783]' : 'text-[#6E6670]/40'}`} />
                  <span>{lang === 'ar' ? step.ar : step.en}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-[#EAD8DC] dark:border-[#3A323B] flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
          {lang === 'ar'
            ? 'إذا شعرتِ أن الأمر يتجاوز طاقتكِ أو هناك خطر، لا تترددي في طلب دعم مباشر.'
            : 'If today feels unsafe or beyond what you can hold alone, direct support is available.'}
        </p>
        <button
          onClick={onOpenSafety}
          className="min-h-[42px] px-4 py-2 rounded-xl border border-[#C9826B]/40 text-[#C9826B] text-xs font-semibold hover:bg-[#C9826B]/10"
        >
          {lang === 'ar' ? 'موارد المساعدة العاجلة' : 'Urgent Help Resources'}
        </button>
      </div>
    </div>
  );
};

// 4. Thought Court (CBT)
const ThoughtCourtPanel: React.FC<{ uid: string; lang: 'ar' | 'en' }> = ({ uid, lang }) => {
  const { notifyError, notifySuccess } = useApp();
  const [records, setRecords] = useState<CbtRecord[]>([]);
  const [painfulThought, setPainfulThought] = useState('');
  const [evidenceFor, setEvidenceFor] = useState('');
  const [evidenceAgainst, setEvidenceAgainst] = useState('');
  const [distortion, setDistortion] = useState(DISTORTIONS[0].id);
  const [alternatives, setAlternatives] = useState('');
  const [balancedThought, setBalancedThought] = useState('');
  const [outcome, setOutcome] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'users', uid, 'cbt_records'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => setRecords(snap.docs.map((d) => ({ id: d.id, ...d.data() } as CbtRecord))),
      (err) => {
        reportFirestoreError(err, OperationType.LIST, `users/${uid}/cbt_records`);
        notifyError(err, 'تعذر تحميل سجلات محكمة الأفكار حالياً.', 'Could not load CBT records.');
      }
    );
  }, [uid, notifyError]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!painfulThought.trim() || !balancedThought.trim() || saving) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'users', uid, 'cbt_records'), {
        userId: uid,
        painfulThought: painfulThought.trim().slice(0, 1000),
        evidenceFor: evidenceFor.trim().slice(0, 1000),
        evidenceAgainst: evidenceAgainst.trim().slice(0, 1000),
        distortion,
        alternatives: alternatives.trim().slice(0, 1000),
        balancedThought: balancedThought.trim().slice(0, 1000),
        outcome: outcome.trim().slice(0, 500),
        createdAt: serverTimestamp(),
      });
      setPainfulThought('');
      setEvidenceFor('');
      setEvidenceAgainst('');
      setAlternatives('');
      setBalancedThought('');
      setOutcome('');
      notifySuccess('تم حفظ جلسة التوازن المعرفي.', 'Thought record saved.');
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, `users/${uid}/cbt_records`);
      notifyError(err, 'تعذر حفظ الجلسة حالياً.', 'Could not save thought record.');
    } finally {
      setSaving(false);
    }
  };

  const removeRecord = async (id: string) => {
    if (deletingId === id) return;
    setDeletingId(id);
    try {
      await deleteDoc(doc(db, 'users', uid, 'cbt_records', id));
      notifySuccess('تم حذف السجل.', 'Record deleted.');
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `users/${uid}/cbt_records/${id}`);
      notifyError(err, 'تعذر حذف السجل حالياً.', 'Could not delete record.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleSave}
        className="lg:col-span-7 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4"
      >
        <h2 className="text-lg font-bold">
          {lang === 'ar' ? 'محكمة الأفكار (إعادة التوازن المعرفي CBT)' : 'Thought Court (CBT Reframing)'}
        </h2>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold">
            {lang === 'ar' ? '1. الفكرة المؤلمة أو القاسية كما هي' : '1. The painful or harsh thought'}
          </label>
          <textarea
            required
            rows={2}
            maxLength={1000}
            value={painfulThought}
            onChange={(e) => setPainfulThought(e.target.value)}
            placeholder={lang === 'ar' ? 'مثلاً: أنا أقصّر في كل شيء ولا أصلح للنجاح' : 'e.g. I am failing at everything'}
            className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">
              {lang === 'ar' ? '2. ما الأدلة التي تدعمها؟' : '2. Evidence supporting it'}
            </label>
            <textarea
              rows={2}
              maxLength={1000}
              value={evidenceFor}
              onChange={(e) => setEvidenceFor(e.target.value)}
              className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">
              {lang === 'ar' ? '3. ما الأدلة ضدها؟ (الواقع الفعلي)' : '3. Evidence against it (Objective facts)'}
            </label>
            <textarea
              rows={2}
              maxLength={1000}
              value={evidenceAgainst}
              onChange={(e) => setEvidenceAgainst(e.target.value)}
              className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold">
            {lang === 'ar' ? '4. هل يوجد تعميم أو تشويه معرفي؟' : '4. Cognitive pattern / distortion'}
          </label>
          <select
            value={distortion}
            onChange={(e) => setDistortion(e.target.value)}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          >
            {DISTORTIONS.map((d) => (
              <option key={d.id} value={d.id}>
                {lang === 'ar' ? d.ar : d.en}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold">
            {lang === 'ar' ? '5. احتمالات وتفسيرات أخرى واقعية' : '5. Other realistic possibilities'}
          </label>
          <input
            type="text"
            maxLength={1000}
            value={alternatives}
            onChange={(e) => setAlternatives(e.target.value)}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold">
            {lang === 'ar' ? '6. صياغة فكرة أكثر توازناً وإنصافاً' : '6. Balanced, fair thought'}
          </label>
          <textarea
            required
            rows={2}
            maxLength={1000}
            value={balancedThought}
            onChange={(e) => setBalancedThought(e.target.value)}
            placeholder={lang === 'ar' ? 'مثلاً: أنا أتحمل مسؤولية كبيرة بمفردي، تعبي اليوم لا يلغي ما أنجزته طوال الأسبوع.' : 'e.g. Carrying everything solo is demanding; fatigue today does not erase my steady care.'}
            className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold">
            {lang === 'ar' ? '7. النتيجة بعد التوازن (كيف تغيّر شعوركِ؟)' : '7. Outcome after reframing'}
          </label>
          <input
            type="text"
            maxLength={500}
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[44px] rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-sm font-semibold"
        >
          {saving
            ? lang === 'ar'
              ? 'جاري الحفظ...'
              : 'Saving...'
            : lang === 'ar'
            ? 'حفظ جلسة المحكمة'
            : 'Save Thought Record'}
        </button>
      </form>

      <div className="lg:col-span-5 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
        <h3 className="text-base font-bold">
          {lang === 'ar' ? 'سجلات الأفكار المتوازنة' : 'Saved Balanced Thoughts'}
        </h3>
        {records.length === 0 ? (
          <p className="text-xs text-[#6E6670]">
            {lang === 'ar' ? 'لا توجد جلسات محفوظة بعد.' : 'No saved worksheets yet.'}
          </p>
        ) : (
          <div className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B] max-h-[540px] overflow-y-auto">
            {records.map((r) => (
              <div key={r.id} className="py-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs text-[#6E6670] line-through">{r.painfulThought}</p>
                  <button
                    onClick={() => removeRecord(r.id)}
                    className="text-[#6E6670] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm font-semibold text-[#633B52] dark:text-[#EAD8DC]">
                  {r.balancedThought}
                </p>
                {r.outcome && (
                  <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">{r.outcome}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// 5. Boundaries Interactive Trainer
const BoundariesTrainerPanel: React.FC<{ lang: 'ar' | 'en' }> = ({ lang }) => {
  const [selectedId, setSelectedId] = useState(BOUNDARY_SCENARIOS[0].id);
  const [chosenOptIdx, setChosenOptIdx] = useState<number | null>(null);
  const [customDraft, setCustomDraft] = useState('');

  const scenario = BOUNDARY_SCENARIOS.find((s) => s.id === selectedId) || BOUNDARY_SCENARIOS[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 space-y-2">
        {BOUNDARY_SCENARIOS.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              setSelectedId(s.id);
              setChosenOptIdx(null);
            }}
            className={`w-full min-h-[48px] px-4 py-3 rounded-2xl text-start text-xs font-semibold transition-colors ${
              s.id === selectedId
                ? 'bg-[#633B52] text-white'
                : 'bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B]'
            }`}
          >
            {lang === 'ar' ? s.domainAr : s.domainEn}
          </button>
        ))}
      </div>

      <div className="lg:col-span-8 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#633B52] dark:text-[#EAD8DC]">
            {lang === 'ar' ? scenario.domainAr : scenario.domainEn}
          </p>
          <h3 className="text-base font-bold leading-relaxed">
            {lang === 'ar' ? scenario.situationAr : scenario.situationEn}
          </h3>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-semibold text-[#6E6670]">
            {lang === 'ar'
              ? 'جرّبي أكثر من أسلوب للرد (لا يوجد رد واحد صحيح دائماً):'
              : 'Explore different response styles (there is no single mandatory answer):'}
          </p>
          <div className="grid grid-cols-1 gap-3">
            {scenario.options.map((opt, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setChosenOptIdx(idx);
                  setCustomDraft(lang === 'ar' ? opt.textAr : opt.textEn);
                }}
                className={`p-4 rounded-2xl text-start border transition-colors space-y-1.5 ${
                  chosenOptIdx === idx
                    ? 'border-[#633B52] bg-[#633B52]/5'
                    : 'border-[#EAD8DC] dark:border-[#3A323B] bg-[#F8F3EF] dark:bg-[#19161A]'
                }`}
              >
                <p className="text-xs font-bold text-[#633B52] dark:text-[#EAD8DC]">
                  {lang === 'ar' ? opt.toneAr : opt.toneEn}
                </p>
                <p className="text-sm">{lang === 'ar' ? opt.textAr : opt.textEn}</p>
                <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
                  {lang === 'ar' ? opt.noteAr : opt.noteEn}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-3 border-t border-[#EAD8DC] dark:border-[#3A323B]">
          <label className="text-xs font-semibold">
            {lang === 'ar' ? 'عدّلي الرد بصوتكِ الخاص للتدريب' : 'Customize the response in your own words'}
          </label>
          <textarea
            rows={3}
            value={customDraft}
            onChange={(e) => setCustomDraft(e.target.value)}
            placeholder={lang === 'ar' ? 'اكتبي صياغتكِ الخاصة هنا...' : 'Practice your own phrasing here...'}
            className="w-full p-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          />
        </div>
      </div>
    </div>
  );
};

// 6. Personal Journal ("دفتر أنا")
const PersonalJournalPanel: React.FC<{ uid: string; lang: 'ar' | 'en'; onSafetyTrigger: () => void }> = ({
  uid,
  lang,
  onSafetyTrigger,
}) => {
  const { notifyError, notifySuccess } = useApp();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [filterCat, setFilterCat] = useState<'all' | JournalCategory>('all');
  const [category, setCategory] = useState<JournalCategory>('journal');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [safetyHint, setSafetyHint] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const cats: { id: JournalCategory; ar: string; en: string }[] = [
    { id: 'journal', ar: 'يوميات', en: 'Daily Journal' },
    { id: 'thoughts', ar: 'أفكار', en: 'Thoughts' },
    { id: 'joy', ar: 'لحظات ممتعة', en: 'Joyful Moments' },
    { id: 'win', ar: 'إنجازات صغيرة', en: 'Small Wins' },
    { id: 'notes', ar: 'ملاحظات', en: 'Notes' },
    { id: 'goals', ar: 'أهداف شخصية', en: 'Personal Goals' },
  ];

  useEffect(() => {
    const q = query(collection(db, 'users', uid, 'journal_entries'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => setEntries(snap.docs.map((d) => ({ id: d.id, ...d.data() } as JournalEntry))),
      (err) => {
        reportFirestoreError(err, OperationType.LIST, `users/${uid}/journal_entries`);
        notifyError(err, 'تعذر تحميل صفحات الدفتر حالياً.', 'Could not load journal entries.');
      }
    );
  }, [uid, notifyError]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim() || saving) return;
    if (hasSafetyRiskSignal(`${title} ${content}`)) {
      setSafetyHint(true);
    }
    setSaving(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, 'users', uid, 'journal_entries', editingId), {
          category,
          title: title.trim().slice(0, 160),
          content: content.trim().slice(0, 5000),
          updatedAt: serverTimestamp(),
        });
        setEditingId(null);
        notifySuccess('تم تحديث الصفحة.', 'Entry updated.');
      } else {
        await addDoc(collection(db, 'users', uid, 'journal_entries'), {
          userId: uid,
          category,
          title: title.trim().slice(0, 160),
          content: content.trim().slice(0, 5000),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        notifySuccess('تم حفظ الصفحة في دفتركِ الخاص.', 'Entry saved to your journal.');
      }
      setTitle('');
      setContent('');
    } catch (err) {
      reportFirestoreError(err, OperationType.WRITE, `users/${uid}/journal_entries`);
      notifyError(err, 'تعذر حفظ الصفحة حالياً.', 'Could not save journal entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId === id) return;
    setDeletingId(id);
    try {
      await deleteDoc(doc(db, 'users', uid, 'journal_entries', id));
      notifySuccess('تم حذف الصفحة.', 'Entry deleted.');
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `users/${uid}/journal_entries/${id}`);
      notifyError(err, 'تعذر حذف الصفحة حالياً.', 'Could not delete journal entry.');
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = filterCat === 'all' ? entries : entries.filter((e) => e.category === filterCat);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleSave}
        className="lg:col-span-5 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4"
      >
        <div className="space-y-1">
          <h2 className="text-lg font-bold">{lang === 'ar' ? 'دفتر أنا (سري وخاص بكِ وحدكِ)' : 'My Private Journal'}</h2>
          <p className="text-xs text-[#6E6670]">
            {lang === 'ar' ? 'لا يُشارك محتوى هذا الدفتر مع أي مستخدم أو إدارة.' : 'Strictly private to your account—never shared.'}
          </p>
        </div>

        {safetyHint && (
          <div className="p-3 rounded-xl bg-[#B91C1C]/10 border border-[#B91C1C]/30 space-y-2">
            <p className="text-xs text-[#B91C1C] font-medium">
              {lang === 'ar'
                ? 'إذا كنتِ تمرين بألم شديد أو أفكار إيذاء للنفس، يمكنكِ فتح المساعدة العاجلة في أي وقت.'
                : 'If you are in severe distress, please access Urgent Help resources.'}
            </p>
            <button
              type="button"
              onClick={onSafetyTrigger}
              className="px-3 py-1.5 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold"
            >
              {lang === 'ar' ? 'المساعدة العاجلة' : 'Urgent Help'}
            </button>
          </div>
        )}

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as JournalCategory)}
          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
        >
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {lang === 'ar' ? c.ar : c.en}
            </option>
          ))}
        </select>

        <input
          type="text"
          required
          maxLength={160}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={lang === 'ar' ? 'عنوان الصفحة...' : 'Entry title...'}
          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
        />

        <textarea
          required
          rows={6}
          maxLength={5000}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={lang === 'ar' ? 'اكتبي بحرية تامة...' : 'Write freely...'}
          className="w-full p-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
        />

        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={saving}
            className="flex-1 min-h-[44px] rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-sm font-semibold"
          >
            {saving
              ? lang === 'ar'
                ? 'جاري الحفظ...'
                : 'Saving...'
              : editingId
              ? lang === 'ar'
                ? 'تحديث الصفحة'
                : 'Update Entry'
              : lang === 'ar'
              ? 'حفظ في الدفتر'
              : 'Save Entry'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setTitle('');
                setContent('');
              }}
              className="min-h-[44px] px-4 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
            >
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-7 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setFilterCat('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
              filterCat === 'all' ? 'bg-[#633B52] text-white' : 'bg-[#F8F3EF] dark:bg-[#19161A]'
            }`}
          >
            {lang === 'ar' ? 'الكل' : 'All'}
          </button>
          {cats.map((c) => (
            <button
              key={c.id}
              onClick={() => setFilterCat(c.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                filterCat === c.id ? 'bg-[#633B52] text-white' : 'bg-[#F8F3EF] dark:bg-[#19161A]'
              }`}
            >
              {lang === 'ar' ? c.ar : c.en}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <p className="text-xs text-[#6E6670] py-6">
            {lang === 'ar' ? 'لا توجد كتابات في هذا القسم بعد.' : 'No entries in this section yet.'}
          </p>
        ) : (
          <div className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B] max-h-[520px] overflow-y-auto">
            {filtered.map((entry) => {
              const catObj = cats.find((c) => c.id === entry.category);
              return (
                <div key={entry.id} className="py-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#6E6670]">
                        {catObj ? (lang === 'ar' ? catObj.ar : catObj.en) : entry.category}
                      </p>
                      <h3 className="text-sm font-bold">{entry.title}</h3>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => {
                          setEditingId(entry.id);
                          setCategory(entry.category);
                          setTitle(entry.title);
                          setContent(entry.content);
                        }}
                        className="text-xs text-[#633B52] dark:text-[#EAD8DC]"
                      >
                        {lang === 'ar' ? 'تعديل' : 'Edit'}
                      </button>
                      <button
                        onClick={() => handleDelete(entry.id)}
                        className="text-[#6E6670] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-[#343139] dark:text-[#EAD8DC] whitespace-pre-line leading-relaxed">
                    {entry.content}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

// 7. Psychoeducational Library ("مكتبة النفس")
const PsychoLibraryPanel: React.FC<{ lang: 'ar' | 'en' }> = ({ lang }) => {
  const [articles, setArticles] = useState<LibraryArticle[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [openId, setOpenId] = useState<string | null>(CORE_LIBRARY_TOPICS[0].id);

  useEffect(() => {
    const q = query(collection(db, 'library_articles'), where('isPublished', '==', true));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as LibraryArticle))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setArticles(list);
      },
      () => setArticles([])
    );
  }, []);

  const allItems = [
    ...articles.map((a) => ({
      id: a.id,
      topic: a.topic,
      title: lang === 'ar' ? a.titleAr : a.titleEn,
      summary: lang === 'ar' ? a.summaryAr : a.summaryEn,
      body: lang === 'ar' ? a.bodyAr : a.bodyEn,
      source: a.sourceAttribution,
    })),
    ...CORE_LIBRARY_TOPICS.map((c) => ({
      id: c.id,
      topic: lang === 'ar' ? c.topicAr : c.topicEn,
      title: lang === 'ar' ? c.titleAr : c.titleEn,
      summary: lang === 'ar' ? c.summaryAr : c.summaryEn,
      body: lang === 'ar' ? c.bodyAr : c.bodyEn,
      source: c.sourceAttribution,
    })),
  ];

  const topics = Array.from(new Set(allItems.map((i) => i.topic)));
  const filtered = selectedTopic === 'all' ? allItems : allItems.filter((i) => i.topic === selectedTopic);
  const current = filtered.find((i) => i.id === openId) || filtered[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setSelectedTopic('all')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium ${
            selectedTopic === 'all' ? 'bg-[#633B52] text-white' : 'bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B]'
          }`}
        >
          {lang === 'ar' ? 'جميع الموضوعات' : 'All Topics'}
        </button>
        {topics.map((t) => (
          <button
            key={t}
            onClick={() => setSelectedTopic(t)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium ${
              selectedTopic === t ? 'bg-[#633B52] text-white' : 'bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-3">
          {filtered.map((item) => (
            <button
              key={item.id}
              onClick={() => setOpenId(item.id)}
              className={`w-full p-4 rounded-2xl text-start border transition-colors space-y-1 ${
                current?.id === item.id
                  ? 'bg-[#633B52]/10 border-[#633B52]'
                  : 'bg-white dark:bg-[#231E24] border-[#EAD8DC] dark:border-[#3A323B]'
              }`}
            >
              <p className="text-xs text-[#6E6670]">{item.topic}</p>
              <h3 className="text-sm font-bold">{item.title}</h3>
              <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4] line-clamp-2">{item.summary}</p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 lg:p-8 space-y-4">
          {current ? (
            <>
              <div className="flex items-center gap-2 text-xs text-[#6E6670]">
                <span>{current.topic}</span>
                <span aria-hidden="true">·</span>
                <span>{current.source}</span>
              </div>
              <h2 className="text-xl font-bold">{current.title}</h2>
              <p className="text-sm leading-relaxed whitespace-pre-line text-[#343139] dark:text-[#EAD8DC]">
                {current.body}
              </p>
              <div className="pt-4 border-t border-[#EAD8DC] dark:border-[#3A323B] text-xs text-[#6E6670] flex items-center gap-1.5">
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar'
                    ? 'مادة تثقيفية مبنية على مراجع إرشادية عامة ولا تغني عن التقييم المتخصص.'
                    : 'Educational material grounded in established public clinical frameworks; not a substitute for professional care.'}
                </span>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
