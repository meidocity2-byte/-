import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Plus,
  ReceiptText,
  Boxes,
  AlertTriangle,
  ArrowLeft,
  TrendingUp,
  Wallet,
  ArrowDownRight,
  BarChart3,
  ShoppingBag,
  Database,
  LayoutDashboard,
  ChevronLeft,
} from 'lucide-react';
import {
  formatCurrency,
  formatDateAr,
  formatNumber,
  INVOICE_STATUS_COLORS,
  INVOICE_STATUS_LABELS,
} from '../lib/utils';
import type { NavSection, WorkspaceData } from '../types';

interface DashboardViewProps {
  workspace: WorkspaceData;
  onNavigate: (section: NavSection) => void;
  onNewInvoice: (type: 'sale' | 'purchase') => void;
  onPreviewInvoice: (invoiceId: string) => void;
  onSeedSample: () => void;
  seeding: boolean;
}

export function DashboardView({
  workspace,
  onNavigate,
  onNewInvoice,
  onPreviewInvoice,
  onSeedSample,
  seeding,
}: DashboardViewProps) {
  const { config, invoices, products, contacts, transactions } = workspace;
  const currency = config.currency;

  const stats = useMemo(() => {
    const activeSales = invoices.filter((i) => i.type === 'sale' && i.status !== 'cancelled' && i.status !== 'draft');
    const activePurchases = invoices.filter((i) => i.type === 'purchase' && i.status !== 'cancelled' && i.status !== 'draft');

    const totalSales = activeSales.reduce((s, i) => s + i.totalAmount, 0);
    const totalPurchases = activePurchases.reduce((s, i) => s + i.totalAmount, 0);
    const receivables = activeSales.reduce((s, i) => s + i.remainingAmount, 0);
    const payables = activePurchases.reduce((s, i) => s + i.remainingAmount, 0);

    const totalIncome = transactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const totalExpenses = transactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const netCashProfit = totalIncome - totalExpenses;

    const inventoryValue = products.reduce((s, p) => s + Math.max(0, p.quantity) * p.costPrice, 0);
    const lowStockProducts = products.filter((p) => p.quantity <= p.minStock);

    return {
      totalSales,
      totalPurchases,
      receivables,
      payables,
      totalIncome,
      totalExpenses,
      netCashProfit,
      inventoryValue,
      lowStockProducts,
      customersCount: contacts.filter((c) => c.type === 'customer').length,
      suppliersCount: contacts.filter((c) => c.type === 'supplier').length,
    };
  }, [invoices, products, contacts, transactions]);

  const chartData = useMemo(() => {
    const months: Array<{ key: string; label: string; income: number; expense: number }> = [];
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('ar-EG', { month: 'short' });
      months.push({ key, label, income: 0, expense: 0 });
    }
    const map = new Map(months.map((m) => [m.key, m]));
    for (const tx of transactions) {
      const key = tx.date.slice(0, 7);
      const bucket = map.get(key);
      if (!bucket) continue;
      if (tx.type === 'income') bucket.income += tx.amount;
      else bucket.expense += tx.amount;
    }
    return months;
  }, [transactions]);

  const isEmpty = invoices.length === 0 && products.length === 0 && transactions.length === 0;
  const recentInvoices = invoices.slice(0, 5);

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="hidden sm:flex w-11 h-11 rounded-xl bg-[#0F172A] text-white items-center justify-center shrink-0">
            <LayoutDashboard className="w-5 h-5 text-[#E6C98F]" strokeWidth={1.85} />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
              لوحة التحكم التنفيذية
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {config.companyName} · ملخص الأداء المالي والمخزني
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNewInvoice('purchase')}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-3.5 sm:px-4 rounded-lg border border-slate-300 bg-white text-[#0F172A] text-xs sm:text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4 text-slate-600 shrink-0" strokeWidth={1.9} />
            فاتورة مشتريات
          </button>
          <button
            type="button"
            onClick={() => onNewInvoice('sale')}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-3.5 sm:px-5 rounded-lg bg-[#0F172A] text-white text-xs sm:text-sm font-semibold hover:bg-[#1E293B] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" strokeWidth={2.2} />
            فاتورة مبيعات
          </button>
        </div>
      </div>

      {/* Onboarding Banner */}
      {isEmpty && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#A87C44] flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" strokeWidth={1.9} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A] mb-1">
                مرحباً بك في نظام JAGUAR
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                حسابك جاهز ومؤمّن سحابياً. يمكنك البدء بإضافة أصنافك وفواتيرك مباشرة، أو تحميل بيانات تجريبية بنقرة واحدة لاستكشاف التقارير وفواتير PDF.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={onSeedSample}
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg border border-[#A87C44] text-[#0F172A] bg-amber-50/50 hover:bg-amber-50 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 shrink-0"
          >
            <Database className="w-4 h-4 text-[#A87C44]" />
            {seeding ? 'جاري التحميل...' : 'تحميل بيانات تجريبية'}
          </button>
        </div>
      )}

      {/* Primary KPI Grid with Framed Icons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">إجمالي المبيعات</span>
            <span className="w-9 h-9 rounded-lg bg-slate-100 text-[#0F172A] flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4 text-[#A87C44]" strokeWidth={2} />
            </span>
          </div>
          <div className="font-mono text-xl sm:text-2xl font-bold text-[#0F172A] tabular-nums mt-3">
            {formatCurrency(stats.totalSales, currency)}
          </div>
          <div className="text-xs text-slate-500 mt-2">
            المستحق تحصيله: <span className="font-mono tabular-nums text-[#B45309] font-semibold">{formatCurrency(stats.receivables, currency)}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">صافي التدفق النقدي</span>
            <span className="w-9 h-9 rounded-lg bg-teal-50 text-[#0F766E] flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" strokeWidth={2} />
            </span>
          </div>
          <div
            className={`font-mono text-xl sm:text-2xl font-bold tabular-nums mt-3 ${
              stats.netCashProfit >= 0 ? 'text-[#0F766E]' : 'text-[#BE123C]'
            }`}
          >
            {formatCurrency(stats.netCashProfit, currency)}
          </div>
          <div className="text-xs text-slate-500 mt-2">
            الإيرادات: <span className="font-mono tabular-nums font-medium">{formatCurrency(stats.totalIncome, currency)}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">إجمالي المصروفات</span>
            <span className="w-9 h-9 rounded-lg bg-rose-50 text-[#BE123C] flex items-center justify-center shrink-0">
              <ArrowDownRight className="w-4 h-4" strokeWidth={2} />
            </span>
          </div>
          <div className="font-mono text-xl sm:text-2xl font-bold text-[#BE123C] tabular-nums mt-3">
            {formatCurrency(stats.totalExpenses, currency)}
          </div>
          <div className="text-xs text-slate-500 mt-2">
            المشتريات: <span className="font-mono tabular-nums font-medium">{formatCurrency(stats.totalPurchases, currency)}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">قيمة المخزون الحالية</span>
            <span className="w-9 h-9 rounded-lg bg-amber-50 text-[#A87C44] flex items-center justify-center shrink-0">
              <Boxes className="w-4 h-4" strokeWidth={2} />
            </span>
          </div>
          <div className="font-mono text-xl sm:text-2xl font-bold text-[#0F172A] tabular-nums mt-3">
            {formatCurrency(stats.inventoryValue, currency)}
          </div>
          <div className="text-xs text-slate-500 mt-2">
            {formatNumber(products.length)} صنف · {formatNumber(stats.customersCount)} عميل · {formatNumber(stats.suppliersCount)} مورد
          </div>
        </div>
      </div>

      {/* Main Analytics + Alerts Split */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 sm:gap-6">
        {/* Cashflow Chart */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-slate-100 text-[#0F172A] flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4 text-[#A87C44]" strokeWidth={2} />
              </span>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#0F172A]">
                  حركة الإيرادات والمصروفات (آخر 6 أشهر)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  مقارنة شهرية فعلية حسب سجل العمليات المالية
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0F766E] inline-block" />
                إيرادات
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#BE123C] inline-block" />
                مصروفات
              </span>
            </div>
          </div>

          <div className="h-56 sm:h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={{ stroke: '#E5E7EB' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={50}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    formatCurrency(Number(value) || 0, currency),
                    name === 'income' ? 'الإيرادات' : 'المصروفات',
                  ]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E5E7EB',
                    fontSize: '12px',
                    direction: 'rtl',
                  }}
                />
                <Bar dataKey="income" name="income" fill="#0F766E" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Bar dataKey="expense" name="expense" fill="#BE123C" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm sm:text-base font-bold text-[#0F172A] flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-amber-50 text-[#B45309] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" strokeWidth={2} />
              </span>
              تنبيهات المخزون
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="text-xs font-semibold text-[#0F172A] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              المخازن
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          {stats.lowStockProducts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-[#0F766E] flex items-center justify-center mb-3">
                <Boxes className="w-6 h-6" strokeWidth={1.8} />
              </div>
              <p className="text-sm font-bold text-[#0F172A]">
                مستويات المخزون ممتازة
              </p>
              <p className="text-xs text-slate-500 mt-1">
                لا توجد أصناف وصلت إلى حد إعادة الطلب حالياً.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.lowStockProducts.slice(0, 6).map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] truncate">{p.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      الحد الأدنى: <span className="font-mono tabular-nums">{formatNumber(p.minStock)}</span> {p.unit}
                    </p>
                  </div>
                  <div className="text-end shrink-0">
                    <span className="font-mono text-sm font-bold text-[#BE123C] tabular-nums block">
                      {formatNumber(p.quantity)}
                    </span>
                    <span className="text-[11px] text-[#B45309] font-medium">كمية منخفضة</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Invoices (Cards on Mobile, Table on Desktop) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 className="text-sm sm:text-base font-bold text-[#0F172A] flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-slate-100 text-[#0F172A] flex items-center justify-center shrink-0">
              <ReceiptText className="w-4 h-4 text-[#A87C44]" strokeWidth={2} />
            </span>
            أحدث الفواتير
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('invoices')}
            className="text-xs font-semibold text-[#0F172A] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            عرض الكل
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentInvoices.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <ReceiptText className="w-6 h-6" strokeWidth={1.7} />
            </div>
            <p className="text-sm font-semibold text-slate-700">لا توجد فواتير مسجلة بعد</p>
            <button
              type="button"
              onClick={() => onNewInvoice('sale')}
              className="mt-4 h-10 px-5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-[#1E293B] cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              إصدار أول فاتورة
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Stacked Invoice Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {recentInvoices.map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => onPreviewInvoice(inv.id)}
                  className="w-full p-4 flex items-center justify-between gap-3 text-start hover:bg-slate-50 active:bg-slate-100 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#0F172A] flex items-center justify-center shrink-0">
                      <ReceiptText className="w-4 h-4 text-[#A87C44]" strokeWidth={1.9} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0F172A] truncate">{inv.contactName}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-semibold text-slate-700">{inv.invoiceNumber}</span>
                        <span>·</span>
                        <span>{formatDateAr(inv.issueDate)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-end">
                      <div className="font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                        {formatCurrency(inv.totalAmount, currency)}
                      </div>
                      <div className={`text-[11px] font-semibold mt-0.5 ${INVOICE_STATUS_COLORS[inv.status]}`}>
                        {INVOICE_STATUS_LABELS[inv.status]}
                      </div>
                    </div>
                    <ChevronLeft className="w-4 h-4 text-slate-400" />
                  </div>
                </button>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-3 px-5 text-start font-medium">رقم الفاتورة</th>
                    <th className="py-3 px-4 text-start font-medium">الجهة</th>
                    <th className="py-3 px-4 text-start font-medium">النوع</th>
                    <th className="py-3 px-4 text-start font-medium">التاريخ</th>
                    <th className="py-3 px-4 text-start font-medium">الحالة</th>
                    <th className="py-3 px-5 text-end font-medium">الإجمالي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentInvoices.map((inv) => (
                    <tr
                      key={inv.id}
                      onClick={() => onPreviewInvoice(inv.id)}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#0F172A] whitespace-nowrap">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3.5 px-4 text-[#0F172A] font-medium whitespace-nowrap">
                        {inv.contactName}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {inv.type === 'sale' ? 'مبيعات' : 'مشتريات'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateAr(inv.issueDate)}
                      </td>
                      <td className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap ${INVOICE_STATUS_COLORS[inv.status]}`}>
                        {INVOICE_STATUS_LABELS[inv.status]}
                      </td>
                      <td className="py-3.5 px-5 text-end font-mono font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                        {formatCurrency(inv.totalAmount, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
