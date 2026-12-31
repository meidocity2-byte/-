import React, { useMemo, useState } from 'react';
import { Plus, Search, Edit3, Trash2, X, Download, Phone, Mail, Building2, Truck, MapPin, Users } from 'lucide-react';
import { exportCsvWithBom, formatCurrency, formatNumber, todayISO } from '../lib/utils';
import type { CompanyConfig, Contact, ContactType, Invoice } from '../types';

interface ContactsViewProps {
  contacts: Contact[];
  invoices: Invoice[];
  config: CompanyConfig;
  onSaveContact: (data: Omit<Contact, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<Contact>;
  onDeleteContact: (contact: Contact) => void;
}

export function ContactsView({
  contacts,
  invoices,
  config,
  onSaveContact,
  onDeleteContact,
}: ContactsViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | ContactType>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    type: 'customer' as ContactType,
    name: '',
    companyName: '',
    phone: '',
    email: '',
    taxNumber: '',
    address: '',
    openingBalance: 0,
    notes: '',
  });

  // Compute live total & remaining balance per contact
  const balances = useMemo(() => {
    const map = new Map<string, { billed: number; remaining: number; count: number }>();
    for (const inv of invoices) {
      if (!inv.contactId || inv.status === 'cancelled' || inv.status === 'draft') continue;
      const cur = map.get(inv.contactId) || { billed: 0, remaining: 0, count: 0 };
      cur.billed += inv.totalAmount;
      cur.remaining += inv.remainingAmount;
      cur.count += 1;
      map.set(inv.contactId, cur);
    }
    return map;
  }, [invoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((c) => {
      if (typeFilter !== 'all' && c.type !== typeFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.companyName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
      );
    });
  }, [contacts, typeFilter, search]);

  const openModal = (defaultType: ContactType, c?: Contact) => {
    if (c) {
      setEditing(c);
      setForm({
        type: c.type,
        name: c.name,
        companyName: c.companyName,
        phone: c.phone,
        email: c.email,
        taxNumber: c.taxNumber,
        address: c.address,
        openingBalance: c.openingBalance,
        notes: c.notes,
      });
    } else {
      setEditing(null);
      setForm({
        type: defaultType,
        name: '',
        companyName: '',
        phone: '',
        email: '',
        taxNumber: '',
        address: '',
        openingBalance: 0,
        notes: '',
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await onSaveContact(form, editing?.id);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    exportCsvWithBom(
      `JAGUAR-contacts-${todayISO()}.csv`,
      ['النوع', 'الاسم', 'الشركة', 'الهاتف', 'البريد', 'الرقم الضريبي', 'العنوان', 'إجمالي التعاملات', 'الرصيد المتبقي'],
      filtered.map((c) => {
        const b = balances.get(c.id) || { billed: 0, remaining: 0 };
        return [
          c.type === 'customer' ? 'عميل' : 'مورد',
          c.name, c.companyName, c.phone, c.email, c.taxNumber, c.address, b.billed, c.openingBalance + b.remaining,
        ];
      })
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="hidden sm:flex w-11 h-11 rounded-xl bg-[#0F172A] text-white items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-[#E6C98F]" strokeWidth={1.85} />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
              العملاء والموردون
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {formatNumber(contacts.filter((c) => c.type === 'customer').length)} عميل ·{' '}
              {formatNumber(contacts.filter((c) => c.type === 'supplier').length)} مورد · متابعة الأرصدة والمديونيات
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
            onClick={() => openModal('supplier')}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-3 sm:px-4 rounded-lg border border-slate-300 bg-white text-[#0F172A] text-xs sm:text-sm font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Truck className="w-4 h-4 text-slate-600 shrink-0" />
            إضافة مورد
          </button>
          <button
            type="button"
            onClick={() => openModal('customer')}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-3 sm:px-5 rounded-lg bg-[#0F172A] text-white text-xs sm:text-sm font-semibold hover:bg-[#1E293B] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            إضافة عميل
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {([['all', 'الكل'], ['customer', 'العملاء'], ['supplier', 'الموردون']] as const).map(([val, label]) => (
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

        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث بالاسم أو الشركة أو الهاتف..."
            className="w-full h-10 ps-9 pe-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#0F172A]"
          />
        </div>
      </div>

      {/* Contacts Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 sm:p-12 text-center">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Users className="w-6 h-6" strokeWidth={1.7} />
          </div>
          <p className="text-sm font-semibold text-slate-700">لا توجد جهات مسجلة مطابقة للبحث</p>
          <button
            type="button"
            onClick={() => openModal(typeFilter === 'supplier' ? 'supplier' : 'customer')}
            className="mt-4 h-10 px-5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            إضافة جهة جديدة
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((c) => {
            const b = balances.get(c.id) || { billed: 0, remaining: 0, count: 0 };
            const totalDue = c.openingBalance + b.remaining;
            const isCustomer = c.type === 'customer';
            return (
              <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isCustomer ? 'bg-amber-50 text-[#A87C44]' : 'bg-slate-100 text-[#0F172A]'
                        }`}
                      >
                        {isCustomer ? <Building2 className="w-5 h-5" strokeWidth={1.8} /> : <Truck className="w-5 h-5" strokeWidth={1.8} />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] text-[#A87C44] font-semibold">
                          {isCustomer ? 'عميل' : 'مورد'} · {formatNumber(b.count)} فاتورة
                        </div>
                        <h3 className="text-base font-bold text-[#0F172A] mt-0.5 truncate">{c.name}</h3>
                        {c.companyName && <p className="text-xs text-slate-500 truncate">{c.companyName}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openModal(c.type, c)}
                        aria-label={`تعديل ${c.name}`}
                        className="h-9 w-9 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteContact(c)}
                        aria-label={`حذف ${c.name}`}
                        className="h-9 w-9 rounded-lg text-slate-400 hover:text-[#BE123C] hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                    {c.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span dir="ltr" className="font-mono">{c.phone}</span>
                      </div>
                    )}
                    {c.email && (
                      <div className="flex items-center gap-2 truncate">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span dir="ltr" className="truncate">{c.email}</span>
                      </div>
                    )}
                    {c.address && (
                      <div className="flex items-center gap-2 text-slate-500">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{c.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500 block">إجمالي التعامل</span>
                    <span className="font-mono font-semibold text-[#0F172A] tabular-nums">{formatCurrency(b.billed, config.currency)}</span>
                  </div>
                  <div className="text-end">
                    <span className="text-slate-500 block">{c.type === 'customer' ? 'الرصيد المستحق لك' : 'المستحق عليك'}</span>
                    <span className={`font-mono font-bold tabular-nums ${totalDue > 0 ? 'text-[#BE123C]' : 'text-[#0F766E]'}`}>
                      {formatCurrency(totalDue, config.currency)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleSubmit} className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 p-6 pb-safe space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A]">
                {editing ? 'تعديل بيانات الجهة' : form.type === 'customer' ? 'إضافة عميل جديد' : 'إضافة مورد جديد'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-2 -m-2 text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">التصنيف</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as ContactType })} className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm">
                  <option value="customer">عميل</option>
                  <option value="supplier">مورد</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">الرصيد الافتتاحي</label>
                <input type="number" step="0.01" value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: Number(e.target.value) })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono tabular-nums" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">الاسم الكامل / اسم المؤسسة *</label>
              <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">اسم الشركة (اختياري)</label>
                <input type="text" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">رقم الهاتف</label>
                <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">البريد الإلكتروني</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">الرقم الضريبي</label>
                <input type="text" value={form.taxNumber} onChange={(e) => setForm({ ...form, taxNumber: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">العنوان</label>
              <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="h-11 px-4 rounded-lg border border-slate-300 text-sm font-medium cursor-pointer">إلغاء</button>
              <button type="submit" disabled={saving} className="h-11 px-5 rounded-lg bg-[#0F172A] text-white text-sm font-medium cursor-pointer disabled:opacity-60">
                {saving ? 'جاري الحفظ...' : 'حفظ البيانات'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
