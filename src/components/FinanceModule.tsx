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
} from 'firebase/firestore';
import { Download, Plus, Trash2, TrendingDown, TrendingUp, PiggyBank } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { buildFinanceCsv } from '../lib/csvExport';
import { OperationType, db, reportFirestoreError } from '../lib/firebase';
import type { FinanceEntry, FinanceEntryType } from '../types';

const EXPENSE_CATEGORIES = [
  { id: 'kids', ar: 'مصروفات الأبناء', en: 'Children Needs' },
  { id: 'home', ar: 'احتياجات المنزل', en: 'Home & Groceries' },
  { id: 'bills', ar: 'فواتير والتزامات', en: 'Bills & Rent' },
  { id: 'transport', ar: 'مواصلات', en: 'Transport' },
  { id: 'health', ar: 'صحة', en: 'Healthcare' },
  { id: 'personal', ar: 'مساحتي الشخصية', en: 'Personal' },
];

const INCOME_CATEGORIES = [
  { id: 'salary', ar: 'راتب / عمل', en: 'Salary / Work' },
  { id: 'freelance', ar: 'عمل حر / مشروع', en: 'Freelance / Project' },
  { id: 'support', ar: 'نفقة / دعم عائلي', en: 'Support / Allowance' },
  { id: 'other', ar: 'دخل آخر', en: 'Other Income' },
];

export const FinanceModule: React.FC = () => {
  const { user, profile, updateProfileDetails, notifyError, notifySuccess, lang } = useApp();
  const [entries, setEntries] = useState<FinanceEntry[]>([]);
  const [type, setType] = useState<FinanceEntryType>('expense');
  const [category, setCategory] = useState('home');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [budgetInput, setBudgetInput] = useState(String(profile?.monthlyBudget ?? 0));
  const [budgetSaved, setBudgetSaved] = useState(false);
  const [savingEntry, setSavingEntry] = useState(false);
  const [savingBudget, setSavingBudget] = useState(false);

  useEffect(() => {
    setBudgetInput(String(profile?.monthlyBudget ?? 0));
  }, [profile?.monthlyBudget]);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'users', user.uid, 'finance_entries'), orderBy('entryDate', 'desc'));
    return onSnapshot(
      q,
      (snap) => setEntries(snap.docs.map((d) => ({ id: d.id, ...d.data() } as FinanceEntry))),
      (err) => {
        reportFirestoreError(err, OperationType.LIST, `users/${user.uid}/finance_entries`);
        notifyError(err, 'تعذر تحميل السجل المالي حالياً.', 'Could not load finance entries right now.');
      }
    );
  }, [user, notifyError]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim() || savingEntry) return;
    const numAmount = Math.max(0, Number(amount) || 0);
    const numTarget = type === 'saving_goal' ? Math.max(0, Number(targetAmount) || 0) : 0;

    setSavingEntry(true);
    try {
      await addDoc(collection(db, 'users', user.uid, 'finance_entries'), {
        userId: user.uid,
        type,
        category,
        title: title.trim().slice(0, 160),
        amount: numAmount,
        ...(type === 'saving_goal' ? { targetAmount: numTarget } : {}),
        entryDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTitle('');
      setAmount('');
      setTargetAmount('');
      notifySuccess('تم حفظ البند المالي.', 'Financial entry saved.');
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, `users/${user.uid}/finance_entries`);
      notifyError(err, 'تعذر حفظ البند المالي.', 'Could not save financial entry.');
    } finally {
      setSavingEntry(false);
    }
  };

  const incrementSaving = async (entry: FinanceEntry, delta: number) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'finance_entries', entry.id), {
        amount: Math.max(0, entry.amount + delta),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/finance_entries/${entry.id}`);
      notifyError(err, 'تعذر تحديث هدف الادخار.', 'Could not update saving goal.');
    }
  };

  const removeEntry = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'finance_entries', id));
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `users/${user.uid}/finance_entries/${id}`);
      notifyError(err, 'تعذر حذف البند المالي.', 'Could not delete financial entry.');
    }
  };

  const summary = useMemo(() => {
    const income = entries.filter((e) => e.type === 'income').reduce((a, b) => a + b.amount, 0);
    const expenses = entries.filter((e) => e.type === 'expense').reduce((a, b) => a + b.amount, 0);
    const commitments = entries.filter((e) => e.type === 'commitment').reduce((a, b) => a + b.amount, 0);
    const savings = entries.filter((e) => e.type === 'saving_goal').reduce((a, b) => a + b.amount, 0);
    const net = income - expenses - commitments;

    const byCategory = EXPENSE_CATEGORIES.map((cat) => {
      const total = entries
        .filter((e) => (e.type === 'expense' || e.type === 'commitment') && e.category === cat.id)
        .reduce((a, b) => a + b.amount, 0);
      return { ...cat, total };
    });

    const totalOutflow = expenses + commitments;
    return { income, expenses, commitments, savings, net, byCategory, totalOutflow };
  }, [entries]);

  const catOptions = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const saveMonthlyBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingBudget) return;
    setSavingBudget(true);
    try {
      await updateProfileDetails({ monthlyBudget: Math.max(0, Number(budgetInput) || 0) });
      setBudgetSaved(true);
      setTimeout(() => setBudgetSaved(false), 2000);
    } catch {
      // handled via notifyError in context
    } finally {
      setSavingBudget(false);
    }
  };

  const exportCsv = () => {
    const csv = buildFinanceCsv(entries);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `single-mother-finance-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const budgetCap = profile?.monthlyBudget || 0;
  const budgetPct = budgetCap > 0 ? Math.min(100, Math.round((summary.totalOutflow / budgetCap) * 100)) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">{lang === 'ar' ? 'بيتي وفلوسي' : 'Home & Finance'}</h1>
          <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4]">
            {lang === 'ar'
              ? 'جميع الحسابات مبنية على الأرقام التي تدخلينها بنفسكِ دون أي ربط بحسابات بنكية خارجية.'
              : 'All totals are computed strictly from figures you enter—no external bank links required.'}
          </p>
        </div>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={exportCsv}
            className="min-h-[40px] px-4 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] bg-white dark:bg-[#231E24] text-xs font-semibold inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-[#633B52]" />
            <span>{lang === 'ar' ? 'تصدير السجل (CSV)' : 'Export CSV'}</span>
          </button>
        )}
      </div>

      {/* Monthly Budget Target */}
      <form
        onSubmit={saveMonthlyBudget}
        className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="space-y-1 flex-1">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>{lang === 'ar' ? 'سقف الميزانية الشهرية المستهدف' : 'Monthly Budget Target'}</span>
            {budgetCap > 0 && (
              <span className="font-mono-nums text-[#633B52] dark:text-[#EAD8DC]">
                {summary.totalOutflow.toLocaleString()} / {budgetCap.toLocaleString()} ({budgetPct}%)
              </span>
            )}
          </div>
          {budgetCap > 0 && (
            <div className="h-2 rounded-full bg-[#F8F3EF] dark:bg-[#19161A] overflow-hidden">
              <div
                className={`h-full transition-all ${budgetPct >= 95 ? 'bg-[#B91C1C]' : 'bg-[#633B52]'}`}
                style={{ width: `${budgetPct}%` }}
              />
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <input
            type="number"
            min={0}
            value={budgetInput}
            onChange={(e) => setBudgetInput(e.target.value)}
            placeholder={lang === 'ar' ? 'حد الميزانية' : 'Target'}
            className="w-32 min-h-[38px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-mono-nums"
          />
          <button
            type="submit"
            disabled={savingBudget}
            className="min-h-[38px] px-4 rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-xs font-semibold"
          >
            {budgetSaved ? (lang === 'ar' ? 'تم الحفظ' : 'Saved') : lang === 'ar' ? 'تحديث الحد' : 'Set Cap'}
          </button>
        </div>
      </form>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#6E6670]">
            <span>{lang === 'ar' ? 'إجمالي الدخل' : 'Total Income'}</span>
            <TrendingUp className="w-4 h-4 text-[#633B52]" />
          </div>
          <p className="text-2xl font-bold font-mono-nums text-[#633B52] dark:text-[#EAD8DC]">
            {summary.income.toLocaleString()}
          </p>
        </div>

        <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#6E6670]">
            <span>{lang === 'ar' ? 'المصروفات والالتزامات' : 'Expenses & Commitments'}</span>
            <TrendingDown className="w-4 h-4 text-[#C9826B]" />
          </div>
          <p className="text-2xl font-bold font-mono-nums">
            {summary.totalOutflow.toLocaleString()}
          </p>
        </div>

        <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-5 space-y-1">
          <span className="text-xs text-[#6E6670]">{lang === 'ar' ? 'المتبقي الصافي' : 'Net Balance'}</span>
          <p
            className={`text-2xl font-bold font-mono-nums ${
              summary.net < 0 ? 'text-[#B91C1C]' : 'text-[#343139] dark:text-[#F8F3EF]'
            }`}
          >
            {summary.net.toLocaleString()}
          </p>
        </div>

        <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#6E6670]">
            <span>{lang === 'ar' ? 'المدخرات المسجلة' : 'Saved Toward Goals'}</span>
            <PiggyBank className="w-4 h-4 text-[#633B52]" />
          </div>
          <p className="text-2xl font-bold font-mono-nums">{summary.savings.toLocaleString()}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Add Form */}
        <form
          onSubmit={handleAdd}
          className="lg:col-span-5 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4 h-fit"
        >
          <h2 className="text-base font-bold">{lang === 'ar' ? 'تسجيل بند مالي جديد' : 'Add Financial Entry'}</h2>

          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'expense', ar: 'مصروف', en: 'Expense' },
                { id: 'income', ar: 'دخل', en: 'Income' },
                { id: 'commitment', ar: 'التزام ثابت', en: 'Commitment' },
                { id: 'saving_goal', ar: 'هدف ادخار', en: 'Saving Goal' },
              ] as const
            ).map((opt) => (
              <button
                type="button"
                key={opt.id}
                onClick={() => {
                  setType(opt.id);
                  setCategory(opt.id === 'income' ? 'salary' : 'home');
                }}
                className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold ${
                  type === opt.id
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
            required
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={lang === 'ar' ? 'الوصف (مثلاً: إيجار، مستلزمات مدرسة، راتب)...' : 'Description...'}
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
          />

          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              required
              min={0}
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={type === 'saving_goal' ? (lang === 'ar' ? 'المبلغ الحالي' : 'Current saved') : lang === 'ar' ? 'المبلغ' : 'Amount'}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm font-mono-nums"
            />
            {type === 'saving_goal' ? (
              <input
                type="number"
                required
                min={1}
                step="any"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder={lang === 'ar' ? 'الهدف المطلوب' : 'Target'}
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm font-mono-nums"
              />
            ) : (
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
              >
                {catOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'ar' ? c.ar : c.en}
                  </option>
                ))}
              </select>
            )}
          </div>

          <input
            type="date"
            value={entryDate}
            onChange={(e) => setEntryDate(e.target.value)}
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs font-mono-nums"
          />

          <button
            type="submit"
            disabled={savingEntry}
            className="w-full min-h-[44px] rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{savingEntry ? (lang === 'ar' ? 'جاري الحفظ...' : 'Saving...') : lang === 'ar' ? 'حفظ البند' : 'Save Entry'}</span>
          </button>
        </form>

        {/* Breakdown & Ledger */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold">
              {lang === 'ar' ? 'تحليل توزيع المصروفات' : 'Spending Breakdown by Category'}
            </h3>
            {summary.totalOutflow === 0 ? (
              <p className="text-xs text-[#6E6670]">
                {lang === 'ar' ? 'أضيفي مصروفاتكِ ليظهر التحليل النسبي تلقائياً.' : 'Add expenses to view category breakdown.'}
              </p>
            ) : (
              <div className="space-y-3">
                {summary.byCategory
                  .filter((c) => c.total > 0)
                  .map((cat) => {
                    const pct = Math.round((cat.total / summary.totalOutflow) * 100);
                    return (
                      <div key={cat.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span>{lang === 'ar' ? cat.ar : cat.en}</span>
                          <span className="font-mono-nums">
                            {cat.total.toLocaleString()} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#F8F3EF] dark:bg-[#19161A] overflow-hidden">
                          <div className="h-full bg-[#633B52]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold">{lang === 'ar' ? 'السجل المالي وأهداف الادخار' : 'Ledger & Savings Goals'}</h3>
            {entries.length === 0 ? (
              <p className="text-xs text-[#6E6670]">
                {lang === 'ar' ? 'لا توجد قيود مالية مسجلة بعد.' : 'No entries recorded yet.'}
              </p>
            ) : (
              <div className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B] max-h-[380px] overflow-y-auto">
                {entries.map((e) => (
                  <div key={e.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <span>{e.title}</span>
                        <span className="text-xs text-[#6E6670] font-normal">
                          · {e.entryDate}
                        </span>
                      </div>
                      {e.type === 'saving_goal' && e.targetAmount ? (
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono-nums text-[#633B52] dark:text-[#EAD8DC]">
                            {e.amount.toLocaleString()} / {e.targetAmount.toLocaleString()}
                          </span>
                          <button
                            onClick={() => incrementSaving(e, 50)}
                            className="px-2 py-0.5 rounded bg-[#633B52]/10 text-[#633B52] dark:text-[#EAD8DC]"
                          >
                            +50
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-[#6E6670]">{e.type} · {e.category}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-sm font-bold font-mono-nums ${
                          e.type === 'income'
                            ? 'text-[#633B52] dark:text-[#EAD8DC]'
                            : 'text-[#343139] dark:text-[#F8F3EF]'
                        }`}
                      >
                        {e.type === 'income' ? '+' : ''}
                        {e.amount.toLocaleString()}
                      </span>
                      <button onClick={() => removeEntry(e.id)} className="text-[#6E6670] hover:text-[#B91C1C]">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
