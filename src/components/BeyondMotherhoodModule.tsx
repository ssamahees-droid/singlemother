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
  updateDoc,
} from 'firebase/firestore';
import { CheckCircle2, Compass, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { OperationType, db, reportFirestoreError } from '../lib/firebase';
import type { BeyondItem, BeyondKind } from '../types';

const SPARK_CLUSTERS = [
  {
    id: 'craft',
    ar: 'حِرفة باليدين (رسم، خياطة، تنسيق، خط، تصوير)',
    en: 'Hands-on Craft (sketching, sewing, photography, design)',
    microAr: 'تجربة 15 دقيقة هذا الأسبوع: التقاط 5 صور لإضاءة الصباح أو رسم صفحة صغيرة دون تقييم.',
    microEn: '15-minute micro-experiment: take 5 morning-light photos or sketch freely for 10 minutes.',
  },
  {
    id: 'words',
    ar: 'عالم الكلمات والقراءة (كتابة، بودكاست، تعلم لغة)',
    en: 'Words & Reading (writing, podcasts, learning a language)',
    microAr: 'تجربة 15 دقيقة هذا الأسبوع: قراءة فصل واحد من كتاب تحبينه أنتِ أو سماع حلقة أثناء القهوة.',
    microEn: '15-minute micro-experiment: read one chapter purely for curiosity or listen to one short podcast.',
  },
  {
    id: 'body',
    ar: 'حركة ومزاج (مشي هادئ، إطالة، رقص، زراعة منزلية)',
    en: 'Movement & Nature (walking, stretching, home plants)',
    microAr: 'تجربة 15 دقيقة هذا الأسبوع: مشي 15 دقيقة بسماعات أو العناية بنبتة صغيرة على النافذة.',
    microEn: '15-minute micro-experiment: a 15-minute solo walk or tending a single potted herb.',
  },
  {
    id: 'growth',
    ar: 'تطوير مهني أو شغف قديم توقفتِ عنه',
    en: 'Skills & Dormant Ambitions',
    microAr: 'تجربة 15 دقيقة هذا الأسبوع: استرجاع مهارة قديمة كانت تسعدكِ قبل الانشغال الكامل.',
    microEn: '15-minute micro-experiment: revisit one personal skill or subject you loved years ago.',
  },
];

export const BeyondMotherhoodModule: React.FC = () => {
  const { user, lang, notifyError, notifySuccess } = useApp();
  const [items, setItems] = useState<BeyondItem[]>([]);
  const [kind, setKind] = useState<BeyondKind>('dream');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [filterKind, setFilterKind] = useState<'all' | BeyondKind>('all');
  const [selectedSparks, setSelectedSparks] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'users', user.uid, 'beyond_items'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() } as BeyondItem))),
      (err) => {
        reportFirestoreError(err, OperationType.LIST, `users/${user.uid}/beyond_items`);
        notifyError(err, 'تعذر تحميل مساحتكِ الخاصة حالياً.', 'Could not load your personal space items.');
      }
    );
  }, [user, notifyError]);

  const addItem = async (itemKind: BeyondKind, itemTitle: string, itemNotes = ''): Promise<boolean> => {
    if (!user || !itemTitle.trim() || saving) return false;
    setSaving(true);
    try {
      await addDoc(collection(db, 'users', user.uid, 'beyond_items'), {
        userId: user.uid,
        kind: itemKind,
        title: itemTitle.trim().slice(0, 200),
        notes: itemNotes.trim().slice(0, 1000),
        completed: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      notifySuccess('تمت الإضافة إلى مساحتكِ.', 'Saved to your space.');
      return true;
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, `users/${user.uid}/beyond_items`);
      notifyError(err, 'تعذر الحفظ حالياً.', 'Could not save item.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await addItem(kind, title, notes);
    if (ok) {
      setTitle('');
      setNotes('');
    }
  };

  const toggleComplete = async (item: BeyondItem) => {
    if (!user || busyId === item.id) return;
    setBusyId(item.id);
    try {
      await updateDoc(doc(db, 'users', user.uid, 'beyond_items', item.id), {
        completed: !item.completed,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/beyond_items/${item.id}`);
      notifyError(err, 'تعذر تحديث الحالة حالياً.', 'Could not update item.');
    } finally {
      setBusyId(null);
    }
  };

  const removeItem = async (id: string) => {
    if (!user || busyId === id) return;
    setBusyId(id);
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'beyond_items', id));
      notifySuccess('تم الحذف.', 'Item removed.');
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `users/${user.uid}/beyond_items/${id}`);
      notifyError(err, 'تعذر حذف العنصر حالياً.', 'Could not delete item.');
    } finally {
      setBusyId(null);
    }
  };

  const kinds: { id: BeyondKind; ar: string; en: string }[] = [
    { id: 'dream', ar: 'قائمة أحلام', en: 'Dream List' },
    { id: 'goal', ar: 'هدف شخصي', en: 'Personal Goal' },
    { id: 'hobby', ar: 'هواية', en: 'Hobby' },
    { id: 'challenge', ar: 'تحدٍ صغير', en: 'Micro-Challenge' },
    { id: 'skill', ar: 'مهارة مكتشفة', en: 'Skill' },
    { id: 'win', ar: 'إنجاز خاص بي', en: 'Personal Win' },
    { id: 'learning', ar: 'خطة تعلم', en: 'Learning Plan' },
  ];

  const visible = filterKind === 'all' ? items : items.filter((i) => i.kind === filterKind);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">{lang === 'ar' ? 'أنا مش بس أم' : 'Beyond Motherhood'}</h1>
        <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4]">
          {lang === 'ar'
            ? 'مساحة لاستعادة اهتماماتكِ وهويتكِ وأحلامكِ الخاصة بكِ كإنسانة مستقلة.'
            : 'A space to reconnect with your personal identity, curiosities, and goals.'}
        </p>
      </div>

      {/* Personal Milestones Progress Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-4">
          <p className="text-xs text-[#6E6670]">{lang === 'ar' ? 'عناصري المسجلة' : 'Saved Items'}</p>
          <p className="text-xl font-bold font-mono-nums text-[#633B52] dark:text-[#EAD8DC]">{items.length}</p>
        </div>
        <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-4">
          <p className="text-xs text-[#6E6670]">{lang === 'ar' ? 'خطوات مكتملة' : 'Completed'}</p>
          <p className="text-xl font-bold font-mono-nums text-[#879783]">
            {items.filter((i) => i.completed).length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-4">
          <p className="text-xs text-[#6E6670]">{lang === 'ar' ? 'مهارات وهوايات' : 'Skills & Hobbies'}</p>
          <p className="text-xl font-bold font-mono-nums text-[#C9826B]">
            {items.filter((i) => i.kind === 'skill' || i.kind === 'hobby').length}
          </p>
        </div>
      </div>

      {/* Interactive Curiosity Explorer (not a static quiz) */}
      <section className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-5">
        <div className="flex items-start gap-3">
          <Compass className="w-5 h-5 text-[#633B52] mt-0.5 shrink-0" />
          <div className="space-y-1">
            <h2 className="text-base font-bold">
              {lang === 'ar' ? 'مختبر استكشاف الاهتمامات (تجارب 15 دقيقة)' : 'Interactive Curiosity Lab (15-Minute Experiments)'}
            </h2>
            <p className="text-xs text-[#6E6670]">
              {lang === 'ar'
                ? 'اختاري ما يثير فضولكِ حالياً لنقترح لكِ تجربة صغيرة غير مكلفة تضيفينها لحياتكِ بضغطة واحدة.'
                : 'Pick what sparks genuine curiosity right now to unlock low-pressure 15-minute experiments you can save directly.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {SPARK_CLUSTERS.map((sp) => {
            const active = selectedSparks.includes(sp.id);
            return (
              <div
                key={sp.id}
                className={`p-4 rounded-2xl border transition-colors space-y-3 ${
                  active
                    ? 'border-[#633B52] bg-[#633B52]/5'
                    : 'border-[#EAD8DC] dark:border-[#3A323B] bg-[#F8F3EF] dark:bg-[#19161A]'
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    setSelectedSparks((prev) =>
                      prev.includes(sp.id) ? prev.filter((x) => x !== sp.id) : [...prev, sp.id]
                    )
                  }
                  className="w-full text-start text-sm font-semibold flex items-center justify-between gap-2"
                >
                  <span>{lang === 'ar' ? sp.ar : sp.en}</span>
                  <Sparkles className={`w-4 h-4 shrink-0 ${active ? 'text-[#633B52]' : 'text-[#6E6670]'}`} />
                </button>
                {active && (
                  <div className="space-y-2 pt-2 border-t border-[#EAD8DC] dark:border-[#3A323B]">
                    <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
                      {lang === 'ar' ? sp.microAr : sp.microEn}
                    </p>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => addItem('challenge', lang === 'ar' ? sp.microAr : sp.microEn)}
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-[#633B52] disabled:opacity-50 text-white text-xs font-semibold"
                    >
                      {lang === 'ar' ? 'إضافة لتحدياتي الصغيرة' : 'Save to My Challenges'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Personal Board */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4 h-fit"
        >
          <h2 className="text-base font-bold">{lang === 'ar' ? 'أضيفي لنفسكِ' : 'Add For Yourself'}</h2>
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as BeyondKind)}
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          >
            {kinds.map((k) => (
              <option key={k.id} value={k.id}>
                {lang === 'ar' ? k.ar : k.en}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={lang === 'ar' ? 'حلم، هواية، مهارة أو هدف...' : 'Dream, hobby, skill, or goal...'}
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          />
          <textarea
            rows={3}
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={lang === 'ar' ? 'أول خطوة ممكنة أو ملاحظة...' : 'First gentle step or note...'}
            className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          />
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
              ? 'حفظ في مساحتي'
              : 'Save'}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFilterKind('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                filterKind === 'all' ? 'bg-[#633B52] text-white' : 'bg-[#F8F3EF] dark:bg-[#19161A]'
              }`}
            >
              {lang === 'ar' ? 'الكل' : 'All'}
            </button>
            {kinds.map((k) => (
              <button
                key={k.id}
                onClick={() => setFilterKind(k.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  filterKind === k.id ? 'bg-[#633B52] text-white' : 'bg-[#F8F3EF] dark:bg-[#19161A]'
                }`}
              >
                {lang === 'ar' ? k.ar : k.en}
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <p className="text-xs text-[#6E6670] py-6">
              {lang === 'ar' ? 'مساحتكِ الخاصة بانتظار أول حلم أو تجربة جديدة.' : 'Add your first personal dream, hobby, or milestone.'}
            </p>
          ) : (
            <div className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B]">
              {visible.map((item) => {
                const kObj = kinds.find((k) => k.id === item.kind);
                return (
                  <div key={item.id} className="py-3.5 flex items-start justify-between gap-3">
                    <button
                      onClick={() => toggleComplete(item)}
                      className="flex items-start gap-3 text-start flex-1"
                    >
                      <CheckCircle2
                        className={`w-5 h-5 mt-0.5 shrink-0 ${
                          item.completed ? 'text-[#633B52]' : 'text-[#6E6670]/40'
                        }`}
                      />
                      <div className="space-y-0.5">
                        <p className="text-xs text-[#6E6670]">{kObj ? (lang === 'ar' ? kObj.ar : kObj.en) : ''}</p>
                        <p className={`text-sm font-semibold ${item.completed ? 'line-through text-[#6E6670]' : ''}`}>
                          {item.title}
                        </p>
                        {item.notes && <p className="text-xs text-[#6E6670]">{item.notes}</p>}
                      </div>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => removeItem(item.id)}
                      className="text-[#6E6670] hover:text-[#B91C1C] disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
