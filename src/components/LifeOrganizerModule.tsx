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
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Baby,
  Bell,
  CalendarDays,
  Check,
  CheckSquare,
  ListTodo,
  Pencil,
  Plus,
  Square,
  Trash2,
  Utensils,
  Zap,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { OperationType, db, reportFirestoreError } from '../lib/firebase';
import type {
  ChildProfile,
  FinanceEntry,
  GroceryItem,
  MealPlan,
  MealSlot,
  PlannerTask,
  TaskCategory,
  TaskPriority,
} from '../types';

type LifeTab = 'daily' | 'busy' | 'weekly' | 'kids' | 'meals';

function getCurrentWeekKey(): string {
  const now = new Date();
  const onejan = new Date(now.getFullYear(), 0, 1);
  const week = Math.ceil(((now.getTime() - onejan.getTime()) / 86400000 + onejan.getDay() + 1) / 7);
  return `${now.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

export const LifeOrganizerModule: React.FC = () => {
  const { user, lang, lifeSubTab, setLifeSubTab, notifyError } = useApp();
  const [activeTab, setActiveTab] = useState<LifeTab>('daily');
  const [tasks, setTasks] = useState<PlannerTask[]>([]);
  const [children, setChildren] = useState<ChildProfile[]>([]);

  useEffect(() => {
    if (lifeSubTab === 'busy_day') {
      setActiveTab('busy');
      setLifeSubTab(null);
    }
  }, [lifeSubTab, setLifeSubTab]);

  useEffect(() => {
    if (!user) return;
    const unsubTasks = onSnapshot(
      query(collection(db, 'users', user.uid, 'tasks'), orderBy('createdAt', 'desc')),
      (snap) => setTasks(snap.docs.map((d) => ({ id: d.id, ...d.data() } as PlannerTask))),
      (err) => {
        reportFirestoreError(err, OperationType.LIST, `users/${user.uid}/tasks`);
        notifyError(err, 'تعذر تحميل قائمة المهام حالياً.', 'Could not load planner tasks.');
      }
    );

    const unsubKids = onSnapshot(
      query(collection(db, 'users', user.uid, 'children'), orderBy('createdAt', 'asc')),
      (snap) => setChildren(snap.docs.map((d) => ({ id: d.id, ...d.data() } as ChildProfile))),
      (err) => {
        reportFirestoreError(err, OperationType.LIST, `users/${user.uid}/children`);
        notifyError(err, 'تعذر تحميل ملفات الأبناء حالياً.', 'Could not load children organizer profiles.');
      }
    );

    return () => {
      unsubTasks();
      unsubKids();
    };
  }, [user, notifyError]);

  const tabs: { id: LifeTab; ar: string; en: string; icon: React.ReactNode }[] = [
    { id: 'daily', ar: 'مخطط يومي', en: 'Daily Planner', icon: <ListTodo className="w-4 h-4" /> },
    { id: 'busy', ar: 'وضع اليوم المزدحم', en: 'Busy Day Mode', icon: <Zap className="w-4 h-4" /> },
    { id: 'weekly', ar: 'التخطيط الأسبوعي', en: 'Weekly Plan', icon: <CalendarDays className="w-4 h-4" /> },
    { id: 'kids', ar: 'احتياجات الأبناء', en: 'Children Needs', icon: <Baby className="w-4 h-4" /> },
    { id: 'meals', ar: 'تخطيط الوجبات', en: 'Meal Planner', icon: <Utensils className="w-4 h-4" /> },
  ];

  if (!user) return null;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">{lang === 'ar' ? 'يومي وحياتي' : 'My Life Organizer'}</h1>
        <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4]">
          {lang === 'ar'
            ? 'نظام واقعي مرن يراعي وقتكِ وطاقتكِ دون زيادة الضغط.'
            : 'A realistic, flexible organizer built around your real time and energy.'}
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
              activeTab === tab.id
                ? 'bg-[#633B52] text-white'
                : 'bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B]'
            }`}
          >
            {tab.icon}
            <span>{lang === 'ar' ? tab.ar : tab.en}</span>
          </button>
        ))}
      </div>

      {activeTab === 'daily' && (
        <DailyPlannerPanel uid={user.uid} lang={lang} tasks={tasks} childrenList={children} />
      )}
      {activeTab === 'busy' && <BusyDayPanel uid={user.uid} lang={lang} tasks={tasks} />}
      {activeTab === 'weekly' && <WeeklyPlannerPanel uid={user.uid} lang={lang} tasks={tasks} />}
      {activeTab === 'kids' && (
        <ChildrenOrganizerPanel uid={user.uid} lang={lang} childrenList={children} tasks={tasks} />
      )}
      {activeTab === 'meals' && <MealPlannerPanel uid={user.uid} lang={lang} />}
    </div>
  );
};

// 1. Daily Planner
const DailyPlannerPanel: React.FC<{
  uid: string;
  lang: 'ar' | 'en';
  tasks: PlannerTask[];
  childrenList: ChildProfile[];
}> = ({ uid, lang, tasks, childrenList }) => {
  const { privatePrefs, notifyError, notifySuccess } = useApp();
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [priority, setPriority] = useState<TaskPriority>('normal');
  const [category, setCategory] = useState<TaskCategory>('home');
  const [childId, setChildId] = useState('');
  const [notes, setNotes] = useState('');
  const [filterCat, setFilterCat] = useState<'all' | TaskCategory>('all');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [reminderStatus, setReminderStatus] = useState<string | null>(null);
  const [savingTask, setSavingTask] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || savingTask) return;
    setSavingTask(true);
    try {
      await addDoc(collection(db, 'users', uid, 'tasks'), {
        userId: uid,
        title: title.trim().slice(0, 240),
        dueDate,
        weekKey: getCurrentWeekKey(),
        priority,
        category,
        childId,
        completed: false,
        notes: notes.trim().slice(0, 600),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTitle('');
      setNotes('');
      notifySuccess('تمت إضافة المهمة.', 'Task added.');
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, `users/${uid}/tasks`);
      notifyError(err, 'تعذر إضافة المهمة حالياً.', 'Could not add task.');
    } finally {
      setSavingTask(false);
    }
  };

  const startEdit = (task: PlannerTask) => {
    setEditingTaskId(task.id);
    setEditTitle(task.title);
    setEditDueDate(task.dueDate || '');
    setEditNotes(task.notes || '');
  };

  const saveEdit = async (taskId: string) => {
    if (!editTitle.trim() || busyId === taskId) return;
    setBusyId(taskId);
    try {
      await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
        title: editTitle.trim().slice(0, 240),
        dueDate: editDueDate,
        notes: editNotes.trim().slice(0, 600),
        updatedAt: serverTimestamp(),
      });
      setEditingTaskId(null);
      notifySuccess('تم تحديث المهمة.', 'Task updated.');
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `users/${uid}/tasks/${taskId}`);
      notifyError(err, 'تعذر تحديث المهمة حالياً.', 'Could not update task.');
    } finally {
      setBusyId(null);
    }
  };

  const toggleComplete = async (task: PlannerTask) => {
    if (busyId === task.id) return;
    setBusyId(task.id);
    try {
      await updateDoc(doc(db, 'users', uid, 'tasks', task.id), {
        completed: !task.completed,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `users/${uid}/tasks/${task.id}`);
      notifyError(err, 'تعذر تحديث حالة المهمة.', 'Could not update task status.');
    } finally {
      setBusyId(null);
    }
  };

  const removeTask = async (id: string) => {
    if (busyId === id) return;
    setBusyId(id);
    try {
      await deleteDoc(doc(db, 'users', uid, 'tasks', id));
      notifySuccess('تم حذف المهمة.', 'Task deleted.');
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `users/${uid}/tasks/${id}`);
      notifyError(err, 'تعذر حذف المهمة حالياً.', 'Could not delete task.');
    } finally {
      setBusyId(null);
    }
  };

  const triggerGentleReminder = async () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const openToday = tasks.filter((t) => !t.completed && (!t.dueDate || t.dueDate === todayStr));
    const summaryText =
      openToday.length > 0
        ? lang === 'ar'
          ? `لديكِ ${openToday.length} مهام مفتوحة لليوم: ${openToday[0].title}`
          : `You have ${openToday.length} open tasks today: ${openToday[0].title}`
        : lang === 'ar'
        ? 'لا توجد مهام متراكمة عليكِ الآن.'
        : 'No overdue tasks pending right now.';

    if (typeof window !== 'undefined' && 'Notification' in window) {
      const perm =
        Notification.permission === 'granted'
          ? 'granted'
          : await Notification.requestPermission();
      if (perm === 'granted') {
        new Notification('SINGLE MOTHER', { body: summaryText });
        setReminderStatus(lang === 'ar' ? 'تم إرسال إشعار لطيف على هذا الجهاز.' : 'Local browser reminder sent.');
        return;
      }
    }
    setReminderStatus(summaryText);
  };

  const categories: { id: TaskCategory; ar: string; en: string }[] = [
    { id: 'home', ar: 'البيت', en: 'Home' },
    { id: 'kids', ar: 'الأبناء', en: 'Kids' },
    { id: 'appointments', ar: 'مواعيد', en: 'Appointments' },
    { id: 'personal', ar: 'شخصي', en: 'Personal' },
  ];

  const priorities: { id: TaskPriority; ar: string; en: string }[] = [
    { id: 'essential', ar: 'ضرورية اليوم', en: 'Essential Today' },
    { id: 'extra', ar: 'إضافية إن أمكن', en: 'Optional Extra' },
    { id: 'self', ar: 'شيء لنفسي', en: 'For Myself' },
    { id: 'normal', ar: 'عادية', en: 'Normal' },
  ];

  const visibleTasks = filterCat === 'all' ? tasks : tasks.filter((t) => t.category === filterCat);
  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleAdd}
        className="lg:col-span-5 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4"
      >
        <h2 className="text-base font-bold">{lang === 'ar' ? 'إضافة مهمة أو موعد' : 'Add Task or Appointment'}</h2>
        <input
          type="text"
          required
          maxLength={240}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={lang === 'ar' ? 'عنوان المهمة أو الموعد...' : 'Task or appointment title...'}
          className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
        />

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-[#6E6670]">{lang === 'ar' ? 'التاريخ' : 'Date'}</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-mono-nums"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#6E6670]">{lang === 'ar' ? 'التصنيف' : 'Category'}</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TaskCategory)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {lang === 'ar' ? c.ar : c.en}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-[#6E6670]">{lang === 'ar' ? 'الأولوية' : 'Priority'}</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
            >
              {priorities.map((p) => (
                <option key={p.id} value={p.id}>
                  {lang === 'ar' ? p.ar : p.en}
                </option>
              ))}
            </select>
          </div>
          {childrenList.length > 0 && (
            <div className="space-y-1">
              <label className="text-xs text-[#6E6670]">{lang === 'ar' ? 'الطفل (اختياري)' : 'Child (optional)'}</label>
              <select
                value={childId}
                onChange={(e) => setChildId(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
              >
                <option value="">{lang === 'ar' ? 'بدون تحديد' : 'None'}</option>
                {childrenList.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.nickname}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <textarea
          rows={2}
          maxLength={600}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={lang === 'ar' ? 'ملاحظات إضافية...' : 'Notes...'}
          className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
        />

        <button
          type="submit"
          disabled={savingTask}
          className="w-full min-h-[44px] rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>{savingTask ? (lang === 'ar' ? 'جاري الإضافة...' : 'Adding...') : lang === 'ar' ? 'إضافة للمخطط' : 'Add to Planner'}</span>
        </button>
      </form>

      <div className="lg:col-span-7 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold">
            {lang === 'ar' ? 'قائمة اليوم والمواعيد' : 'Tasks & Appointments'}
          </h3>
          <div className="flex items-center gap-2">
            {(privatePrefs?.notificationsEnabled ?? true) && (
              <button
                type="button"
                onClick={triggerGentleReminder}
                className="min-h-[32px] px-2.5 rounded-lg border border-[#EAD8DC] dark:border-[#3A323B] text-xs inline-flex items-center gap-1 text-[#633B52] dark:text-[#EAD8DC]"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'تذكير فوري' : 'Remind'}</span>
              </button>
            )}
            <span className="text-xs font-mono-nums text-[#6E6670]">
              {completedCount}/{tasks.length} {lang === 'ar' ? 'مكتمل' : 'done'}
            </span>
          </div>
        </div>

        {reminderStatus && (
          <p className="text-xs text-[#633B52] dark:text-[#EAD8DC] bg-[#F8F3EF] dark:bg-[#19161A] px-3 py-2 rounded-xl">
            {reminderStatus}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilterCat('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
              filterCat === 'all' ? 'bg-[#633B52] text-white' : 'bg-[#F8F3EF] dark:bg-[#19161A]'
            }`}
          >
            {lang === 'ar' ? 'الكل' : 'All'}
          </button>
          {categories.map((c) => (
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

        {visibleTasks.length === 0 ? (
          <p className="text-xs text-[#6E6670] py-6">
            {lang === 'ar' ? 'لا توجد مهام مسجلة في هذا التصنيف.' : 'No tasks in this category.'}
          </p>
        ) : (
          <div className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B] max-h-[460px] overflow-y-auto">
            {visibleTasks.map((task) => {
              const catLabel = categories.find((c) => c.id === task.category);
              const prioLabel = priorities.find((p) => p.id === task.priority);
              const isEditing = editingTaskId === task.id;
              return (
                <div key={task.id} className="py-3 space-y-2">
                  {isEditing ? (
                    <div className="p-3 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] space-y-2">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full min-h-[38px] px-3 rounded-lg bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
                      />
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="date"
                          value={editDueDate}
                          onChange={(e) => setEditDueDate(e.target.value)}
                          className="min-h-[36px] px-2.5 rounded-lg bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-mono-nums"
                        />
                        <input
                          type="text"
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          placeholder={lang === 'ar' ? 'ملاحظات...' : 'Notes...'}
                          className="flex-1 min-h-[36px] px-2.5 rounded-lg bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => saveEdit(task.id)}
                          className="min-h-[36px] px-3 rounded-lg bg-[#633B52] text-white text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'حفظ' : 'Save'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTaskId(null)}
                          className="min-h-[36px] px-3 rounded-lg border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
                        >
                          {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3">
                      <button
                        onClick={() => toggleComplete(task)}
                        className="flex items-start gap-3 text-start flex-1 min-h-[40px]"
                      >
                        {task.completed ? (
                          <CheckSquare className="w-5 h-5 text-[#633B52] mt-0.5 shrink-0" />
                        ) : (
                          <Square className="w-5 h-5 text-[#6E6670] mt-0.5 shrink-0" />
                        )}
                        <div className="space-y-0.5">
                          <p className={`text-sm font-medium ${task.completed ? 'line-through text-[#6E6670]' : ''}`}>
                            {task.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6670]">
                            <span>{catLabel ? (lang === 'ar' ? catLabel.ar : catLabel.en) : ''}</span>
                            <span aria-hidden="true">·</span>
                            <span>{prioLabel ? (lang === 'ar' ? prioLabel.ar : prioLabel.en) : ''}</span>
                            {task.dueDate && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-nums">{task.dueDate}</span>
                              </>
                            )}
                          </div>
                          {task.notes && <p className="text-xs text-[#6E6670] pt-1">{task.notes}</p>}
                        </div>
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(task)}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#6E6670] hover:text-[#633B52]"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeTask(task.id)}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#6E6670] hover:text-[#B91C1C]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

// 2. Busy Day Mode ("وضع اليوم المزدحم")
const BusyDayPanel: React.FC<{ uid: string; lang: 'ar' | 'en'; tasks: PlannerTask[] }> = ({
  uid,
  lang,
  tasks,
}) => {
  const { notifyError, notifySuccess } = useApp();
  const [essentialText, setEssentialText] = useState('');
  const [extraText, setExtraText] = useState('');
  const [selfText, setSelfText] = useState('');
  const [busySlot, setBusySlot] = useState<string | null>(null);

  const essentialTask = tasks.find((t) => t.priority === 'essential' && !t.completed);
  const extraTask = tasks.find((t) => t.priority === 'extra' && !t.completed);
  const selfTask = tasks.find((t) => t.priority === 'self' && !t.completed);

  const saveFocusItem = async (title: string, priority: TaskPriority, clear: () => void) => {
    if (!title.trim() || busySlot === priority) return;
    setBusySlot(priority);
    try {
      await addDoc(collection(db, 'users', uid, 'tasks'), {
        userId: uid,
        title: title.trim().slice(0, 240),
        dueDate: new Date().toISOString().slice(0, 10),
        weekKey: getCurrentWeekKey(),
        priority,
        category: priority === 'self' ? 'personal' : 'home',
        childId: '',
        completed: false,
        notes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      clear();
      notifySuccess('تم تثبيت الأولوية.', 'Focus item set.');
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, `users/${uid}/tasks`);
      notifyError(err, 'تعذر تثبيت العنصر حالياً.', 'Could not save focus item.');
    } finally {
      setBusySlot(null);
    }
  };

  const completeTask = async (id: string) => {
    if (busySlot === id) return;
    setBusySlot(id);
    try {
      await updateDoc(doc(db, 'users', uid, 'tasks', id), {
        completed: true,
        updatedAt: serverTimestamp(),
      });
      notifySuccess('أحسنتِ! تم إكمال العنصر.', 'Focus item completed.');
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `users/${uid}/tasks/${id}`);
      notifyError(err, 'تعذر تحديث المهمة حالياً.', 'Could not complete item.');
    } finally {
      setBusySlot(null);
    }
  };

  const slots = [
    {
      key: 'essential' as TaskPriority,
      title: lang === 'ar' ? '1. مهمة ضرورية واحدة فقط' : '1. One Essential Task',
      hint: lang === 'ar' ? 'الشيء الوحيد الذي يهم إتمامه اليوم.' : 'The single thing that genuinely matters today.',
      task: essentialTask,
      val: essentialText,
      setVal: setEssentialText,
    },
    {
      key: 'extra' as TaskPriority,
      title: lang === 'ar' ? '2. مهمة إضافية إن استطعتِ' : '2. One Optional Extra (If Energy Allows)',
      hint: lang === 'ar' ? 'لا بأس إطلاقاً إن تأجلت للغد.' : 'Completely optional—guilt-free if moved to tomorrow.',
      task: extraTask,
      val: extraText,
      setVal: setExtraText,
    },
    {
      key: 'self' as TaskPriority,
      title: lang === 'ar' ? '3. شيء تقومين به لنفسكِ' : '3. One Thing Just For You',
      hint: lang === 'ar' ? 'ولو 10 دقائق هادئة أو مشروب ساخن دون مقاطعة.' : 'Even 10 quiet minutes or a warm drink uninterrupted.',
      task: selfTask,
      val: selfText,
      setVal: setSelfText,
    },
  ];

  return (
    <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 lg:p-8 space-y-6">
      <div className="space-y-1 max-w-2xl">
        <h2 className="text-xl font-bold">
          {lang === 'ar' ? 'وضع اليوم المزدحم — 3 عناصر فقط' : 'Busy Day Focus — Only 3 Slots'}
        </h2>
        <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4]">
          {lang === 'ar'
            ? 'أخفينا عشرات المهام الأخرى حتى تلتقطي أنفاسكِ وتركّزي على ما يكفي اليوم.'
            : 'All other tasks are tucked away so you can breathe and focus strictly on three realistic anchors.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {slots.map((slot) => (
          <div
            key={slot.key}
            className="p-5 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] flex flex-col justify-between gap-4"
          >
            <div className="space-y-1">
              <h3 className="text-sm font-bold">{slot.title}</h3>
              <p className="text-xs text-[#6E6670]">{slot.hint}</p>
            </div>

            {slot.task ? (
              <div className="space-y-3 pt-2">
                <p className="text-sm font-semibold text-[#343139] dark:text-[#F8F3EF]">
                  {slot.task.title}
                </p>
                <button
                  onClick={() => completeTask(slot.task!.id)}
                  className="w-full min-h-[42px] rounded-xl bg-[#633B52] text-white text-xs font-semibold"
                >
                  {lang === 'ar' ? 'تمّ الإنجاز' : 'Mark Complete'}
                </button>
              </div>
            ) : (
              <div className="space-y-2 pt-2">
                <input
                  type="text"
                  maxLength={240}
                  value={slot.val}
                  onChange={(e) => slot.setVal(e.target.value)}
                  placeholder={lang === 'ar' ? 'حدّديها هنا...' : 'Set it here...'}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
                />
                <button
                  onClick={() => saveFocusItem(slot.val, slot.key, () => slot.setVal(''))}
                  className="w-full min-h-[40px] rounded-xl border border-[#633B52] text-[#633B52] dark:text-[#EAD8DC] text-xs font-semibold"
                >
                  {lang === 'ar' ? 'تثبيت' : 'Set Focus'}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// 3. Weekly Plan & Flexible Review
const WeeklyPlannerPanel: React.FC<{ uid: string; lang: 'ar' | 'en'; tasks: PlannerTask[] }> = ({
  uid,
  lang,
  tasks,
}) => {
  const { notifyError, notifySuccess } = useApp();
  const [financeEntries, setFinanceEntries] = useState<FinanceEntry[]>([]);
  const [reviewWin, setReviewWin] = useState('');
  const [reviewDrop, setReviewDrop] = useState('');
  const [savedReview, setSavedReview] = useState(false);
  const [savingReview, setSavingReview] = useState(false);

  useEffect(() => {
    return onSnapshot(
      collection(db, 'users', uid, 'finance_entries'),
      (snap) => setFinanceEntries(snap.docs.map((d) => ({ id: d.id, ...d.data() } as FinanceEntry))),
      () => {}
    );
  }, [uid]);

  const weekKey = getCurrentWeekKey();
  const weekTasks = useMemo(() => tasks.filter((t) => !t.weekKey || t.weekKey === weekKey), [tasks, weekKey]);

  const weeklySpent = financeEntries
    .filter((e) => e.type === 'expense')
    .slice(0, 10)
    .reduce((sum, item) => sum + item.amount, 0);

  const saveWeeklyReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!reviewWin.trim() && !reviewDrop.trim()) || savingReview) return;
    setSavingReview(true);
    try {
      await addDoc(collection(db, 'users', uid, 'journal_entries'), {
        userId: uid,
        category: 'win',
        title: `${lang === 'ar' ? 'مراجعة أسبوع' : 'Weekly Review'} ${weekKey}`,
        content: `${lang === 'ar' ? 'ما سار بشكل جيد:' : 'What worked:'} ${reviewWin}\n${
          lang === 'ar' ? 'ما سأخففه الأسبوع القادم:' : 'What to lighten next week:'
        } ${reviewDrop}`.slice(0, 5000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReviewWin('');
      setReviewDrop('');
      setSavedReview(true);
      notifySuccess('تم حفظ المراجعة الأسبوعية في دفتركِ.', 'Weekly review saved to journal.');
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, `users/${uid}/journal_entries`);
      notifyError(err, 'تعذر حفظ المراجعة الأسبوعية حالياً.', 'Could not save weekly review.');
    } finally {
      setSavingReview(false);
    }
  };

  const buckets: { id: TaskCategory; ar: string; en: string }[] = [
    { id: 'home', ar: 'مهام المنزل', en: 'Home Tasks' },
    { id: 'kids', ar: 'احتياجات الأبناء', en: 'Kids Needs' },
    { id: 'appointments', ar: 'مواعيد الأسبوع', en: 'Appointments' },
    { id: 'personal', ar: 'احتياجات شخصية', en: 'Personal Needs' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {buckets.map((b) => {
          const list = weekTasks.filter((t) => t.category === b.id);
          return (
            <div
              key={b.id}
              className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">{lang === 'ar' ? b.ar : b.en}</h3>
                <span className="text-xs font-mono-nums text-[#6E6670]">{list.length}</span>
              </div>
              {list.length === 0 ? (
                <p className="text-xs text-[#6E6670]">{lang === 'ar' ? 'لا مهام' : 'None'}</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {list.slice(0, 6).map((t) => (
                    <li key={t.id} className={t.completed ? 'line-through text-[#6E6670]' : ''}>
                      • {t.title}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-2">
          <h3 className="text-base font-bold">{lang === 'ar' ? 'ملخص ميزانية الأسبوع' : 'Weekly Budget Snapshot'}</h3>
          <p className="text-2xl font-bold font-mono-nums text-[#633B52] dark:text-[#EAD8DC]">
            {weeklySpent.toLocaleString()}
          </p>
          <p className="text-xs text-[#6E6670]">
            {lang === 'ar'
              ? 'مجموع آخر المصروفات المسجلة بيدكِ في قسم بيتي وفلوسي.'
              : 'Sum of recent expenses you recorded in Home & Finance.'}
          </p>
        </div>

        <form
          onSubmit={saveWeeklyReflection}
          className="lg:col-span-7 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4"
        >
          <h3 className="text-base font-bold">
            {lang === 'ar' ? 'مراجعة أسبوعية مرنة (دون جلد ذات)' : 'Flexible Weekly Review'}
          </h3>
          <input
            type="text"
            value={reviewWin}
            onChange={(e) => setReviewWin(e.target.value)}
            placeholder={lang === 'ar' ? 'ما الذي سار بشكل جيد هذا الأسبوع ولو كان بسيطاً؟' : 'One thing that went reasonably well this week...'}
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          />
          <input
            type="text"
            value={reviewDrop}
            onChange={(e) => setReviewDrop(e.target.value)}
            placeholder={lang === 'ar' ? 'ما العبء الذي يمكن تخفيفه أو تأجيله الأسبوع القادم؟' : 'What can be simplified or dropped next week?'}
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          />
          <div className="flex items-center justify-between gap-3">
            <button
              type="submit"
              disabled={savingReview}
              className="min-h-[42px] px-5 rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-xs font-semibold"
            >
              {savingReview
                ? lang === 'ar'
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : lang === 'ar'
                ? 'حفظ المراجعة في دفتري'
                : 'Save Review to Journal'}
            </button>
            {savedReview && (
              <span className="text-xs text-[#633B52]">{lang === 'ar' ? 'تم الحفظ' : 'Saved'}</span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

// 4. Children Organizer (Minimal non-sensitive data)
const ChildrenOrganizerPanel: React.FC<{
  uid: string;
  lang: 'ar' | 'en';
  childrenList: ChildProfile[];
  tasks: PlannerTask[];
}> = ({ uid, lang, childrenList, tasks }) => {
  const { notifyError, notifySuccess } = useApp();
  const [nickname, setNickname] = useState('');
  const [ageGroup, setAgeGroup] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedChildId, setSelectedChildId] = useState<string>('all');
  const [savingChild, setSavingChild] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleAddChild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim() || !ageGroup.trim() || savingChild) return;
    setSavingChild(true);
    try {
      await addDoc(collection(db, 'users', uid, 'children'), {
        userId: uid,
        nickname: nickname.trim().slice(0, 60),
        ageGroup: ageGroup.trim().slice(0, 40),
        notes: notes.trim().slice(0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNickname('');
      setAgeGroup('');
      setNotes('');
      notifySuccess('تمت إضافة ملف التنظيم.', 'Profile added.');
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, `users/${uid}/children`);
      notifyError(err, 'تعذر إضافة الملف حالياً.', 'Could not add profile.');
    } finally {
      setSavingChild(false);
    }
  };

  const removeChild = async (id: string) => {
    if (deletingId === id) return;
    setDeletingId(id);
    try {
      await deleteDoc(doc(db, 'users', uid, 'children', id));
      notifySuccess('تم حذف الملف.', 'Profile removed.');
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `users/${uid}/children/${id}`);
      notifyError(err, 'تعذر حذف الملف حالياً.', 'Could not remove profile.');
    } finally {
      setDeletingId(null);
    }
  };

  const childTasks = tasks.filter(
    (t) =>
      (t.category === 'kids' || Boolean(t.childId)) &&
      (selectedChildId === 'all' || t.childId === selectedChildId)
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleAddChild}
        className="lg:col-span-5 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4"
      >
        <div className="space-y-1">
          <h2 className="text-base font-bold">
            {lang === 'ar' ? 'إضافة ملف تنظيم لطِفل' : 'Add Child Organizer Profile'}
          </h2>
          <p className="text-xs text-[#6E6670]">
            {lang === 'ar'
              ? 'نكتفي باللقب والفئة العمرية دون جمع أي بيانات حساسة أو صور.'
              : 'Only nickname and age stage—no sensitive personal details or photos collected.'}
          </p>
        </div>

        <input
          type="text"
          required
          maxLength={60}
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder={lang === 'ar' ? 'الاسم المختصر أو اللقب' : 'Nickname'}
          className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
        />
        <input
          type="text"
          required
          maxLength={40}
          value={ageGroup}
          onChange={(e) => setAgeGroup(e.target.value)}
          placeholder={lang === 'ar' ? 'المرحلة (مثلاً: ابتدائي / 7 سنوات)' : 'Stage (e.g. Primary / Age 7)'}
          className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
        />
        <textarea
          rows={2}
          maxLength={500}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={lang === 'ar' ? 'ملاحظات دراسية / أنشطة / مواعيد متكررة' : 'Study, activities, or routine notes'}
          className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
        />
        <button
          type="submit"
          disabled={savingChild}
          className="w-full min-h-[44px] rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-sm font-semibold"
        >
          {savingChild
            ? lang === 'ar'
              ? 'جاري الإضافة...'
              : 'Adding...'
            : lang === 'ar'
            ? 'إضافة الطفل'
            : 'Add Profile'}
        </button>
      </form>

      <div className="lg:col-span-7 space-y-5">
        <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold">{lang === 'ar' ? 'الأبناء المسجلون' : 'Profiles'}</h3>
          {childrenList.length === 0 ? (
            <p className="text-xs text-[#6E6670]">
              {lang === 'ar' ? 'لم تضيفي ملفاً بعد.' : 'No profiles added yet.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {childrenList.map((ch) => (
                <div
                  key={ch.id}
                  className={`p-4 rounded-2xl border flex items-start justify-between gap-2 ${
                    selectedChildId === ch.id
                      ? 'border-[#633B52] bg-[#633B52]/5'
                      : 'border-[#EAD8DC] dark:border-[#3A323B] bg-[#F8F3EF] dark:bg-[#19161A]'
                  }`}
                >
                  <button
                    onClick={() => setSelectedChildId(selectedChildId === ch.id ? 'all' : ch.id)}
                    className="text-start flex-1 space-y-1"
                  >
                    <p className="text-sm font-bold">{ch.nickname}</p>
                    <p className="text-xs text-[#6E6670]">{ch.ageGroup}</p>
                    {ch.notes && <p className="text-xs text-[#6E6670] pt-1">{ch.notes}</p>}
                  </button>
                  <button onClick={() => removeChild(ch.id)} className="text-[#6E6670] hover:text-[#B91C1C]">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3">
          <h3 className="text-base font-bold">
            {lang === 'ar' ? 'المهام والمواعيد المرتبطة بالأبناء' : 'Child-Related Tasks & Appointments'}
          </h3>
          {childTasks.length === 0 ? (
            <p className="text-xs text-[#6E6670]">
              {lang === 'ar'
                ? 'أضيفي مهاماً من المخطط اليومي واربطيها بتصنيف الأبناء أو باسم الطفل.'
                : 'Add tasks in Daily Planner and tag them under Kids or a specific child.'}
            </p>
          ) : (
            <ul className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B]">
              {childTasks.map((t) => (
                <li key={t.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <span className={t.completed ? 'line-through text-[#6E6670]' : ''}>{t.title}</span>
                  <span className="text-xs font-mono-nums text-[#6E6670]">{t.dueDate}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

// 5. Meal & Budget-Aware Grocery Planner
const MealPlannerPanel: React.FC<{ uid: string; lang: 'ar' | 'en' }> = ({ uid, lang }) => {
  const { notifyError, notifySuccess } = useApp();
  const weekKey = getCurrentWeekKey();
  const [budgetTier, setBudgetTier] = useState<'tight' | 'moderate' | 'flexible'>('tight');
  const [prepEffort, setPrepEffort] = useState<'minimal' | 'standard'>('minimal');
  const [meals, setMeals] = useState<MealSlot[]>([]);
  const [groceries, setGroceries] = useState<GroceryItem[]>([]);
  const [newGrocery, setNewGrocery] = useState('');
  const [newMealDay, setNewMealDay] = useState('');
  const [newMealName, setNewMealName] = useState('');
  const [hasExistingPlan, setHasExistingPlan] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);

  useEffect(() => {
    return onSnapshot(
      doc(db, 'users', uid, 'meal_plans', weekKey),
      (snap) => {
        if (snap.exists()) {
          setHasExistingPlan(true);
          const data = snap.data() as MealPlan;
          setBudgetTier(data.budgetTier);
          setPrepEffort(data.prepEffort);
          setMeals(data.meals || []);
          setGroceries(data.groceries || []);
        } else {
          setHasExistingPlan(false);
        }
      },
      (err) => {
        reportFirestoreError(err, OperationType.GET, `users/${uid}/meal_plans/${weekKey}`);
        notifyError(err, 'تعذر تحميل خطة الوجبات حالياً.', 'Could not load meal plan.');
      }
    );
  }, [uid, weekKey, notifyError]);

  const persistPlan = async (
    nextMeals: MealSlot[],
    nextGroceries: GroceryItem[],
    nextBudget = budgetTier,
    nextEffort = prepEffort
  ) => {
    if (savingPlan) return;
    setSavingPlan(true);
    try {
      const ref = doc(db, 'users', uid, 'meal_plans', weekKey);
      if (hasExistingPlan) {
        await updateDoc(ref, {
          weekKey,
          budgetTier: nextBudget,
          prepEffort: nextEffort,
          meals: nextMeals.slice(0, 21),
          groceries: nextGroceries.slice(0, 60),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          userId: uid,
          weekKey,
          budgetTier: nextBudget,
          prepEffort: nextEffort,
          meals: nextMeals.slice(0, 21),
          groceries: nextGroceries.slice(0, 60),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      notifySuccess('تم حفظ خطة الوجبات.', 'Meal plan updated.');
    } catch (err) {
      reportFirestoreError(err, OperationType.WRITE, `users/${uid}/meal_plans/${weekKey}`);
      notifyError(err, 'تعذر حفظ خطة الوجبات حالياً.', 'Could not save meal plan.');
    } finally {
      setSavingPlan(false);
    }
  };

  const applyBudgetPreset = async () => {
    const presetMeals: MealSlot[] =
      budgetTier === 'tight' && prepEffort === 'minimal'
        ? [
            { day: lang === 'ar' ? 'السبت' : 'Sat', meal: lang === 'ar' ? 'عدس أو شوربة خضار + خبز' : 'Lentil soup + bread' },
            { day: lang === 'ar' ? 'الأحد' : 'Sun', meal: lang === 'ar' ? 'مكرونة بصلصة طماطم وتونة' : 'Pasta with tomato & tuna' },
            { day: lang === 'ar' ? 'الإثنين' : 'Mon', meal: lang === 'ar' ? 'أرز + بيض مسلوق وسلطة' : 'Rice, boiled eggs & salad' },
            { day: lang === 'ar' ? 'الثلاثاء' : 'Tue', meal: lang === 'ar' ? 'فاصوليا/فول مع خضار' : 'Beans stew with vegetables' },
            { day: lang === 'ar' ? 'الأربعاء' : 'Wed', meal: lang === 'ar' ? 'صينية بطاطس سريعة' : 'Simple baked potato tray' },
            { day: lang === 'ar' ? 'الخميس' : 'Thu', meal: lang === 'ar' ? 'بقايا الأسبوع / سندويتشات جبن' : 'Leftovers / cheese sandwiches' },
            { day: lang === 'ar' ? 'الجمعة' : 'Fri', meal: lang === 'ar' ? 'دجاج أو بروتين اقتصادي + أرز' : 'Simple chicken & rice' },
          ]
        : [
            { day: lang === 'ar' ? 'السبت' : 'Sat', meal: lang === 'ar' ? 'دجاج مشوي سريع + بطاطس' : 'Sheet-pan chicken & potatoes' },
            { day: lang === 'ar' ? 'الأحد' : 'Sun', meal: lang === 'ar' ? 'بواقي السبت + سلطة خضراء' : 'Leftovers + green salad' },
            { day: lang === 'ar' ? 'الإثنين' : 'Mon', meal: lang === 'ar' ? 'شوفان أو بيض وخبز + شوربة' : 'Eggs/oats + vegetable soup' },
            { day: lang === 'ar' ? 'الثلاثاء' : 'Tue', meal: lang === 'ar' ? 'مكرونة سريعة بالخضار' : 'Quick veggie pasta' },
            { day: lang === 'ar' ? 'الأربعاء' : 'Wed', meal: lang === 'ar' ? 'كفتة أو بقوليات مطبوخة' : 'Cooked legumes or patties' },
            { day: lang === 'ar' ? 'الخميس' : 'Thu', meal: lang === 'ar' ? 'أرز + خضار سوتيه' : 'Rice + sautéed vegetables' },
            { day: lang === 'ar' ? 'الجمعة' : 'Fri', meal: lang === 'ar' ? 'وجبة عائلية دافئة حسب المتاح' : 'Warm family meal as available' },
          ];

    const presetGroceries: GroceryItem[] =
      budgetTier === 'tight'
        ? [
            { name: lang === 'ar' ? 'عدس / بقوليات جافة' : 'Dry lentils / beans', checked: false },
            { name: lang === 'ar' ? 'أرز ومكرونة' : 'Rice & pasta', checked: false },
            { name: lang === 'ar' ? 'بيض' : 'Eggs', checked: false },
            { name: lang === 'ar' ? 'بطاطس وطماطم وبصل' : 'Potatoes, tomatoes, onions', checked: false },
            { name: lang === 'ar' ? 'خبز وجبن' : 'Bread & cheese', checked: false },
          ]
        : [
            { name: lang === 'ar' ? 'دجاج أو بروتين أسبوعي' : 'Weekly protein / chicken', checked: false },
            { name: lang === 'ar' ? 'خضار موسمية طازجة' : 'Seasonal fresh vegetables', checked: false },
            { name: lang === 'ar' ? 'بيض وألبان' : 'Eggs & dairy', checked: false },
            { name: lang === 'ar' ? 'أرز ومكرونة وشوفان' : 'Rice, pasta & oats', checked: false },
          ];

    setMeals(presetMeals);
    setGroceries(presetGroceries);
    await persistPlan(presetMeals, presetGroceries);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold">
              {lang === 'ar' ? 'تخطيط الوجبات حسب الميزانية والطاقة' : 'Budget & Energy-Aware Meal Plan'}
            </h2>
            <p className="text-xs text-[#6E6670]">
              {lang === 'ar'
                ? 'اقتراحات اقتصادية وسريعة التحضير دون افتراض ميزانية كبيرة أو وقت طويل في المطبخ.'
                : 'Low-cost, low-effort weekly templates designed around tight budgets and busy schedules.'}
            </p>
          </div>
          <button
            type="button"
            disabled={savingPlan}
            onClick={applyBudgetPreset}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-xs font-semibold"
          >
            {savingPlan
              ? lang === 'ar'
                ? 'جاري التوليد...'
                : 'Generating...'
              : lang === 'ar'
              ? 'توليد اقتراح أسبوعي'
              : 'Generate Weekly Template'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">{lang === 'ar' ? 'الميزانية المتاحة' : 'Budget Level'}</label>
            <div className="grid grid-cols-3 gap-2">
              {(['tight', 'moderate', 'flexible'] as const).map((tier) => (
                <button
                  key={tier}
                  onClick={() => setBudgetTier(tier)}
                  className={`min-h-[38px] px-2 rounded-xl text-xs font-medium border ${
                    budgetTier === tier
                      ? 'bg-[#633B52] text-white border-[#633B52]'
                      : 'bg-[#F8F3EF] dark:bg-[#19161A] border-[#EAD8DC] dark:border-[#3A323B]'
                  }`}
                >
                  {tier === 'tight'
                    ? lang === 'ar'
                      ? 'اقتصادية'
                      : 'Tight'
                    : tier === 'moderate'
                    ? lang === 'ar'
                      ? 'متوسطة'
                      : 'Moderate'
                    : lang === 'ar'
                    ? 'مرنة'
                    : 'Flexible'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold">{lang === 'ar' ? 'طاقة الطبخ' : 'Prep Effort'}</label>
            <div className="grid grid-cols-2 gap-2">
              {(['minimal', 'standard'] as const).map((eff) => (
                <button
                  key={eff}
                  onClick={() => setPrepEffort(eff)}
                  className={`min-h-[38px] px-2 rounded-xl text-xs font-medium border ${
                    prepEffort === eff
                      ? 'bg-[#633B52] text-white border-[#633B52]'
                      : 'bg-[#F8F3EF] dark:bg-[#19161A] border-[#EAD8DC] dark:border-[#3A323B]'
                  }`}
                >
                  {eff === 'minimal'
                    ? lang === 'ar'
                      ? 'سريع وبأقل جهد'
                      : 'Minimal Effort'
                    : lang === 'ar'
                    ? 'تحضير عادي'
                    : 'Standard'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold">{lang === 'ar' ? 'جدول الوجبات' : 'Weekly Meals'}</h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={newMealDay}
              onChange={(e) => setNewMealDay(e.target.value)}
              placeholder={lang === 'ar' ? 'اليوم' : 'Day'}
              className="w-24 min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
            />
            <input
              type="text"
              value={newMealName}
              onChange={(e) => setNewMealName(e.target.value)}
              placeholder={lang === 'ar' ? 'اسم الوجبة...' : 'Meal...'}
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
            />
            <button
              onClick={() => {
                if (!newMealDay.trim() || !newMealName.trim()) return;
                const next = [...meals, { day: newMealDay.trim(), meal: newMealName.trim() }];
                setMeals(next);
                setNewMealDay('');
                setNewMealName('');
                persistPlan(next, groceries);
              }}
              className="min-h-[40px] px-3 rounded-xl bg-[#633B52] text-white text-xs font-semibold"
            >
              {lang === 'ar' ? 'إضافة' : 'Add'}
            </button>
          </div>
          <div className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B]">
            {meals.map((m, i) => (
              <div key={i} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <div>
                  <span className="font-semibold text-[#633B52] dark:text-[#EAD8DC] me-2">{m.day}:</span>
                  <span>{m.meal}</span>
                </div>
                <button
                  onClick={() => {
                    const next = meals.filter((_, idx) => idx !== i);
                    setMeals(next);
                    persistPlan(next, groceries);
                  }}
                  className="text-[#6E6670] hover:text-[#B91C1C]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold">{lang === 'ar' ? 'قائمة المشتريات' : 'Grocery List'}</h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={newGrocery}
              onChange={(e) => setNewGrocery(e.target.value)}
              placeholder={lang === 'ar' ? 'أضيفي صنفاً للمشتريات...' : 'Add grocery item...'}
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
            />
            <button
              onClick={() => {
                if (!newGrocery.trim()) return;
                const next = [...groceries, { name: newGrocery.trim(), checked: false }];
                setGroceries(next);
                setNewGrocery('');
                persistPlan(meals, next);
              }}
              className="min-h-[40px] px-3 rounded-xl bg-[#633B52] text-white text-xs font-semibold"
            >
              {lang === 'ar' ? 'إضافة' : 'Add'}
            </button>
          </div>
          <div className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B]">
            {groceries.map((g, i) => (
              <div key={i} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <button
                  onClick={() => {
                    const next = groceries.map((item, idx) =>
                      idx === i ? { ...item, checked: !item.checked } : item
                    );
                    setGroceries(next);
                    persistPlan(meals, next);
                  }}
                  className="flex items-center gap-2.5 text-start flex-1"
                >
                  {g.checked ? (
                    <CheckSquare className="w-4 h-4 text-[#633B52]" />
                  ) : (
                    <Square className="w-4 h-4 text-[#6E6670]" />
                  )}
                  <span className={g.checked ? 'line-through text-[#6E6670]' : ''}>{g.name}</span>
                </button>
                <button
                  onClick={() => {
                    const next = groceries.filter((_, idx) => idx !== i);
                    setGroceries(next);
                    persistPlan(meals, next);
                  }}
                  className="text-[#6E6670] hover:text-[#B91C1C]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
