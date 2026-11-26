import React, { useEffect, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Check, Info, Plus, ShieldAlert, Sparkles } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { OperationType, db, formatUserFriendlyError, reportFirestoreError } from '../lib/firebase';

type CompanionMode =
  | 'break_down'
  | 'draft_message'
  | 'boundaries'
  | 'weekly_plan'
  | 'explain_concept'
  | 'decision_clarity';

const MODES: { id: CompanionMode; ar: string; en: string; placeholderAr: string; placeholderEn: string }[] = [
  {
    id: 'break_down',
    ar: 'تفكيك مهمة أو مشكلة ثقيلة',
    en: 'Break Down a Problem / Task',
    placeholderAr: 'مثلاً: عندي مصاريف مدرسة وترتيب البيت ومراجعة طبيب هذا الأسبوع ولا أعرف من أين أبدأ...',
    placeholderEn: 'e.g. School paperwork, groceries, and a clinic visit are piling up this week...',
  },
  {
    id: 'draft_message',
    ar: 'صياغة رسالة صعبة',
    en: 'Draft a Difficult Message',
    placeholderAr: 'اشرحي لمن الرسالة وما الهدف منها (مثلاً: رفض طلب من قريبة بلطف، أو تذكير بموعد عمل)...',
    placeholderEn: 'Describe who the message is for and the boundary or point you want to convey...',
  },
  {
    id: 'boundaries',
    ar: 'التدرب على وضع الحدود',
    en: 'Practice Setting Boundaries',
    placeholderAr: 'صِفي الموقف الذي يضغط على حدودكِ وسنقترح أكثر من أسلوب للرد...',
    placeholderEn: 'Describe the situation straining your boundaries...',
  },
  {
    id: 'weekly_plan',
    ar: 'بناء خطة أسبوعية واقعية',
    en: 'Build a Realistic Weekly Plan',
    placeholderAr: 'اذكري التزاماتكِ الأساسية هذا الأسبوع وحجم طاقتكِ المتاح...',
    placeholderEn: 'List your key obligations this week and your realistic energy...',
  },
  {
    id: 'explain_concept',
    ar: 'توضيح مفهوم نفسي أو سلوكي',
    en: 'Explain a Psychological Concept',
    placeholderAr: 'مثلاً: ما هو الإرهاق المزمن، أو كيف يتشكل الشعور بالذنب المزمن؟',
    placeholderEn: 'e.g. Explain caregiver burnout or cognitive distortion clearly...',
  },
  {
    id: 'decision_clarity',
    ar: 'ترتيب التفكير لاتخاذ قرار',
    en: 'Think Through a Decision',
    placeholderAr: 'اذكري الخيارات المتاحة لكِ وما يقلقكِ في كل خيار...',
    placeholderEn: 'Share the options you are weighing and your real constraints...',
  },
];

export const SmartCompanionModule: React.FC = () => {
  const { user, profile, privatePrefs, updatePrivatePrefs, lang, getIdToken, setActiveView, notifyError, notifySuccess } = useApp();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [mode, setMode] = useState<CompanionMode>('break_down');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState('');
  const [suggestedTasks, setSuggestedTasks] = useState<string[]>([]);
  const [savedTasks, setSavedTasks] = useState<Record<number, boolean>>({});
  const [savingTaskIdx, setSavingTaskIdx] = useState<number | null>(null);
  const [enablingConsent, setEnablingConsent] = useState(false);
  const [safetyFlag, setSafetyFlag] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const aiConsented = Boolean(privatePrefs?.aiConsentAccepted);

  useEffect(() => {
    fetch('/api/companion/status')
      .then((r) => r.json())
      .then((d: { available?: boolean }) => setAvailable(Boolean(d.available)))
      .catch(() => setAvailable(false));
  }, []);

  const currentMode = MODES.find((m) => m.id === mode) || MODES[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || !aiConsented) return;
    setLoading(true);
    setErrorMsg(null);
    setSafetyFlag(false);
    setSavedTasks({});

    try {
      const token = await getIdToken();
      const resp = await fetch('/api/companion/assist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mode,
          prompt,
          energy: profile?.dailyEnergy || 'medium',
          lang,
        }),
      });
      const data = (await resp.json()) as {
        error?: string;
        safetyFlag?: boolean;
        reply?: string;
        suggestedTasks?: string[];
      };
      if (!resp.ok) {
        setErrorMsg(data.error || formatUserFriendlyError(new Error('Request failed'), lang));
        return;
      }
      setSafetyFlag(Boolean(data.safetyFlag));
      setReply(data.reply || '');
      setSuggestedTasks(data.suggestedTasks || []);
    } catch (err) {
      setErrorMsg(formatUserFriendlyError(err, lang));
    } finally {
      setLoading(false);
    }
  };

  const saveTaskToPlanner = async (idx: number, taskTitle: string) => {
    if (!user || savingTaskIdx === idx || savedTasks[idx]) return;
    setSavingTaskIdx(idx);
    try {
      await addDoc(collection(db, 'users', user.uid, 'tasks'), {
        userId: user.uid,
        title: taskTitle.slice(0, 240),
        dueDate: new Date().toISOString().slice(0, 10),
        priority: 'normal',
        category: 'personal',
        childId: '',
        completed: false,
        notes: lang === 'ar' ? 'مقترحة عبر المساعد العملي' : 'Added via Smart Companion',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSavedTasks((prev) => ({ ...prev, [idx]: true }));
      notifySuccess('أُضيفت المهمة إلى مخططكِ اليومي.', 'Task added to your Daily Planner.');
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, `users/${user.uid}/tasks`);
      notifyError(err, 'تعذر إضافة المهمة حالياً.', 'Could not save task to planner.');
    } finally {
      setSavingTaskIdx(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">{lang === 'ar' ? 'المساعد العملي الذكي' : 'My Smart Companion'}</h1>
        <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4]">
          {lang === 'ar'
            ? 'واجهة عملية لتحويل التشتت إلى خطوات واضحة ومهام قابلة للحفظ أو مسودات رسائل متزنة.'
            : 'An action-oriented companion to turn overwhelm into structured tasks, message drafts, and clear options.'}
        </p>
      </div>

      {/* Strict Ethical Boundaries Notice */}
      <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-4 flex items-start gap-3 text-xs text-[#6E6670] dark:text-[#C8BAC4]">
        <Info className="w-4 h-4 text-[#633B52] mt-0.5 shrink-0" />
        <p className="leading-relaxed">
          {lang === 'ar'
            ? 'حدود المساعد: هذه الأداة للتنظيم العملي والتفكير المرن فقط؛ لا تقدم تشخيصاً طبياً أو علاجاً نفسياً، ولا تفرض قراراً واحداً، والقرار النهائي لكِ دائماً.'
            : 'Boundaries: This tool supports practical planning and reflection only. It is not a therapist or doctor, never diagnoses, and never replaces human support.'}
        </p>
      </div>

      {!aiConsented && (
        <div className="p-5 rounded-3xl bg-[#EAD8DC]/40 dark:bg-[#231E24] border border-[#633B52]/30 space-y-3">
          <p className="text-sm font-bold text-[#633B52] dark:text-[#EAD8DC]">
            {lang === 'ar'
              ? 'موافقة مستقلة مطلوبة قبل استخدام المساعد الذكي'
              : 'Explicit Opt-In Required Before Using Smart Companion'}
          </p>
          <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
            {lang === 'ar'
              ? 'لحماية خصوصيتكِ، لا تُرسل أي نصوص تلقائياً إلى الذكاء الاصطناعي. عند التفعيل، تُعالج فقط الرسالة التي تكتبينها هنا ولا نشارك دفتركِ أو بياناتكِ المالية، ويمكنكِ إيقاف التفعيل من صفحة حسابي في أي وقت.'
              : 'For your privacy, no text is sent automatically. Only the prompt you submit here is processed; journals and financial logs are never shared. You can revoke this anytime in Account Settings.'}
          </p>
          <button
            type="button"
            disabled={enablingConsent}
            onClick={async () => {
              if (enablingConsent) return;
              setEnablingConsent(true);
              try {
                await updatePrivatePrefs({ aiConsentAccepted: true });
              } finally {
                setEnablingConsent(false);
              }
            }}
            className="min-h-[42px] px-5 rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>{lang === 'ar' ? 'أوافق وأفعّل المساعد الذكي' : 'Accept & Enable Smart Companion'}</span>
          </button>
        </div>
      )}

      {available === false && (
        <div className="p-4 rounded-2xl bg-[#C9826B]/10 border border-[#C9826B]/30 text-xs text-[#C9826B]">
          {lang === 'ar'
            ? 'خدمة الذكاء الاصطناعي غير مهيأة حالياً على الخادم. جميع وحدات المنصة الأخرى تعمل بشكل كامل.'
            : 'Server AI configuration is not active right now. All other platform modules work normally.'}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {MODES.map((m) => (
              <button
                type="button"
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold text-start transition-colors ${
                  mode === m.id
                    ? 'bg-[#633B52] text-white'
                    : 'bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B]'
                }`}
              >
                {lang === 'ar' ? m.ar : m.en}
              </button>
            ))}
          </div>

          <textarea
            rows={5}
            required
            maxLength={3500}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={lang === 'ar' ? currentMode.placeholderAr : currentMode.placeholderEn}
            className="w-full p-4 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          />

          {errorMsg && <p className="text-xs text-[#B91C1C]">{errorMsg}</p>}

          <button
            type="submit"
            disabled={loading || available === false || !aiConsented}
            className="w-full min-h-[46px] rounded-xl bg-[#633B52] hover:bg-[#533044] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {loading
                ? lang === 'ar'
                  ? 'جاري التحضير...'
                  : 'Working...'
                : lang === 'ar'
                ? 'تجهيز المساعدة العملية'
                : 'Generate Practical Plan'}
            </span>
          </button>
        </form>

        <div className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-5">
          {safetyFlag && (
            <div className="p-4 rounded-2xl bg-[#B91C1C]/10 border border-[#B91C1C]/30 space-y-2">
              <div className="flex items-center gap-2 text-[#B91C1C] text-xs font-bold">
                <ShieldAlert className="w-4 h-4" />
                <span>{lang === 'ar' ? 'توجيه عاجل للسلامة' : 'Immediate Safety Redirect'}</span>
              </div>
              <button
                onClick={() => setActiveView('safety')}
                className="min-h-[38px] px-4 rounded-xl bg-[#B91C1C] text-white text-xs font-semibold"
              >
                {lang === 'ar' ? 'فتح صفحة المساعدة العاجلة الآن' : 'Open Urgent Help Now'}
              </button>
            </div>
          )}

          {!reply ? (
            <p className="text-sm text-[#6E6670] py-10 text-center">
              {lang === 'ar'
                ? 'اختاري الوضع المناسب واكتبي ما تحتاجين ترتيبه، وستظهر النتيجة والخطوات القابلة للإضافة هنا.'
                : 'Select a mode and describe what you need help organizing. Actionable steps will appear here.'}
            </p>
          ) : (
            <>
              <div className="space-y-2">
                <h2 className="text-sm font-bold text-[#633B52] dark:text-[#EAD8DC]">
                  {lang === 'ar' ? 'الاقتراح العملي' : 'Practical Response'}
                </h2>
                <div className="text-sm leading-relaxed whitespace-pre-line">{reply}</div>
              </div>

              {suggestedTasks.length > 0 && (
                <div className="pt-4 border-t border-[#EAD8DC] dark:border-[#3A323B] space-y-3">
                  <p className="text-xs font-bold">
                    {lang === 'ar' ? 'تحويل مباشر لمخططكِ اليومي:' : 'Save directly to your Daily Planner:'}
                  </p>
                  <div className="space-y-2">
                    {suggestedTasks.map((task, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] flex items-center justify-between gap-3"
                      >
                        <span className="text-xs font-medium">{task}</span>
                        <button
                          type="button"
                          disabled={savedTasks[idx] || savingTaskIdx === idx}
                          onClick={() => saveTaskToPlanner(idx, task)}
                          className="min-h-[34px] px-3 rounded-lg bg-[#633B52] disabled:bg-[#633B52]/40 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                        >
                          {savedTasks[idx] ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{lang === 'ar' ? 'أُضيفت' : 'Added'}</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>{lang === 'ar' ? 'إضافة للمخطط' : 'Add Task'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
