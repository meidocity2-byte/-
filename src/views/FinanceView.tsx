import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  Plus,
  Trash2,
  Edit3,
  X,
  Download,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  BarChart3,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  exportCsvWithBom,
  formatCurrency,
  formatDateAr,
  INCOME_CATEGORIES,
  PAYMENT_METHOD_LABELS,
  todayISO,
} from '../lib/utils';
import type {
  CompanyConfig,
  Invoice,
  PaymentMethod,
  Transaction,
  TransactionType,
} from '../types';

interface FinanceViewProps {
  transactions: Transaction[];
  invoices: Invoice[];
  config: CompanyConfig;
  onSaveTransaction: (data: Omit<Transaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<Transaction>;
  onDeleteTransaction: (tx: Transaction) => void;
}

export function FinanceView({
  transactions,
  invoices,
  config,
  onSaveTransaction,
  onDeleteTransaction,
}: FinanceViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    type: 'expense' as TransactionType,
    category: EXPENSE_CATEGORIES[0],
    amount: '',
    date: todayISO(),
    paymentMethod: 'bank' as PaymentMethod,
    description: '',
    notes: '',
  });

  const summary = useMemo(() => {
    const income = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const netProfit = income - expense;

    const activeSales = invoices.filter((i) => i.type === 'sale' && i.status !== 'cancelled' && i.status !== 'draft');
    const salesRevenueBeforeTax = activeSales.reduce((s, i) => s + Math.max(0, i.subtotal - i.discountAmount), 0);
    const salesCost = activeSales.reduce((s, i) => s + i.costTotal, 0);
    const grossMargin = salesRevenueBeforeTax - salesCost;

    // Expense breakdown by category
    const catMap = new Map<string, number>();
    for (const t of transactions) {
      if (t.type !== 'expense') continue;
      catMap.set(t.category, (catMap.get(t.category) || 0) + t.amount);
    }
    const expenseBreakdown = Array.from(catMap.entries())
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 6);

    return { income, expense, netProfit, grossMargin, expenseBreakdown };
  }, [transactions, invoices]);

  const filtered = useMemo(
    () => (typeFilter === 'all' ? transactions : transactions.filter((t) => t.type === typeFilter)),
    [transactions, typeFilter]
  );

  const openModal = (t: TransactionType, existing?: Transaction) => {
    if (existing) {
      setEditing(existing);
      setForm({
        type: existing.type,
        category: existing.category,
        amount: String(existing.amount),
        date: existing.date,
        paymentMethod: existing.paymentMethod,
        description: existing.description,
        notes: existing.notes,
      });
    } else {
      setEditing(null);
      setForm({
        type: t,
        category: t === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0],
        amount: '',
        date: todayISO(),
        paymentMethod: 'bank',
        description: '',
        notes: '',
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!amount || amount <= 0 || !form.description.trim()) return;
    setSaving(true);
    try {
      await onSaveTransaction(
        {
          type: form.type,
          category: form.category,
          amount,
          date: form.date,
          paymentMethod: form.paymentMethod,
          referenceType: editing?.referenceType || 'manual',
          referenceId: editing?.referenceId || '',
          description: form.description,
          notes: form.notes,
        },
        editing?.id
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    exportCsvWithBom(
      `JAGUAR-finance-${todayISO()}.csv`,
      ['التاريخ', 'النوع', 'التصنيف', 'البيان', 'طريقة الدفع', 'المبلغ'],
      filtered.map((t) => [
        t.date,
        t.type === 'income' ? 'إيراد' : 'مصروف',
        t.category,
        t.description,
        PAYMENT_METHOD_LABELS[t.paymentMethod],
        t.amount,
      ])
    );
  };

  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="hidden sm:flex w-11 h-11 rounded-xl bg-[#0F172A] text-white items-center justify-center shrink-0">
            <Wallet className="w-5 h-5 text-[#E6C98F]" strokeWidth={1.85} />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
              المصروفات والإيرادات والأرباح
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              تحليل صافي الربح النقدي وهامش ربح المبيعات وتصنيف المصروفات
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-2 h-10 sm:h-11 px-4 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs sm:text-sm font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            تصدير CSV
          </button>
          <button
            type="button"
            onClick={() => openModal('expense')}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-3 sm:px-4 rounded-lg border border-rose-200 bg-white text-[#BE123C] text-xs sm:text-sm font-semibold hover:bg-rose-50 cursor-pointer whitespace-nowrap"
          >
            <ArrowDownRight className="w-4 h-4 shrink-0" />
            تسجيل مصروف
          </button>
          <button
            type="button"
            onClick={() => openModal('income')}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-3 sm:px-5 rounded-lg bg-[#0F172A] text-white text-xs sm:text-sm font-semibold hover:bg-[#1E293B] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            تسجيل إيراد
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">إجمالي الإيرادات</span>
            <span className="w-9 h-9 rounded-lg bg-teal-50 text-[#0F766E] flex items-center justify-center shrink-0">
              <ArrowUpRight className="w-4 h-4" strokeWidth={2} />
            </span>
          </div>
          <div className="font-mono text-xl sm:text-2xl font-bold text-[#0F766E] tabular-nums mt-3">
            {formatCurrency(summary.income, config.currency)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">إجمالي المصروفات</span>
            <span className="w-9 h-9 rounded-lg bg-rose-50 text-[#BE123C] flex items-center justify-center shrink-0">
              <ArrowDownRight className="w-4 h-4" strokeWidth={2} />
            </span>
          </div>
          <div className="font-mono text-xl sm:text-2xl font-bold text-[#BE123C] tabular-nums mt-3">
            {formatCurrency(summary.expense, config.currency)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">صافي الربح النقدي</span>
            <span className="w-9 h-9 rounded-lg bg-slate-100 text-[#0F172A] flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4 text-[#A87C44]" strokeWidth={2} />
            </span>
          </div>
          <div className={`font-mono text-xl sm:text-2xl font-bold tabular-nums mt-3 ${summary.netProfit >= 0 ? 'text-[#0F766E]' : 'text-[#BE123C]'}`}>
            {formatCurrency(summary.netProfit, config.currency)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">مجمل ربح الفواتير</span>
            <span className="w-9 h-9 rounded-lg bg-amber-50 text-[#A87C44] flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" strokeWidth={2} />
            </span>
          </div>
          <div className="font-mono text-xl sm:text-2xl font-bold text-[#0F172A] tabular-nums mt-3">
            {formatCurrency(summary.grossMargin, config.currency)}
          </div>
        </div>
      </div>

      {/* Expense Breakdown Chart */}
      {summary.expenseBreakdown.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <h2 className="text-sm sm:text-base font-bold text-[#0F172A] mb-4 flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-slate-100 text-[#0F172A] flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4 text-[#A87C44]" strokeWidth={2} />
            </span>
            توزيع المصروفات حسب التصنيف
          </h2>
          <div className="h-56 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.expenseBreakdown} layout="vertical" margin={{ left: 20, right: 20, top: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#64748B', fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#0F172A', fontSize: 12 }} width={110} />
                <Tooltip
                  formatter={(v: unknown) => [formatCurrency(Number(v) || 0, config.currency), 'المبلغ']}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', fontSize: '12px', direction: 'rtl' }}
                />
                <Bar dataKey="amount" fill="#0F172A" radius={[0, 4, 4, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Filter + Transactions List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm sm:text-base font-bold text-[#0F172A]">سجل القيود والعمليات</h2>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
            {([['all', 'الكل'], ['income', 'الإيرادات'], ['expense', 'المصروفات']] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTypeFilter(val)}
                className={`h-8 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  typeFilter === val ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 sm:p-12 text-center">
            <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Wallet className="w-6 h-6" strokeWidth={1.7} />
            </div>
            <p className="text-sm font-medium text-slate-500">لا توجد عمليات مالية مسجلة حالياً.</p>
          </div>
        ) : (
          <>
            {/* Mobile Transaction Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map((t) => {
                const isInc = t.type === 'income';
                return (
                  <div key={t.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          isInc ? 'bg-teal-50 text-[#0F766E]' : 'bg-rose-50 text-[#BE123C]'
                        }`}
                      >
                        {isInc ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#0F172A] truncate">{t.description}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {t.category} · {PAYMENT_METHOD_LABELS[t.paymentMethod]}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{formatDateAr(t.date)}</div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className={`font-mono text-sm font-bold tabular-nums ${isInc ? 'text-[#0F766E]' : 'text-[#BE123C]'}`}>
                        {isInc ? '+' : '-'} {formatCurrency(t.amount, config.currency)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openModal(t.type, t)}
                          aria-label="تعديل العملية"
                          className="h-8 w-8 rounded-lg border border-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(t)}
                          aria-label="حذف العملية"
                          className="h-8 w-8 rounded-lg border border-slate-200 text-slate-400 hover:text-[#BE123C] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-3 px-4 text-start font-medium">التاريخ</th>
                    <th className="py-3 px-4 text-start font-medium">البيان</th>
                    <th className="py-3 px-3 text-start font-medium">التصنيف</th>
                    <th className="py-3 px-3 text-start font-medium">طريقة الدفع</th>
                    <th className="py-3 px-4 text-end font-medium">المبلغ</th>
                    <th className="py-3 px-4 text-center font-medium">إدارة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">{formatDateAr(t.date)}</td>
                      <td className="py-3 px-4 font-medium text-[#0F172A]">{t.description}</td>
                      <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">{t.category}</td>
                      <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">{PAYMENT_METHOD_LABELS[t.paymentMethod]}</td>
                      <td className={`py-3 px-4 text-end font-mono font-bold tabular-nums whitespace-nowrap ${t.type === 'income' ? 'text-[#0F766E]' : 'text-[#BE123C]'}`}>
                        {t.type === 'income' ? '+' : '-'} {formatCurrency(t.amount, config.currency)}
                      </td>
                      <td className="py-2 px-4">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => openModal(t.type, t)}
                            aria-label="تعديل العملية"
                            className="h-9 w-9 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTransaction(t)}
                            aria-label="حذف العملية"
                            className="h-9 w-9 rounded-lg text-slate-400 hover:text-[#BE123C] hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleSubmit} className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 p-6 pb-safe space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A]">
                {editing ? 'تعديل قيد مالي' : form.type === 'income' ? 'تسجيل إيراد جديد' : 'تسجيل مصروف جديد'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-2 -m-2 text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">النوع</label>
                <select
                  value={form.type}
                  onChange={(e) => {
                    const nextType = e.target.value as TransactionType;
                    setForm({ ...form, type: nextType, category: nextType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0] });
                  }}
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm"
                >
                  <option value="expense">مصروف</option>
                  <option value="income">إيراد</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">التصنيف</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm">
                  {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">المبلغ *</label>
                <input type="number" step="0.01" min="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">التاريخ *</label>
                <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">طريقة الدفع</label>
              <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as PaymentMethod })} className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm">
                <option value="bank">تحويل بنكي</option>
                <option value="cash">نقداً</option>
                <option value="card">بطاقة</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">الوصف / البيان *</label>
              <input type="text" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="مثال: فاتورة كهرباء المكتب" className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="h-11 px-4 rounded-lg border border-slate-300 text-sm font-medium cursor-pointer">إلغاء</button>
              <button type="submit" disabled={saving} className="h-11 px-5 rounded-lg bg-[#0F172A] text-white text-sm font-medium cursor-pointer disabled:opacity-60">
                {saving ? 'جاري الحفظ...' : 'حفظ العملية'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
