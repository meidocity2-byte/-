import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Warehouse as WarehouseIcon,
  ArrowUpDown,
  Edit3,
  Trash2,
  X,
  Download,
  Boxes,
  Package,
  ArrowLeftRight,
  MapPin,
  User,
} from 'lucide-react';
import {
  exportCsvWithBom,
  formatCurrency,
  formatDateAr,
  formatNumber,
  todayISO,
} from '../lib/utils';
import type {
  CompanyConfig,
  Product,
  StockMovement,
  Warehouse,
} from '../types';

interface InventoryViewProps {
  warehouses: Warehouse[];
  products: Product[];
  stockMovements: StockMovement[];
  config: CompanyConfig;
  onSaveWarehouse: (data: Omit<Warehouse, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<Warehouse>;
  onDeleteWarehouse: (warehouse: Warehouse) => void;
  onSaveProduct: (data: Omit<Product, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<Product>;
  onDeleteProduct: (product: Product) => void;
  onAdjustStock: (product: Product, type: 'in' | 'out' | 'adjust', amount: number, reason: string) => Promise<void>;
}

export function InventoryView({
  warehouses,
  products,
  stockMovements,
  config,
  onSaveWarehouse,
  onDeleteWarehouse,
  onSaveProduct,
  onDeleteProduct,
  onAdjustStock,
}: InventoryViewProps) {
  const [tab, setTab] = useState<'products' | 'warehouses' | 'movements'>('products');
  const [search, setSearch] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('all');
  const [lowOnly, setLowOnly] = useState(false);

  // Warehouse modal
  const [whModalOpen, setWhModalOpen] = useState(false);
  const [editingWh, setEditingWh] = useState<Warehouse | null>(null);
  const [whForm, setWhForm] = useState({ name: '', code: '', location: '', managerName: '', isDefault: false, notes: '' });
  const [savingWh, setSavingWh] = useState(false);

  // Product modal
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState<Product | null>(null);
  const [prodForm, setProdForm] = useState({
    name: '', sku: '', category: '', unit: 'قطعة', warehouseId: '', costPrice: 0, salePrice: 0, quantity: 0, minStock: 5, barcode: '', notes: '',
  });
  const [savingProd, setSavingProd] = useState(false);

  // Adjust stock modal
  const [adjustProd, setAdjustProd] = useState<Product | null>(null);
  const [adjustType, setAdjustType] = useState<'in' | 'out' | 'adjust'>('in');
  const [adjustQty, setAdjustQty] = useState('1');
  const [adjustReason, setAdjustReason] = useState('');
  const [savingAdj, setSavingAdj] = useState(false);

  const whMap = useMemo(() => new Map(warehouses.map((w) => [w.id, w.name])), [warehouses]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (warehouseFilter !== 'all' && p.warehouseId !== warehouseFilter) return false;
      if (lowOnly && p.quantity > p.minStock) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, warehouseFilter, lowOnly, search]);

  const openNewWarehouse = (wh?: Warehouse) => {
    if (wh) {
      setEditingWh(wh);
      setWhForm({ name: wh.name, code: wh.code, location: wh.location, managerName: wh.managerName, isDefault: wh.isDefault, notes: wh.notes });
    } else {
      setEditingWh(null);
      setWhForm({ name: '', code: '', location: '', managerName: '', isDefault: warehouses.length === 0, notes: '' });
    }
    setWhModalOpen(true);
  };

  const openNewProduct = async (prod?: Product) => {
    if (warehouses.length === 0 && !prod) {
      // Auto-open warehouse modal first so every product has a valid warehouseId
      openNewWarehouse();
      return;
    }
    if (prod) {
      setEditingProd(prod);
      setProdForm({
        name: prod.name, sku: prod.sku, category: prod.category, unit: prod.unit, warehouseId: prod.warehouseId,
        costPrice: prod.costPrice, salePrice: prod.salePrice, quantity: prod.quantity, minStock: prod.minStock, barcode: prod.barcode, notes: prod.notes,
      });
    } else {
      setEditingProd(null);
      setProdForm({
        name: '', sku: '', category: '', unit: 'قطعة',
        warehouseId: warehouses.find((w) => w.isDefault)?.id || warehouses[0]?.id || '',
        costPrice: 0, salePrice: 0, quantity: 0, minStock: 5, barcode: '', notes: '',
      });
    }
    setProdModalOpen(true);
  };

  const handleWhSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whForm.name.trim()) return;
    setSavingWh(true);
    try {
      await onSaveWarehouse(whForm, editingWh?.id);
      setWhModalOpen(false);
    } finally {
      setSavingWh(false);
    }
  };

  const handleProdSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodForm.name.trim() || !prodForm.warehouseId) return;
    setSavingProd(true);
    try {
      await onSaveProduct(prodForm, editingProd?.id);
      setProdModalOpen(false);
    } finally {
      setSavingProd(false);
    }
  };

  const handleAdjSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustProd) return;
    setSavingAdj(true);
    try {
      await onAdjustStock(adjustProd, adjustType, Number(adjustQty) || 0, adjustReason);
      setAdjustProd(null);
      setAdjustReason('');
      setAdjustQty('1');
    } finally {
      setSavingAdj(false);
    }
  };

  const handleExportCsv = () => {
    exportCsvWithBom(
      `JAGUAR-inventory-${todayISO()}.csv`,
      ['اسم الصنف', 'الرمز SKU', 'التصنيف', 'المستودع', 'الوحدة', 'الكمية', 'الحد الأدنى', 'سعر التكلفة', 'سعر البيع'],
      filteredProducts.map((p) => [
        p.name, p.sku, p.category, whMap.get(p.warehouseId) || '—', p.unit, p.quantity, p.minStock, p.costPrice, p.salePrice,
      ])
    );
  };

  const totalValue = useMemo(
    () => products.reduce((s, p) => s + Math.max(0, p.quantity) * p.costPrice, 0),
    [products]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="hidden sm:flex w-11 h-11 rounded-xl bg-[#0F172A] text-white items-center justify-center shrink-0">
            <Boxes className="w-5 h-5 text-[#E6C98F]" strokeWidth={1.85} />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
              المخازن والأصناف والكميات
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {formatNumber(products.length)} صنف · {formatNumber(warehouses.length)} مستودع · قيمة المخزون:{' '}
              <span className="font-mono tabular-nums font-semibold text-[#0F172A]">{formatCurrency(totalValue, config.currency)}</span>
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
            onClick={() => openNewWarehouse()}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-3 sm:px-4 rounded-lg border border-slate-300 bg-white text-[#0F172A] text-xs sm:text-sm font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <WarehouseIcon className="w-4 h-4 text-slate-600 shrink-0" />
            إضافة مستودع
          </button>
          <button
            type="button"
            onClick={() => openNewProduct()}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-3 sm:px-5 rounded-lg bg-[#0F172A] text-white text-xs sm:text-sm font-semibold hover:bg-[#1E293B] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            إضافة صنف
          </button>
        </div>
      </div>

      {/* Tabs + Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="overflow-x-auto max-w-full">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg min-w-max">
            {([
              { id: 'products', label: 'الأصناف', icon: Package },
              { id: 'warehouses', label: 'المستودعات', icon: WarehouseIcon },
              { id: 'movements', label: 'سجل الحركات', icon: ArrowLeftRight },
            ] as const).map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`h-9 px-3.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                    active ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#A87C44]' : 'text-slate-500'}`} />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {tab === 'products' && (
          <div className="flex flex-wrap items-center gap-2.5 flex-1 lg:justify-end">
            <select
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              aria-label="تصفية بالمستودع"
              className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium"
            >
              <option value="all">كل المستودعات</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
            <label className="inline-flex items-center gap-2 h-10 px-3 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={lowOnly}
                onChange={(e) => setLowOnly(e.target.checked)}
                className="w-4 h-4 accent-[#B45309]"
              />
              نقص مخزون فقط
            </label>
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بالاسم أو SKU..."
                className="w-full h-10 ps-9 pe-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#0F172A]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Tab Content */}
      {tab === 'products' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredProducts.length === 0 ? (
            <div className="p-10 sm:p-12 text-center">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Package className="w-6 h-6" strokeWidth={1.7} />
              </div>
              <p className="text-sm font-semibold text-slate-700">
                {warehouses.length === 0 ? 'أضف مستودعاً أولاً لتبدأ تسجيل الأصناف' : 'لا توجد أصناف مسجلة مطابقة للبحث'}
              </p>
              <button
                type="button"
                onClick={() => (warehouses.length === 0 ? openNewWarehouse() : openNewProduct())}
                className="mt-4 h-10 px-5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                {warehouses.length === 0 ? 'إنشاء مستودع رئيسي' : 'إضافة أول صنف'}
              </button>
            </div>
          ) : (
            <>
              {/* Mobile Product Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {filteredProducts.map((p) => {
                  const isLow = p.quantity <= p.minStock;
                  return (
                    <div key={p.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#0F172A] truncate">{p.name}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {p.sku && <span className="font-mono">{p.sku} · </span>}
                            {whMap.get(p.warehouseId) || '—'}
                          </div>
                        </div>
                        <div className="text-end shrink-0">
                          <span className={`font-mono text-sm font-bold tabular-nums ${isLow ? 'text-[#BE123C]' : 'text-[#0F766E]'}`}>
                            {formatNumber(p.quantity)}
                          </span>
                          <span className="text-[11px] text-slate-500 ms-1">{p.unit}</span>
                          {isLow && <div className="text-[10.5px] text-[#B45309] font-semibold">تحتاج إعادة طلب</div>}
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                        <span>التكلفة: <strong className="font-mono tabular-nums text-slate-800">{formatCurrency(p.costPrice, config.currency)}</strong></span>
                        <span>البيع: <strong className="font-mono tabular-nums text-[#0F172A]">{formatCurrency(p.salePrice, config.currency)}</strong></span>
                      </div>
                      <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setAdjustProd(p);
                            setAdjustType('in');
                            setAdjustQty('1');
                          }}
                          className="flex-1 h-10 rounded-lg border border-slate-300 bg-white text-[#0F172A] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ArrowUpDown className="w-3.5 h-3.5 text-[#A87C44]" />
                          تعديل الكمية / جرد
                        </button>
                        <button
                          type="button"
                          onClick={() => openNewProduct(p)}
                          aria-label={`تعديل ${p.name}`}
                          className="h-10 w-10 rounded-lg border border-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProduct(p)}
                          aria-label={`حذف ${p.name}`}
                          className="h-10 w-10 rounded-lg border border-slate-200 text-slate-400 hover:text-[#BE123C] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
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
                      <th className="py-3 px-4 text-start font-medium">الصنف</th>
                      <th className="py-3 px-3 text-start font-medium">المستودع</th>
                      <th className="py-3 px-3 text-end font-medium">التكلفة</th>
                      <th className="py-3 px-3 text-end font-medium">سعر البيع</th>
                      <th className="py-3 px-3 text-end font-medium">الكمية المتاحة</th>
                      <th className="py-3 px-4 text-center font-medium">إدارة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredProducts.map((p) => {
                      const isLow = p.quantity <= p.minStock;
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-[#0F172A]">{p.name}</div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {p.sku && <span className="font-mono">{p.sku} · </span>}
                              {p.category || 'عام'}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                            {whMap.get(p.warehouseId) || '—'}
                          </td>
                          <td className="py-3 px-3 text-end font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                            {formatCurrency(p.costPrice, config.currency)}
                          </td>
                          <td className="py-3 px-3 text-end font-mono text-xs font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                            {formatCurrency(p.salePrice, config.currency)}
                          </td>
                          <td className="py-3 px-3 text-end whitespace-nowrap">
                            <span className={`font-mono font-bold tabular-nums ${isLow ? 'text-[#BE123C]' : 'text-[#0F766E]'}`}>
                              {formatNumber(p.quantity)}
                            </span>
                            <span className="text-xs text-slate-500 ms-1">{p.unit}</span>
                            {isLow && <div className="text-[11px] text-[#B45309]">تحتاج إعادة طلب</div>}
                          </td>
                          <td className="py-2 px-4">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setAdjustProd(p);
                                  setAdjustType('in');
                                  setAdjustQty('1');
                                }}
                                title="تعديل الكمية"
                                className="h-9 px-2.5 rounded-lg text-xs font-semibold text-[#0F172A] hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                              >
                                <ArrowUpDown className="w-3.5 h-3.5 text-[#A87C44]" />
                                جرد
                              </button>
                              <button
                                type="button"
                                onClick={() => openNewProduct(p)}
                                aria-label={`تعديل ${p.name}`}
                                className="h-9 w-9 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteProduct(p)}
                                aria-label={`حذف ${p.name}`}
                                className="h-9 w-9 rounded-lg text-slate-400 hover:text-[#BE123C] hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'warehouses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {warehouses.length === 0 ? (
            <div className="md:col-span-2 lg:col-span-3 bg-white border border-slate-200 rounded-xl p-10 sm:p-12 text-center">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <WarehouseIcon className="w-6 h-6" strokeWidth={1.7} />
              </div>
              <p className="text-sm font-semibold text-slate-700">لا توجد مستودعات مسجلة بعد</p>
              <button
                type="button"
                onClick={() => openNewWarehouse()}
                className="mt-4 h-10 px-5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                إضافة مستودع
              </button>
            </div>
          ) : (
            warehouses.map((w) => {
              const count = products.filter((p) => p.warehouseId === w.id).length;
              return (
                <div key={w.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#A87C44] flex items-center justify-center shrink-0">
                          <WarehouseIcon className="w-5 h-5" strokeWidth={1.8} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-[#0F172A] truncate">{w.name}</h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {w.code && <span className="font-mono">{w.code} · </span>}
                            {w.isDefault ? 'المستودع الافتراضي' : 'مستودع فرعي'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openNewWarehouse(w)}
                          className="h-9 w-9 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                          aria-label={`تعديل ${w.name}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteWarehouse(w)}
                          className="h-9 w-9 rounded-lg text-slate-400 hover:text-[#BE123C] hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                          aria-label={`حذف ${w.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                      {w.location && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{w.location}</span>
                        </div>
                      )}
                      {w.managerName && (
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{w.managerName}</span>
                        </div>
                      )}
                      {w.notes && <div className="text-slate-500">{w.notes}</div>}
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
                    عدد الأصناف المسجلة: <span className="font-mono font-bold text-[#0F172A] tabular-nums">{formatNumber(count)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'movements' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {stockMovements.length === 0 ? (
            <div className="p-10 sm:p-12 text-center">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <ArrowLeftRight className="w-6 h-6" strokeWidth={1.7} />
              </div>
              <p className="text-sm font-medium text-slate-500">لا توجد حركات مخزنية مسجلة حتى الآن.</p>
            </div>
          ) : (
            <>
              {/* Mobile Movements Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {stockMovements.map((m) => (
                  <div key={m.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0F172A] truncate">{m.productName}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {formatDateAr(m.date)} · {m.type === 'in' ? 'توريد' : m.type === 'out' ? 'صرف' : 'تسوية'}
                      </div>
                      {m.reason && <div className="text-xs text-slate-600 mt-1 truncate">{m.reason}</div>}
                    </div>
                    <div className="text-end shrink-0">
                      <div className={`font-mono text-sm font-bold tabular-nums ${m.quantityChange >= 0 ? 'text-[#0F766E]' : 'text-[#BE123C]'}`}>
                        {m.quantityChange > 0 ? `+${formatNumber(m.quantityChange)}` : formatNumber(m.quantityChange)}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                        الرصيد: {formatNumber(m.quantityAfter)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                      <th className="py-3 px-4 text-start font-medium">التاريخ</th>
                      <th className="py-3 px-4 text-start font-medium">الصنف</th>
                      <th className="py-3 px-3 text-start font-medium">العملية</th>
                      <th className="py-3 px-3 text-end font-medium">التغير</th>
                      <th className="py-3 px-3 text-end font-medium">الرصيد بعد</th>
                      <th className="py-3 px-4 text-start font-medium">السبب</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stockMovements.map((m) => (
                      <tr key={m.id}>
                        <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">{formatDateAr(m.date)}</td>
                        <td className="py-3 px-4 font-medium text-[#0F172A] whitespace-nowrap">{m.productName}</td>
                        <td className="py-3 px-3 text-xs whitespace-nowrap">
                          {m.type === 'in' ? 'إضافة / توريد' : m.type === 'out' ? 'صرف / بيع' : 'تسوية جردية'}
                        </td>
                        <td className={`py-3 px-3 text-end font-mono font-semibold tabular-nums whitespace-nowrap ${m.quantityChange >= 0 ? 'text-[#0F766E]' : 'text-[#BE123C]'}`}>
                          {m.quantityChange > 0 ? `+${formatNumber(m.quantityChange)}` : formatNumber(m.quantityChange)}
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums whitespace-nowrap">
                          {formatNumber(m.quantityAfter)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{m.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Warehouse Modal */}
      {whModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleWhSubmit} className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 p-6 pb-safe space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A]">{editingWh ? 'تعديل المستودع' : 'إضافة مستودع جديد'}</h2>
              <button type="button" onClick={() => setWhModalOpen(false)} className="p-2 -m-2 text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">اسم المستودع *</label>
              <input type="text" required value={whForm.name} onChange={(e) => setWhForm({ ...whForm, name: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">الرمز</label>
                <input type="text" value={whForm.code} onChange={(e) => setWhForm({ ...whForm, code: e.target.value })} placeholder="WH-01" className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">أمين المستودع</label>
                <input type="text" value={whForm.managerName} onChange={(e) => setWhForm({ ...whForm, managerName: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">الموقع / العنوان</label>
              <input type="text" value={whForm.location} onChange={(e) => setWhForm({ ...whForm, location: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input type="checkbox" checked={whForm.isDefault} onChange={(e) => setWhForm({ ...whForm, isDefault: e.target.checked })} className="w-4 h-4 accent-[#0F172A]" />
              تعيين كمستودع افتراضي
            </label>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setWhModalOpen(false)} className="h-11 px-4 rounded-lg border border-slate-300 text-sm font-medium cursor-pointer">إلغاء</button>
              <button type="submit" disabled={savingWh} className="h-11 px-5 rounded-lg bg-[#0F172A] text-white text-sm font-medium cursor-pointer disabled:opacity-60">
                {savingWh ? 'جاري الحفظ...' : 'حفظ المستودع'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Product Modal */}
      {prodModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleProdSubmit} className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 p-6 pb-safe space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A]">{editingProd ? 'تعديل الصنف' : 'إضافة صنف جديد'}</h2>
              <button type="button" onClick={() => setProdModalOpen(false)} className="p-2 -m-2 text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">اسم الصنف *</label>
              <input type="text" required value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">المستودع *</label>
                <select required value={prodForm.warehouseId} onChange={(e) => setProdForm({ ...prodForm, warehouseId: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm">
                  {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">الوحدة *</label>
                <input type="text" required value={prodForm.unit} onChange={(e) => setProdForm({ ...prodForm, unit: e.target.value })} placeholder="قطعة / كرتون" className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">رمز الصنف (SKU)</label>
                <input type="text" value={prodForm.sku} onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">التصنيف</label>
                <input type="text" value={prodForm.category} onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">سعر التكلفة</label>
                <input type="number" step="0.01" min="0" required value={prodForm.costPrice} onChange={(e) => setProdForm({ ...prodForm, costPrice: Number(e.target.value) })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">سعر البيع</label>
                <input type="number" step="0.01" min="0" required value={prodForm.salePrice} onChange={(e) => setProdForm({ ...prodForm, salePrice: Number(e.target.value) })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono tabular-nums" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">الكمية الحالية</label>
                <input type="number" step="0.01" required value={prodForm.quantity} onChange={(e) => setProdForm({ ...prodForm, quantity: Number(e.target.value) })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">الحد الأدنى للتنبيه</label>
                <input type="number" step="0.01" min="0" required value={prodForm.minStock} onChange={(e) => setProdForm({ ...prodForm, minStock: Number(e.target.value) })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono tabular-nums" />
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setProdModalOpen(false)} className="h-11 px-4 rounded-lg border border-slate-300 text-sm font-medium cursor-pointer">إلغاء</button>
              <button type="submit" disabled={savingProd} className="h-11 px-5 rounded-lg bg-[#0F172A] text-white text-sm font-medium cursor-pointer disabled:opacity-60">
                {savingProd ? 'جاري الحفظ...' : 'حفظ الصنف'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {adjustProd && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleAdjSubmit} className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 p-6 pb-safe space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A]">حركة وجرد المخزون</h2>
              <button type="button" onClick={() => setAdjustProd(null)} className="p-2 -m-2 text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <p className="text-sm text-slate-600">
              {adjustProd.name} · الرصيد الحالي: <span className="font-mono font-bold text-[#0F172A]">{formatNumber(adjustProd.quantity)} {adjustProd.unit}</span>
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">نوع الحركة</label>
              <select value={adjustType} onChange={(e) => setAdjustType(e.target.value as 'in' | 'out' | 'adjust')} className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm">
                <option value="in">إضافة كمية (توريد)</option>
                <option value="out">خصم كمية (صرف / تالف)</option>
                <option value="adjust">تحديد رصيد جديد (تسوية جردية)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">{adjustType === 'adjust' ? 'الرصيد الفعلي الجديد' : 'الكمية'}</label>
              <input type="number" step="0.01" required value={adjustQty} onChange={(e) => setAdjustQty(e.target.value)} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">السبب / الملاحظة</label>
              <input type="text" value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} placeholder="مثال: جرد شهري أو توريد مباشر" className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setAdjustProd(null)} className="h-11 px-4 rounded-lg border border-slate-300 text-sm font-medium cursor-pointer">إلغاء</button>
              <button type="submit" disabled={savingAdj} className="h-11 px-5 rounded-lg bg-[#0F172A] text-white text-sm font-medium cursor-pointer disabled:opacity-60">
                {savingAdj ? 'جاري التحديث...' : 'تنفيذ الحركة'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
