import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  LayoutDashboard,
  ReceiptText,
  Boxes,
  Users,
  Wallet,
  Settings,
  Menu,
  X,
  Plus,
  LogOut,
} from 'lucide-react';
import {
  auth,
  extractFriendlyErrorMessage,
  googleProvider,
  testFirestoreConnection,
} from './lib/firebase';
import {
  adjustProductStock,
  cancelInvoiceAtomic,
  createInvoiceAtomic,
  loadWorkspaceData,
  recordInvoicePayment,
  removeContact,
  removeInvoice,
  removeProduct,
  removeTransaction,
  removeWarehouse,
  saveCompanyBranding,
  saveCompanyConfig,
  seedSampleBusinessData,
  upsertContact,
  upsertProduct,
  upsertTransaction,
  upsertWarehouse,
} from './lib/db';
import { restoreBackupToFirestore, type ParsedBackupResult } from './lib/backup';
import { JAGUAR_EMBLEM_URL } from './lib/utils';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen } from './components/AuthScreen';
import { Toast, type ToastMessage } from './components/Toast';
import { ConfirmDialog } from './components/ConfirmDialog';
import { InvoicePreviewModal } from './components/InvoicePreviewModal';
import { buildSamplePreviewInvoice } from './components/InvoiceTemplates';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { DashboardView } from './views/DashboardView';
import { InvoicesView } from './views/InvoicesView';
import { InventoryView } from './views/InventoryView';
import { ContactsView } from './views/ContactsView';
import { FinanceView } from './views/FinanceView';
import { SettingsView } from './views/SettingsView';
import type {
  CompanyBranding,
  CompanyConfig,
  Contact,
  Invoice,
  InvoiceDesignSettings,
  InvoiceType,
  NavSection,
  PaymentMethod,
  Product,
  Transaction,
  Warehouse,
  WorkspaceData,
} from './types';

const NAV_ITEMS: Array<{ id: NavSection; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }> = [
  { id: 'dashboard', label: 'لوحة التحكم', shortLabel: 'الرئيسية', icon: LayoutDashboard },
  { id: 'invoices', label: 'الفواتير والمبيعات', shortLabel: 'الفواتير', icon: ReceiptText },
  { id: 'inventory', label: 'المخازن والأصناف', shortLabel: 'المخازن', icon: Boxes },
  { id: 'contacts', label: 'العملاء والموردون', shortLabel: 'الجهات', icon: Users },
  { id: 'finance', label: 'المصروفات والأرباح', shortLabel: 'المالية', icon: Wallet },
  { id: 'settings', label: 'الإعدادات والقوالب', shortLabel: 'الإعدادات', icon: Settings },
];

const MOBILE_TABS: NavSection[] = ['dashboard', 'invoices', 'inventory', 'finance', 'settings'];

function JaguarApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState('');

  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [workspaceError, setWorkspaceError] = useState('');
  const [seeding, setSeeding] = useState(false);

  const [section, setSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingNewInvoiceType, setPendingNewInvoiceType] = useState<InvoiceType | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [previewDesignOverride, setPreviewDesignOverride] = useState<Partial<InvoiceDesignSettings> | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
    action: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    const id = String(Date.now());
    setToast({ id, type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4200);
  }, []);

  // Boot connection test + auth subscription
  useEffect(() => {
    void testFirestoreConnection();
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setWorkspace(null);
        setWorkspaceError('');
      }
    });
    return unsubscribe;
  }, []);

  // Fetch workspace whenever authenticated user changes
  const refreshWorkspace = useCallback(async (activeUser: User) => {
    setLoadingData(true);
    setWorkspaceError('');
    try {
      const data = await loadWorkspaceData(activeUser.uid, activeUser.email || '');
      setWorkspace(data);
    } catch (err) {
      const msg = extractFriendlyErrorMessage(err);
      setWorkspaceError(msg);
      notify('error', msg);
    } finally {
      setLoadingData(false);
    }
  }, [notify]);

  useEffect(() => {
    if (!authReady || !user) return;
    void refreshWorkspace(user);
  }, [authReady, user, refreshWorkspace]);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(extractFriendlyErrorMessage(err));
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setSection('dashboard');
      setPreviewInvoice(null);
    } catch (err) {
      notify('error', extractFriendlyErrorMessage(err));
    }
  };

  const handleNewInvoiceFromAnywhere = (type: InvoiceType) => {
    setPendingNewInvoiceType(type);
    setSection('invoices');
  };

  // ---- CRUD Handlers ----
  const handleSaveConfig = async (cfg: Omit<CompanyConfig, 'ownerId' | 'updatedAt'>) => {
    if (!user) return;
    try {
      const saved = await saveCompanyConfig(user.uid, cfg);
      setWorkspace((prev) => (prev ? { ...prev, config: saved } : prev));
      notify('success', 'تم حفظ إعدادات الشركة بنجاح.');
    } catch (err) {
      notify('error', extractFriendlyErrorMessage(err));
    }
  };

  const handleSaveDesign = async (design: InvoiceDesignSettings) => {
    if (!user || !workspace) return;
    try {
      const { ownerId: _o, updatedAt: _u, ...rest } = workspace.config;
      void _o; void _u;
      const saved = await saveCompanyConfig(user.uid, { ...rest, ...design });
      setWorkspace((prev) => (prev ? { ...prev, config: saved } : prev));
      notify('success', 'تم حفظ تصميم الفاتورة كقالب افتراضي لجميع الفواتير الجديدة.');
    } catch (err) {
      notify('error', extractFriendlyErrorMessage(err));
    }
  };

  const handleSaveBranding = async (br: Omit<CompanyBranding, 'ownerId' | 'updatedAt'>) => {
    if (!user) return;
    try {
      const saved = await saveCompanyBranding(user.uid, br);
      setWorkspace((prev) => (prev ? { ...prev, branding: saved } : prev));
      notify('success', 'تم حفظ الشعار والتوقيع والختم بنجاح.');
    } catch (err) {
      notify('error', extractFriendlyErrorMessage(err));
    }
  };

  const handleSaveWarehouse = async (
    data: Omit<Warehouse, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!user) throw new Error('Not signed in');
    try {
      const saved = await upsertWarehouse(user.uid, data, existingId);
      setWorkspace((prev) => {
        if (!prev) return prev;
        const list = existingId
          ? prev.warehouses.map((w) => (w.id === existingId ? saved : w))
          : [...prev.warehouses, saved];
        return { ...prev, warehouses: list };
      });
      notify('success', existingId ? 'تم تحديث المستودع.' : 'تمت إضافة المستودع بنجاح.');
      return saved;
    } catch (err) {
      notify('error', extractFriendlyErrorMessage(err));
      throw err;
    }
  };

  const handleDeleteWarehouse = (wh: Warehouse) => {
    if (!user) return;
    setConfirmState({
      open: true,
      title: 'حذف المستودع',
      description: `هل تريد حذف المستودع "${wh.name}"؟ تأكد من نقل أو حذف الأصناف المرتبطة به أولاً.`,
      confirmLabel: 'حذف المستودع',
      destructive: true,
      action: async () => {
        await removeWarehouse(user.uid, wh.id);
        setWorkspace((prev) =>
          prev ? { ...prev, warehouses: prev.warehouses.filter((w) => w.id !== wh.id) } : prev
        );
        notify('success', 'تم حذف المستودع.');
      },
    });
  };

  const handleSaveProduct = async (
    data: Omit<Product, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!user) throw new Error('Not signed in');
    try {
      const saved = await upsertProduct(user.uid, data, existingId);
      await refreshWorkspace(user);
      notify('success', existingId ? 'تم تحديث الصنف.' : 'تمت إضافة الصنف للمخزون.');
      return saved;
    } catch (err) {
      notify('error', extractFriendlyErrorMessage(err));
      throw err;
    }
  };

  const handleDeleteProduct = (p: Product) => {
    if (!user) return;
    setConfirmState({
      open: true,
      title: 'حذف الصنف',
      description: `هل تريد حذف الصنف "${p.name}" من المخزون؟ لا يمكن التراجع عن هذا الإجراء.`,
      confirmLabel: 'حذف الصنف',
      destructive: true,
      action: async () => {
        await removeProduct(user.uid, p.id);
        setWorkspace((prev) =>
          prev ? { ...prev, products: prev.products.filter((x) => x.id !== p.id) } : prev
        );
        notify('success', 'تم حذف الصنف.');
      },
    });
  };

  const handleAdjustStock = async (
    product: Product,
    type: 'in' | 'out' | 'adjust',
    amount: number,
    reason: string
  ) => {
    if (!user) return;
    try {
      const res = await adjustProductStock(user.uid, product, type, amount, reason);
      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              products: prev.products.map((p) => (p.id === product.id ? res.product : p)),
              stockMovements: [res.movement, ...prev.stockMovements],
            }
          : prev
      );
      notify('success', `تم تحديث كمية "${product.name}" إلى ${res.product.quantity}.`);
    } catch (err) {
      notify('error', extractFriendlyErrorMessage(err));
    }
  };

  const handleSaveContact = async (
    data: Omit<Contact, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!user) throw new Error('Not signed in');
    try {
      const saved = await upsertContact(user.uid, data, existingId);
      setWorkspace((prev) => {
        if (!prev) return prev;
        const list = existingId
          ? prev.contacts.map((c) => (c.id === existingId ? saved : c))
          : [saved, ...prev.contacts];
        list.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
        return { ...prev, contacts: list };
      });
      notify('success', existingId ? 'تم تحديث البيانات.' : 'تمت إضافة الجهة بنجاح.');
      return saved;
    } catch (err) {
      notify('error', extractFriendlyErrorMessage(err));
      throw err;
    }
  };

  const handleDeleteContact = (c: Contact) => {
    if (!user) return;
    setConfirmState({
      open: true,
      title: 'حذف الجهة',
      description: `هل تريد حذف "${c.name}" من دليل ${c.type === 'customer' ? 'العملاء' : 'الموردين'}؟`,
      confirmLabel: 'حذف',
      destructive: true,
      action: async () => {
        await removeContact(user.uid, c.id);
        setWorkspace((prev) =>
          prev ? { ...prev, contacts: prev.contacts.filter((x) => x.id !== c.id) } : prev
        );
        notify('success', 'تم حذف الجهة.');
      },
    });
  };

  const handleCreateInvoice = async (
    payload: Omit<Invoice, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user || !workspace) throw new Error('Workspace not ready');
    try {
      const { invoice } = await createInvoiceAtomic(
        user.uid,
        payload,
        workspace.products,
        workspace.config
      );
      await refreshWorkspace(user);
      notify('success', `تم إصدار الفاتورة ${invoice.invoiceNumber} وحفظها بنجاح.`);
      return invoice;
    } catch (err) {
      notify('error', extractFriendlyErrorMessage(err));
      throw err;
    }
  };

  const handleRecordPayment = async (
    invoice: Invoice,
    amount: number,
    method: PaymentMethod
  ) => {
    if (!user) return;
    try {
      await recordInvoicePayment(user.uid, invoice, amount, method);
      await refreshWorkspace(user);
      notify('success', `تم تسجيل دفعة بمبلغ ${amount} للفاتورة ${invoice.invoiceNumber}.`);
    } catch (err) {
      notify('error', extractFriendlyErrorMessage(err));
    }
  };

  const handleCancelInvoice = (invoice: Invoice) => {
    if (!user || !workspace) return;
    setConfirmState({
      open: true,
      title: 'إلغاء الفاتورة',
      description: `هل تريد إلغاء الفاتورة ${invoice.invoiceNumber}؟ سيتم إرجاع كميات الأصناف إلى المخزون تلقائياً وإغلاق الفاتورة.`,
      confirmLabel: 'تأكيد الإلغاء',
      destructive: true,
      action: async () => {
        await cancelInvoiceAtomic(user.uid, invoice, workspace.products);
        await refreshWorkspace(user);
        notify('success', `تم إلغاء الفاتورة ${invoice.invoiceNumber}.`);
      },
    });
  };

  const handleDeleteInvoice = (invoice: Invoice) => {
    if (!user) return;
    setConfirmState({
      open: true,
      title: 'حذف الفاتورة',
      description: `هل أنت متأكد من حذف الفاتورة ${invoice.invoiceNumber} نهائياً؟`,
      confirmLabel: 'حذف نهائي',
      destructive: true,
      action: async () => {
        await removeInvoice(user.uid, invoice.id);
        setWorkspace((prev) =>
          prev ? { ...prev, invoices: prev.invoices.filter((i) => i.id !== invoice.id) } : prev
        );
        notify('success', 'تم حذف الفاتورة.');
      },
    });
  };

  const handleSaveTransaction = async (
    data: Omit<Transaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!user) throw new Error('Not signed in');
    try {
      const saved = await upsertTransaction(user.uid, data, existingId);
      setWorkspace((prev) => {
        if (!prev) return prev;
        const list = existingId
          ? prev.transactions.map((t) => (t.id === existingId ? saved : t))
          : [saved, ...prev.transactions];
        list.sort((a, b) => b.date.localeCompare(a.date));
        return { ...prev, transactions: list };
      });
      notify('success', existingId ? 'تم تحديث القيد المالي.' : 'تم تسجيل العملية المالية بنجاح.');
      return saved;
    } catch (err) {
      notify('error', extractFriendlyErrorMessage(err));
      throw err;
    }
  };

  const handleDeleteTransaction = (tx: Transaction) => {
    if (!user) return;
    setConfirmState({
      open: true,
      title: 'حذف العملية المالية',
      description: `هل تريد حذف "${tx.description}" من السجل المالي؟`,
      confirmLabel: 'حذف',
      destructive: true,
      action: async () => {
        await removeTransaction(user.uid, tx.id);
        setWorkspace((prev) =>
          prev ? { ...prev, transactions: prev.transactions.filter((t) => t.id !== tx.id) } : prev
        );
        notify('success', 'تم حذف العملية المالية.');
      },
    });
  };

  const handleSeedSample = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedSampleBusinessData(user.uid);
      await refreshWorkspace(user);
      notify('success', 'تم تحميل البيانات التجريبية بنجاح. يمكنك الآن تجربة جميع الوحدات وتصدير PDF.');
    } catch (err) {
      notify('error', extractFriendlyErrorMessage(err));
    } finally {
      setSeeding(false);
    }
  };

  const handleRestoreBackup = async (parsed: ParsedBackupResult) => {
    if (!user) return;
    try {
      const existing = workspace
        ? {
            warehouses: new Set(workspace.warehouses.map((w) => w.id)),
            products: new Set(workspace.products.map((p) => p.id)),
            contacts: new Set(workspace.contacts.map((c) => c.id)),
            invoices: new Map(workspace.invoices.map((i) => [i.id, i.status])),
            transactions: new Set(workspace.transactions.map((t) => t.id)),
          }
        : undefined;
      const count = await restoreBackupToFirestore(user.uid, parsed.payload, existing);
      await refreshWorkspace(user);
      notify('success', `تم استرجاع ${count} سجل وإعداد بنجاح من النسخة الاحتياطية.`);
    } catch (err) {
      notify('error', extractFriendlyErrorMessage(err));
    }
  };

  // ---- Loading / Auth Gates ----
  if (!authReady) {
    return (
      <div dir="rtl" className="min-h-screen bg-[#F6F7F9] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-xl border border-slate-200 bg-white mx-auto flex items-center justify-center overflow-hidden">
            <img src={JAGUAR_EMBLEM_URL} alt="JAGUAR" referrerPolicy="no-referrer" className="w-9 h-9 object-contain" />
          </div>
          <p className="text-sm text-slate-500">جاري تجهيز نظام JAGUAR...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onSignIn={handleSignIn} error={authError} />;
  }

  if (workspaceError && !workspace && !loadingData) {
    return (
      <div dir="rtl" className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl border border-slate-200 bg-white mx-auto flex items-center justify-center overflow-hidden">
            <img src={JAGUAR_EMBLEM_URL} alt="JAGUAR" referrerPolicy="no-referrer" className="w-9 h-9 object-contain" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#0F172A]">تعذّر تحميل بيانات الشركة</h2>
          <p className="text-sm text-slate-600 leading-relaxed">{workspaceError}</p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void refreshWorkspace(user)}
              className="h-10 px-5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              إعادة المحاولة
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="h-10 px-5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors cursor-pointer"
            >
              تسجيل الخروج
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loadingData || !workspace) {
    return (
      <div dir="rtl" className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl border border-slate-200 bg-white mx-auto flex items-center justify-center overflow-hidden">
            <img src={JAGUAR_EMBLEM_URL} alt="JAGUAR" referrerPolicy="no-referrer" className="w-9 h-9 object-contain" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#0F172A]">جاري مزامنة بيانات شركتك</h2>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full w-2/3 bg-[#0F172A] rounded-full animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  const brandLogo = workspace.branding.logoDataUrl || JAGUAR_EMBLEM_URL;

  return (
    <div dir="rtl" className="min-h-screen bg-[#F6F7F9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:start-0 bg-[#0F172A] text-white z-30 border-e border-slate-800">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-800/80 shrink-0">
          <div className="w-9 h-9 rounded-lg bg-white overflow-hidden flex items-center justify-center shrink-0">
            <img src={brandLogo} alt="JAGUAR" referrerPolicy="no-referrer" className="w-full h-full object-contain p-0.5" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-lg font-extrabold tracking-tight leading-none text-white">
              JAGUAR
            </div>
            <div className="text-[11px] text-slate-400 truncate mt-1">
              {workspace.config.companyName}
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="التنقل الرئيسي">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full h-11 px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/75'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    active ? 'bg-amber-50 text-[#A87C44]' : 'bg-slate-800/80 text-slate-400'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={1.9} />
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNewInvoiceFromAnywhere('sale')}
            className="w-full h-10 rounded-lg bg-[#A87C44] hover:bg-[#936A37] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" strokeWidth={2.2} />
            فاتورة جديدة
          </button>
          <PWAInstallButton variant="sidebar" />
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="text-[11px] text-slate-400 truncate" dir="ltr">
              {user.email}
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="تسجيل الخروج"
              title="تسجيل الخروج"
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:ps-64 flex flex-col min-w-0 min-h-screen">
        {/* Compact Mobile Top Bar (<= 56px) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3.5 flex items-center justify-between gap-2.5 pt-safe">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src={brandLogo} alt="JAGUAR" referrerPolicy="no-referrer" className="w-8 h-8 rounded-lg border border-slate-200 object-contain p-0.5 bg-white shrink-0" />
            <div className="min-w-0">
              <span className="font-display text-base font-extrabold text-[#0F172A] leading-none block truncate">
                JAGUAR
              </span>
              <span className="text-[10px] text-slate-500 truncate block mt-0.5">
                {workspace.config.companyName}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => handleNewInvoiceFromAnywhere('sale')}
              className="h-10 px-3 rounded-lg bg-[#0F172A] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.3} />
              فاتورة
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="فتح القائمة"
              className="h-10 w-10 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center text-[#0F172A] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {section === 'dashboard' && (
            <DashboardView
              workspace={workspace}
              onNavigate={setSection}
              onNewInvoice={handleNewInvoiceFromAnywhere}
              onPreviewInvoice={(id) => {
                const found = workspace.invoices.find((i) => i.id === id);
                if (found) setPreviewInvoice(found);
              }}
              onSeedSample={handleSeedSample}
              seeding={seeding}
            />
          )}

          {section === 'invoices' && (
            <InvoicesView
              invoices={workspace.invoices}
              products={workspace.products}
              contacts={workspace.contacts}
              warehouses={workspace.warehouses}
              config={workspace.config}
              initialNewType={pendingNewInvoiceType}
              onClearInitialNewType={() => setPendingNewInvoiceType(null)}
              onCreateInvoice={handleCreateInvoice}
              onRecordPayment={handleRecordPayment}
              onCancelInvoice={handleCancelInvoice}
              onDeleteInvoice={handleDeleteInvoice}
              onPreviewInvoice={(inv) => setPreviewInvoice(inv)}
            />
          )}

          {section === 'inventory' && (
            <InventoryView
              warehouses={workspace.warehouses}
              products={workspace.products}
              stockMovements={workspace.stockMovements}
              config={workspace.config}
              onSaveWarehouse={handleSaveWarehouse}
              onDeleteWarehouse={handleDeleteWarehouse}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
              onAdjustStock={handleAdjustStock}
            />
          )}

          {section === 'contacts' && (
            <ContactsView
              contacts={workspace.contacts}
              invoices={workspace.invoices}
              config={workspace.config}
              onSaveContact={handleSaveContact}
              onDeleteContact={handleDeleteContact}
            />
          )}

          {section === 'finance' && (
            <FinanceView
              transactions={workspace.transactions}
              invoices={workspace.invoices}
              config={workspace.config}
              onSaveTransaction={handleSaveTransaction}
              onDeleteTransaction={handleDeleteTransaction}
            />
          )}

          {section === 'settings' && (
            <SettingsView
              workspace={workspace}
              userEmail={user.email || ''}
              onSaveConfig={handleSaveConfig}
              onSaveBranding={handleSaveBranding}
              onSaveDesign={handleSaveDesign}
              onOpenTemplatePreview={(override) => {
                const target = workspace.invoices[0] || buildSamplePreviewInvoice(workspace.config);
                setPreviewDesignOverride(override || null);
                setPreviewInvoice(target);
              }}
              onRestoreBackup={handleRestoreBackup}
              onSeedSample={handleSeedSample}
              onSignOut={handleSignOut}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Android Fixed Bottom Tab Bar (<= 64px) */}
      <nav
        aria-label="التنقل السفلي"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_TABS.map((tabId) => {
            const item = NAV_ITEMS.find((n) => n.id === tabId)!;
            const Icon = item.icon;
            const active = section === tabId;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => setSection(tabId)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer transition-colors relative ${
                  active ? 'text-[#0F172A]' : 'text-slate-400'
                }`}
              >
                {active && (
                  <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-[#A87C44]" />
                )}
                <Icon className={`w-5 h-5 ${active ? 'text-[#A87C44]' : ''}`} strokeWidth={active ? 2.1 : 1.75} />
                <span className={`text-[10.5px] leading-none whitespace-nowrap ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Drawer for All 6 Modules (including Customers & Suppliers) */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/45 flex justify-start" role="dialog" aria-modal="true">
          <div className="w-72 max-w-[82vw] h-full bg-[#0F172A] text-white flex flex-col p-4">
            <div className="flex items-center justify-between pb-4 mb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <img src={brandLogo} alt="JAGUAR" referrerPolicy="no-referrer" className="w-8 h-8 rounded-md bg-white object-contain p-0.5" />
                <span className="font-display text-lg font-extrabold">JAGUAR</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="إغلاق القائمة"
                className="p-2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1 flex-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full h-12 px-4 rounded-lg flex items-center gap-3 text-sm font-medium cursor-pointer ${
                      active ? 'bg-white text-[#0F172A]' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${active ? 'text-[#A87C44]' : 'text-slate-400'}`} />
                    {item.label}
                  </button>
                );
              })}
            </div>
            <div className="pt-3 mt-3 border-t border-slate-800 space-y-2">
              <PWAInstallButton variant="sidebar" />
            </div>
          </div>
          <button type="button" className="flex-1" aria-label="إغلاق" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Invoice PDF Preview Modal */}
      <InvoicePreviewModal
        invoice={previewInvoice}
        config={workspace.config}
        branding={workspace.branding}
        initialDesignOverride={previewDesignOverride}
        onSaveDesign={handleSaveDesign}
        onClose={() => {
          setPreviewInvoice(null);
          setPreviewDesignOverride(null);
        }}
        onNotify={notify}
      />

      {/* Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(confirmState?.open)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        loading={confirmLoading}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (!confirmState) return;
          setConfirmLoading(true);
          try {
            await confirmState.action();
            setConfirmState(null);
          } catch (err) {
            notify('error', extractFriendlyErrorMessage(err));
          } finally {
            setConfirmLoading(false);
          }
        }}
      />

      {/* Toast & Offline Status */}
      <OfflineIndicator />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <JaguarApp />
    </ErrorBoundary>
  );
}
