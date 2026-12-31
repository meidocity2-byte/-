import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  FileDown,
  Trash2,
  X,
  Banknote,
  Ban,
  Download,
  MessageCircle,
  ReceiptText,
  ShoppingBag,
} from 'lucide-react';
import {
  exportCsvWithBom,
  formatCurrency,
  formatDateAr,
  formatNumber,
  INVOICE_STATUS_COLORS,
  INVOICE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  todayISO,
} from '../lib/utils';
import type {
  CompanyConfig,
  Contact,
  Invoice,
  InvoiceItem,
  InvoiceStatus,
  InvoiceType,
  PaymentMethod,
  Product,
  Warehouse,
} from '../types';

interface InvoicesViewProps {
  invoices: Invoice[];
  products: Product[];
  contacts: Contact[];
  warehouses: Warehouse[];
  config: CompanyConfig;
  initialNewType?: InvoiceType | null;
  onClearInitialNewType: () => void;
  onCreateInvoice: (payload: Omit<Invoice, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<Invoice>;
  onRecordPayment: (invoice: Invoice, amount: number, method: PaymentMethod) => Promise<void>;
  onCancelInvoice: (invoice: Invoice) => void;
  onDeleteInvoice: (invoice: Invoice) => void;
  onPreviewInvoice: (invoice: Invoice) => void;
}

export function InvoicesView({
  invoices,
  products,
  contacts,
  warehouses,
  config,
  initialNewType,
  onClearInitialNewType,
  onCreateInvoice,
  onRecordPayment,
  onCancelInvoice,
  onDeleteInvoice,
  onPreviewInvoice,
}: InvoicesViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | InvoiceType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceStatus>('all');
  const [search, setSearch] = useState('');

  // Create invoice modal state
  const [creating, setCreating] = useState(false);
  const [formOpen, setFormOpen] = useState(Boolean(initialNewType));
  const [formType, setFormType] = useState<InvoiceType>(initialNewType || 'sale');
  const [contactId, setContactId] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactAddress, setContactAddress] = useState('');
  const [contactTaxNumber, setContactTaxNumber] = useState('');
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id || '');
  const [issueDate, setIssueDate] = useState(todayISO());
  const [dueDate, setDueDate] = useState(todayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [taxRate, setTaxRate] = useState(config.vatRate);
  const [paidInput, setPaidInput] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [terms, setTerms] = useState(config.defaultTerms || '');
  const [asDraft, setAsDraft] = useState(false);
  const [items, setItems] = useState<InvoiceItem[]>([
    { productId: '', name: '', sku: '', unit: 'قطعة', quantity: 1, unitPrice: 0, costPrice: 0, discount: 0, total: 0 },
  ]);

  // Payment dialog state
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('bank');
  const [payLoading, setPayLoading] = useState(false);

  // Sync if triggered externally from dashboard
  React.useEffect(() => {
    if (initialNewType) {
      openCreateModal(initialNewType);
      onClearInitialNewType();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialNewType]);

  const openCreateModal = (t: InvoiceType) => {
    setFormType(t);
    setContactId('');
    setContactName('');
    setContactPhone('');
    setContactAddress('');
    setContactTaxNumber('');
    setWarehouseId(warehouses.find((w) => w.isDefault)?.id || warehouses[0]?.id || '');
    setIssueDate(todayISO());
    setDueDate(todayISO());
    setPaymentMethod('cash');
    setDiscountAmount(0);
    setTaxRate(config.vatRate);
    setPaidInput('');
    setNotes('');
    setTerms(config.defaultTerms || '');
    setAsDraft(false);
    setItems([
      { productId: '', name: '', sku: '', unit: 'قطعة', quantity: 1, unitPrice: 0, costPrice: 0, discount: 0, total: 0 },
    ]);
    setFormOpen(true);
  };

  const filteredContacts = useMemo(
    () => contacts.filter((c) => c.type === (formType === 'sale' ? 'customer' : 'supplier')),
    [contacts, formType]
  );

  const handleSelectContact = (id: string) => {
    setContactId(id);
    const found = contacts.find((c) => c.id === id);
    if (found) {
      setContactName(found.name);
      setContactPhone(found.phone);
      setContactAddress(found.address);
      setContactTaxNumber(found.taxNumber);
    }
  };

  const recalcItem = (item: InvoiceItem): InvoiceItem => {
    const gross = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
    const total = Math.max(0, Math.round((gross - (Number(item.discount) || 0)) * 100) / 100);
    return { ...item, total };
  };

  const handleProductPick = (index: number, prodId: string) => {
    const prod = products.find((p) => p.id === prodId);
    setItems((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        if (!prod) return { ...row, productId: '' };
        return recalcItem({
          ...row,
          productId: prod.id,
          name: prod.name,
          sku: prod.sku,
          unit: prod.unit,
          unitPrice: formType === 'sale' ? prod.salePrice : prod.costPrice,
          costPrice: prod.costPrice,
        });
      })
    );
  };

  const handleItemChange = (index: number, patch: Partial<InvoiceItem>) => {
    setItems((prev) =>
      prev.map((row, idx) => (idx === index ? recalcItem({ ...row, ...patch }) : row))
    );
  };

  const subtotal = useMemo(
    () => Math.round(items.reduce((s, it) => s + it.total, 0) * 100) / 100,
    [items]
  );
  const taxable = Math.max(0, subtotal - (Number(discountAmount) || 0));
  const taxAmount = Math.round(taxable * ((Number(taxRate) || 0) / 100) * 100) / 100;
  const totalAmount = Math.round((taxable + taxAmount) * 100) / 100;
  const costTotal = useMemo(
    () => Math.round(items.reduce((s, it) => s + it.costPrice * it.quantity, 0) * 100) / 100,
    [items]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter((it) => it.name.trim().length > 0 && it.quantity > 0);
    if (validItems.length === 0) return;

    const seq = formType === 'sale' ? config.nextInvoiceSeq : config.nextPurchaseSeq;
    const prefix = formType === 'sale' ? config.invoicePrefix : config.purchasePrefix;
    const invoiceNumber = `${prefix}-${seq}`;

    const parsedPaid = paidInput === '' ? totalAmount : Math.max(0, Math.min(totalAmount, Number(paidInput) || 0));
    const paidAmount = asDraft ? 0 : paymentMethod === 'credit' && paidInput === '' ? 0 : parsedPaid;
    const remainingAmount = Math.max(0, Math.round((totalAmount - paidAmount) * 100) / 100);
    const status: InvoiceStatus = asDraft
      ? 'draft'
      : remainingAmount <= 0.009
        ? 'paid'
        : paidAmount > 0
          ? 'partial'
          : 'unpaid';

    setCreating(true);
    try {
      const created = await onCreateInvoice({
        type: formType,
        invoiceNumber,
        contactId,
        contactName: contactName.trim() || (formType === 'sale' ? 'عميل نقدي' : 'مورد عام'),
        contactPhone: contactPhone.trim(),
        contactAddress: contactAddress.trim(),
        contactTaxNumber: contactTaxNumber.trim(),
        warehouseId,
        issueDate,
        dueDate,
        status,
        paymentMethod,
        items: validItems,
        subtotal,
        discountAmount: Number(discountAmount) || 0,
        taxRate: Number(taxRate) || 0,
        taxAmount,
        totalAmount,
        paidAmount,
        remainingAmount,
        costTotal,
        notes: notes.trim(),
        terms: terms.trim(),
      });
      setFormOpen(false);
      onPreviewInvoice(created);
    } finally {
      setCreating(false);
    }
  };

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (typeFilter !== 'all' && inv.type !== typeFilter) return false;
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.contactName.toLowerCase().includes(q)
      );
    });
  }, [invoices, typeFilter, statusFilter, search]);

  const handleExportCsv = () => {
    exportCsvWithBom(
      `JAGUAR-invoices-${todayISO()}.csv`,
      ['رقم الفاتورة', 'النوع', 'الجهة', 'التاريخ', 'الحالة', 'طريقة الدفع', 'المجموع قبل الضريبة', 'الضريبة', 'الإجمالي', 'المدفوع', 'المتبقي'],
      filteredInvoices.map((i) => [
        i.invoiceNumber,
        i.type === 'sale' ? 'مبيعات' : 'مشتريات',
        i.contactName,
        i.issueDate,
        INVOICE_STATUS_LABELS[i.status],
        PAYMENT_METHOD_LABELS[i.paymentMethod],
        i.subtotal,
        i.taxAmount,
        i.totalAmount,
        i.paidAmount,
        i.remainingAmount,
      ])
    );
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInvoice) return;
    const amt = Number(payAmount);
    if (!amt || amt <= 0) return;
    setPayLoading(true);
    try {
      await onRecordPayment(payingInvoice, amt, payMethod);
      setPayingInvoice(null);
      setPayAmount('');
    } finally {
      setPayLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="hidden sm:flex w-11 h-11 rounded-xl bg-[#0F172A] text-white items-center justify-center shrink-0">
            <ReceiptText className="w-5 h-5 text-[#E6C98F]" strokeWidth={1.85} />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
              الفواتير والمبيعات والمشتريات
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {formatNumber(filteredInvoices.length)} فاتورة · إصدار PDF عربي فوري بالختم والتوقيع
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
            onClick={() => openCreateModal('purchase')}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-3 sm:px-4 rounded-lg border border-slate-300 bg-white text-[#0F172A] text-xs sm:text-sm font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4 text-slate-600 shrink-0" />
            مشتريات
          </button>
          <button
            type="button"
            onClick={() => openCreateModal('sale')}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-3 sm:px-5 rounded-lg bg-[#0F172A] text-white text-xs sm:text-sm font-semibold hover:bg-[#1E293B] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            فاتورة مبيعات
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {([['all', 'الكل'], ['sale', 'مبيعات'], ['purchase', 'مشتريات']] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTypeFilter(val)}
                className={`h-9 px-3.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  typeFilter === val ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | InvoiceStatus)}
            aria-label="تصفية حسب الحالة"
            className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#0F172A]"
          >
            <option value="all">كل الحالات</option>
            <option value="paid">مدفوعة</option>
            <option value="partial">مدفوعة جزئياً</option>
            <option value="unpaid">غير مدفوعة</option>
            <option value="draft">مسودة</option>
            <option value="cancelled">ملغاة</option>
          </select>
        </div>

        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث برقم الفاتورة أو اسم العميل..."
            className="w-full h-10 ps-9 pe-3 rounded-lg border border-slate-200 bg-white text-sm placeholder:text-slate-400 focus:outline-none focus:border-[#0F172A]"
          />
        </div>
      </div>

      {/* Invoices List (Cards on Mobile, Table on Desktop) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredInvoices.length === 0 ? (
          <div className="p-10 sm:p-12 text-center">
            <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <ReceiptText className="w-6 h-6" strokeWidth={1.7} />
            </div>
            <p className="text-sm font-semibold text-slate-700">لا توجد فواتير مطابقة للبحث الحالي</p>
            <button
              type="button"
              onClick={() => openCreateModal('sale')}
              className="mt-4 h-10 px-5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-[#1E293B] cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              إنشاء فاتورة جديدة
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Cards View */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredInvoices.map((inv) => (
                <div key={inv.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-[#0F172A]">{inv.invoiceNumber}</span>
                        <span className={`text-[11px] font-semibold ${INVOICE_STATUS_COLORS[inv.status]}`}>
                          {INVOICE_STATUS_LABELS[inv.status]}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-[#0F172A] mt-0.5 truncate">{inv.contactName}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {inv.type === 'sale' ? 'مبيعات' : 'مشتريات'} · {formatDateAr(inv.issueDate)}
                      </div>
                    </div>
                    <div className="text-end shrink-0">
                      <div className="font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                        {formatCurrency(inv.totalAmount, config.currency)}
                      </div>
                      {inv.remainingAmount > 0 && (
                        <div className="text-[11px] font-mono text-[#BE123C] font-semibold tabular-nums mt-0.5">
                          متبقي: {formatCurrency(inv.remainingAmount, config.currency)}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onPreviewInvoice(inv)}
                      className="flex-1 h-10 rounded-lg bg-[#0F172A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <FileDown className="w-3.5 h-3.5 text-[#E6C98F]" />
                      معاينة PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => onPreviewInvoice(inv)}
                      aria-label={`إرسال ${inv.invoiceNumber} عبر واتساب`}
                      className="h-10 w-10 rounded-lg border border-green-200 bg-green-50 text-[#15803D] flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>
                    {inv.remainingAmount > 0 && inv.status !== 'cancelled' && inv.status !== 'draft' && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayingInvoice(inv);
                          setPayAmount(String(inv.remainingAmount));
                          setPayMethod(inv.paymentMethod);
                        }}
                        aria-label={`تسجيل دفعة للفاتورة ${inv.invoiceNumber}`}
                        className="h-10 w-10 rounded-lg border border-teal-200 bg-teal-50 text-[#0F766E] flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <Banknote className="w-4 h-4" />
                      </button>
                    )}
                    {inv.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => onCancelInvoice(inv)}
                        aria-label={`إلغاء الفاتورة ${inv.invoiceNumber}`}
                        className="h-10 w-10 rounded-lg border border-amber-200 bg-amber-50 text-[#B45309] flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <Ban className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteInvoice(inv)}
                      aria-label={`حذف الفاتورة ${inv.invoiceNumber}`}
                      className="h-10 w-10 rounded-lg border border-slate-200 text-slate-400 hover:text-[#BE123C] flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-3 px-4 text-start font-medium">رقم الفاتورة</th>
                    <th className="py-3 px-4 text-start font-medium">الجهة</th>
                    <th className="py-3 px-3 text-start font-medium">النوع</th>
                    <th className="py-3 px-3 text-start font-medium">التاريخ</th>
                    <th className="py-3 px-3 text-start font-medium">الحالة</th>
                    <th className="py-3 px-4 text-end font-medium">الإجمالي</th>
                    <th className="py-3 px-4 text-end font-medium">المتبقي</th>
                    <th className="py-3 px-4 text-center font-medium">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0F172A] whitespace-nowrap">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#0F172A] whitespace-nowrap">
                        {inv.contactName}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                        {inv.type === 'sale' ? 'مبيعات' : 'مشتريات'}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateAr(inv.issueDate)}
                      </td>
                      <td className={`py-3 px-3 text-xs font-semibold whitespace-nowrap ${INVOICE_STATUS_COLORS[inv.status]}`}>
                        {INVOICE_STATUS_LABELS[inv.status]}
                      </td>
                      <td className="py-3 px-4 text-end font-mono font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                        {formatCurrency(inv.totalAmount, config.currency)}
                      </td>
                      <td className={`py-3 px-4 text-end font-mono tabular-nums whitespace-nowrap ${inv.remainingAmount > 0 ? 'text-[#BE123C] font-semibold' : 'text-slate-400'}`}>
                        {formatCurrency(inv.remainingAmount, config.currency)}
                      </td>
                      <td className="py-2 px-4">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => onPreviewInvoice(inv)}
                            title="معاينة وتصميم وتحميل PDF"
                            aria-label={`تصميم وتحميل PDF للفاتورة ${inv.invoiceNumber}`}
                            className="h-9 px-2.5 rounded-lg text-xs font-semibold text-[#0F172A] hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <FileDown className="w-4 h-4 text-[#A87C44]" />
                            PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => onPreviewInvoice(inv)}
                            title="إرسال عبر واتساب (PDF أو صورة)"
                            aria-label={`إرسال الفاتورة ${inv.invoiceNumber} عبر واتساب`}
                            className="h-9 w-9 rounded-lg text-[#15803D] hover:bg-green-50 flex items-center justify-center cursor-pointer"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </button>
                          {inv.remainingAmount > 0 && inv.status !== 'cancelled' && inv.status !== 'draft' && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayingInvoice(inv);
                                setPayAmount(String(inv.remainingAmount));
                                setPayMethod(inv.paymentMethod);
                              }}
                              title="تسجيل دفعة"
                              aria-label={`تسجيل دفعة للفاتورة ${inv.invoiceNumber}`}
                              className="h-9 w-9 rounded-lg text-[#0F766E] hover:bg-teal-50 flex items-center justify-center cursor-pointer"
                            >
                              <Banknote className="w-4 h-4" />
                            </button>
                          )}
                          {inv.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => onCancelInvoice(inv)}
                              title="إلغاء الفاتورة وإرجاع المخزون"
                              aria-label={`إلغاء الفاتورة ${inv.invoiceNumber}`}
                              className="h-9 w-9 rounded-lg text-[#B45309] hover:bg-amber-50 flex items-center justify-center cursor-pointer"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteInvoice(inv)}
                            title="حذف الفاتورة"
                            aria-label={`حذف الفاتورة ${inv.invoiceNumber}`}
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

      {/* Create Invoice Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full sm:max-w-4xl max-h-[94vh] bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  {formType === 'sale' ? 'إنشاء فاتورة مبيعات جديدة' : 'إنشاء فاتورة مشتريات جديدة'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 font-mono">
                  {formType === 'sale'
                    ? `${config.invoicePrefix}-${config.nextInvoiceSeq}`
                    : `${config.purchasePrefix}-${config.nextPurchaseSeq}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="إغلاق"
                className="h-10 w-10 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              {/* Type switch & dates */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">نوع الفاتورة</label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as InvoiceType)}
                    className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    <option value="sale">مبيعات</option>
                    <option value="purchase">مشتريات</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">تاريخ الإصدار</label>
                  <input
                    type="date"
                    required
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">تاريخ الاستحقاق</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono"
                  />
                </div>
              </div>

              {/* Contact selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    {formType === 'sale' ? 'اختر عميلاً مسجلاً' : 'اختر مورداً مسجلاً'}
                  </label>
                  <select
                    value={contactId}
                    onChange={(e) => handleSelectContact(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    <option value="">— إدخال يدوي / نقدي —</option>
                    {filteredContacts.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    {formType === 'sale' ? 'اسم العميل' : 'اسم المورد'} *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder={formType === 'sale' ? 'مثال: شركة النخبة' : 'مثال: العالمية للتوريدات'}
                    className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">رقم الهاتف</label>
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="05XXXXXXXX"
                    className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                </div>
              </div>

              {/* Line Items */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#0F172A]">الأصناف والبنود</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) =>
                        prev.length >= 50
                          ? prev
                          : [...prev, { productId: '', name: '', sku: '', unit: 'قطعة', quantity: 1, unitPrice: 0, costPrice: 0, discount: 0, total: 0 }]
                      )
                    }
                    className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-slate-300 text-xs font-medium text-[#0F172A] hover:bg-slate-50 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    إضافة بند
                  </button>
                </div>

                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-end pb-3 border-b border-slate-100"
                  >
                    <div className="col-span-12 sm:col-span-4 space-y-1.5">
                      <select
                        value={item.productId}
                        onChange={(e) => handleProductPick(idx, e.target.value)}
                        aria-label="اختيار صنف من المخزون"
                        className="w-full h-10 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs"
                      >
                        <option value="">اختيار من المخزون (أو اكتب أدناه)</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (متاح: {formatNumber(p.quantity)})
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        value={item.name}
                        onChange={(e) => handleItemChange(idx, { name: e.target.value })}
                        placeholder="وصف الصنف أو الخدمة"
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-2">
                      <label className="block text-[11px] text-slate-500 mb-1">الكمية</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={item.quantity}
                        onChange={(e) => handleItemChange(idx, { quantity: Number(e.target.value) })}
                        className="w-full h-10 px-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-2">
                      <label className="block text-[11px] text-slate-500 mb-1">السعر</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={item.unitPrice}
                        onChange={(e) => handleItemChange(idx, { unitPrice: Number(e.target.value) })}
                        className="w-full h-10 px-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-2">
                      <label className="block text-[11px] text-slate-500 mb-1">الخصم</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.discount}
                        onChange={(e) => handleItemChange(idx, { discount: Number(e.target.value) })}
                        className="w-full h-10 px-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-2 flex items-center justify-between gap-1 h-10">
                      <span className="font-mono text-xs font-bold text-[#0F172A] tabular-nums truncate">
                        {formatNumber(item.total, 2)}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label="حذف البند"
                          className="h-8 w-8 rounded-lg text-slate-400 hover:text-[#BE123C] hover:bg-rose-50 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Payment & Totals */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">طريقة الدفع</label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                        className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm"
                      >
                        <option value="cash">نقداً</option>
                        <option value="bank">تحويل بنكي</option>
                        <option value="card">بطاقة</option>
                        <option value="credit">آجل</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">المدفوع الآن</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max={totalAmount}
                        value={paidInput}
                        onChange={(e) => setPaidInput(e.target.value)}
                        placeholder={paymentMethod === 'credit' ? '0' : String(totalAmount)}
                        className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">ملاحظات الفاتورة</label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="اختياري — تظهر في ملف PDF"
                      className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={asDraft}
                      onChange={(e) => setAsDraft(e.target.checked)}
                      className="w-4 h-4 accent-[#0F172A]"
                    />
                    حفظ كمسودة (بدون خصم أو إضافة من المخزون)
                  </label>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">المجموع الفرعي</span>
                    <span className="font-mono font-semibold tabular-nums">{formatCurrency(subtotal, config.currency)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-slate-600">خصم إضافي</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={discountAmount}
                      onChange={(e) => setDiscountAmount(Number(e.target.value))}
                      className="w-28 h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-end font-mono text-xs tabular-nums"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-slate-600">الضريبة (%)</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="100"
                        value={taxRate}
                        onChange={(e) => setTaxRate(Number(e.target.value))}
                        className="w-20 h-9 px-2 rounded-lg border border-slate-300 bg-white text-end font-mono text-xs tabular-nums"
                      />
                      <span className="font-mono text-xs text-slate-700 w-24 text-end tabular-nums">
                        {formatNumber(taxAmount, 2)}
                      </span>
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between text-base font-bold text-[#0F172A]">
                    <span>الإجمالي النهائي</span>
                    <span className="font-mono tabular-nums">{formatCurrency(totalAmount, config.currency)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-4 pb-safe border-t border-slate-200 bg-white flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="h-11 px-5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={creating}
                className="h-11 px-6 rounded-lg bg-[#0F172A] text-white text-sm font-medium hover:bg-[#1E293B] cursor-pointer disabled:opacity-60"
              >
                {creating ? 'جاري الحفظ...' : 'حفظ وإصدار الفاتورة'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Record Payment Dialog */}
      {payingInvoice && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handlePaySubmit}
            className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 p-6 pb-safe space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A]">تسجيل دفعة مالية</h2>
              <button
                type="button"
                onClick={() => setPayingInvoice(null)}
                className="p-2 -m-2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600">
              الفاتورة <span className="font-mono font-semibold">{payingInvoice.invoiceNumber}</span> · المتبقي:{' '}
              <span className="font-mono font-bold text-[#BE123C]">
                {formatCurrency(payingInvoice.remainingAmount, config.currency)}
              </span>
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">المبلغ المدفوع</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={payingInvoice.remainingAmount}
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-slate-300 font-mono text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">طريقة السداد</label>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm"
              >
                <option value="bank">تحويل بنكي</option>
                <option value="cash">نقداً</option>
                <option value="card">بطاقة</option>
              </select>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPayingInvoice(null)}
                className="h-11 px-4 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={payLoading}
                className="h-11 px-5 rounded-lg bg-[#0F766E] text-white text-sm font-medium hover:bg-teal-800 cursor-pointer disabled:opacity-60"
              >
                {payLoading ? 'جاري التسجيل...' : 'تأكيد السداد'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
