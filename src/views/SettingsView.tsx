import React, { useMemo, useRef, useState } from 'react';
import {
  Save,
  Upload,
  Download,
  ShieldCheck,
  Trash2,
  LogOut,
  FileJson,
  Database,
  Building2,
  LayoutTemplate,
  Stamp,
  Check,
  Eye,
  FileSignature,
  Image as ImageIcon,
  Palette,
  PanelTop,
  Table2,
  Type,
} from 'lucide-react';
import { CompanyStamp } from '../components/CompanyStamp';
import { SignaturePad } from '../components/SignaturePad';
import {
  buildSamplePreviewInvoice,
  INVOICE_TEMPLATE_META,
  resolveDesignExtras,
  resolveDesignFromConfig,
  ScaledInvoicePreview,
} from '../components/InvoiceTemplates';
import {
  FontsControlsPanel,
  HeaderControlsPanel,
  LogoControlsPanel,
  RowsControlsPanel,
} from '../components/DesignControls';
import {
  downloadBackupJson,
  parseAndValidateBackup,
  type ParsedBackupResult,
} from '../lib/backup';
import {
  compressImageFile,
  CURRENCIES,
  formatNumber,
  JAGUAR_EMBLEM_URL,
} from '../lib/utils';
import type {
  CompanyBranding,
  CompanyConfig,
  InvoiceDesignSettings,
  WorkspaceData,
} from '../types';

interface SettingsViewProps {
  workspace: WorkspaceData;
  userEmail: string;
  onSaveConfig: (config: Omit<CompanyConfig, 'ownerId' | 'updatedAt'>) => Promise<void>;
  onSaveBranding: (branding: Omit<CompanyBranding, 'ownerId' | 'updatedAt'>) => Promise<void>;
  onSaveDesign: (design: InvoiceDesignSettings) => Promise<void>;
  onOpenTemplatePreview: (designOverride?: Partial<InvoiceDesignSettings>) => void;
  onRestoreBackup: (parsed: ParsedBackupResult) => Promise<void>;
  onSeedSample: () => void;
  onSignOut: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function SettingsView({
  workspace,
  userEmail,
  onSaveConfig,
  onSaveBranding,
  onSaveDesign,
  onOpenTemplatePreview,
  onRestoreBackup,
  onSeedSample,
  onSignOut,
  onNotify,
}: SettingsViewProps) {
  const [subTab, setSubTab] = useState<'company' | 'templates' | 'branding' | 'backup'>('company');
  const [configForm, setConfigForm] = useState<Omit<CompanyConfig, 'ownerId' | 'updatedAt'>>(() => ({
    companyName: workspace.config.companyName,
    tagline: workspace.config.tagline,
    taxNumber: workspace.config.taxNumber,
    commercialReg: workspace.config.commercialReg,
    address: workspace.config.address,
    city: workspace.config.city,
    phone: workspace.config.phone,
    email: workspace.config.email,
    currency: workspace.config.currency,
    vatRate: workspace.config.vatRate,
    invoicePrefix: workspace.config.invoicePrefix,
    purchasePrefix: workspace.config.purchasePrefix,
    nextInvoiceSeq: workspace.config.nextInvoiceSeq,
    nextPurchaseSeq: workspace.config.nextPurchaseSeq,
    stampColor: workspace.config.stampColor,
    stampSubtitle: workspace.config.stampSubtitle,
    signerName: workspace.config.signerName,
    signerTitle: workspace.config.signerTitle,
    defaultTerms: workspace.config.defaultTerms,
    ...resolveDesignFromConfig(workspace.config),
  }));

  const [brandingForm, setBrandingForm] = useState<Omit<CompanyBranding, 'ownerId' | 'updatedAt'>>({
    logoDataUrl: workspace.branding.logoDataUrl,
    signatureDataUrl: workspace.branding.signatureDataUrl,
    stampDataUrl: workspace.branding.stampDataUrl,
    useGeneratedStamp: workspace.branding.useGeneratedStamp,
  });

  const [galleryDesign, setGalleryDesign] = useState<InvoiceDesignSettings>(() =>
    resolveDesignFromConfig(workspace.config)
  );
  const [designSubTab, setDesignSubTab] = useState<'gallery' | 'header' | 'logo' | 'fonts' | 'rows'>('gallery');
  const [templateFilter, setTemplateFilter] = useState<'all' | 'luxury' | 'corporate' | 'modern' | 'minimal'>('all');
  const [savingTemplateId, setSavingTemplateId] = useState<string | null>(null);
  const [savingDesignCustom, setSavingDesignCustom] = useState(false);

  React.useEffect(() => {
    setConfigForm({
      companyName: workspace.config.companyName,
      tagline: workspace.config.tagline,
      taxNumber: workspace.config.taxNumber,
      commercialReg: workspace.config.commercialReg,
      address: workspace.config.address,
      city: workspace.config.city,
      phone: workspace.config.phone,
      email: workspace.config.email,
      currency: workspace.config.currency,
      vatRate: workspace.config.vatRate,
      invoicePrefix: workspace.config.invoicePrefix,
      purchasePrefix: workspace.config.purchasePrefix,
      nextInvoiceSeq: workspace.config.nextInvoiceSeq,
      nextPurchaseSeq: workspace.config.nextPurchaseSeq,
      stampColor: workspace.config.stampColor,
      stampSubtitle: workspace.config.stampSubtitle,
      signerName: workspace.config.signerName,
      signerTitle: workspace.config.signerTitle,
      defaultTerms: workspace.config.defaultTerms,
      ...resolveDesignFromConfig(workspace.config),
    });
    setBrandingForm({
      logoDataUrl: workspace.branding.logoDataUrl,
      signatureDataUrl: workspace.branding.signatureDataUrl,
      stampDataUrl: workspace.branding.stampDataUrl,
      useGeneratedStamp: workspace.branding.useGeneratedStamp,
    });
    setGalleryDesign(resolveDesignFromConfig(workspace.config));
  }, [workspace.config, workspace.branding]);

  const previewInvoice = useMemo(
    () => workspace.invoices[0] || buildSamplePreviewInvoice({ ...workspace.config, ...configForm }),
    [workspace.invoices, workspace.config, configForm]
  );

  const liveConfig: CompanyConfig = useMemo(
    () => ({ ...workspace.config, ...configForm }),
    [workspace.config, configForm]
  );

  const liveBranding: CompanyBranding = useMemo(
    () => ({ ...workspace.branding, ...brandingForm }),
    [workspace.branding, brandingForm]
  );

  const [savingConfig, setSavingConfig] = useState(false);
  const [savingBranding, setSavingBranding] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<ParsedBackupResult | null>(null);
  const [restoring, setRestoring] = useState(false);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await onSaveConfig(configForm);
    } finally {
      setSavingConfig(false);
    }
  };

  const handleApplyDefaultTemplate = async (design: InvoiceDesignSettings) => {
    setSavingTemplateId(design.invoiceTemplate);
    try {
      await onSaveDesign(design);
      setGalleryDesign(design);
    } finally {
      setSavingTemplateId(null);
    }
  };

  const handleSaveCustomDesign = async () => {
    setSavingDesignCustom(true);
    try {
      await onSaveDesign(galleryDesign);
    } finally {
      setSavingDesignCustom(false);
    }
  };

  const updateGalleryDesign = (patch: Partial<InvoiceDesignSettings>) => {
    setGalleryDesign((prev) => ({ ...prev, ...patch }));
  };

  const activeTemplateMeta =
    INVOICE_TEMPLATE_META.find((t) => t.id === galleryDesign.invoiceTemplate) || INVOICE_TEMPLATE_META[0];
  const filteredTemplates =
    templateFilter === 'all'
      ? INVOICE_TEMPLATE_META
      : INVOICE_TEMPLATE_META.filter((t) => t.category === templateFilter);

  const handleUploadAsset = async (
    file: File | undefined,
    field: 'logoDataUrl' | 'signatureDataUrl' | 'stampDataUrl'
  ) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(
        file,
        field === 'logoDataUrl' ? 400 : 380,
        field === 'logoDataUrl' ? 400 : 280,
        'image/png'
      );
      const next = {
        ...brandingForm,
        [field]: dataUrl,
        ...(field === 'stampDataUrl' ? { useGeneratedStamp: false } : {}),
      };
      setBrandingForm(next);
      onNotify('success', 'تم تجهيز الصورة. اضغط "حفظ الهوية البصرية" لتأكيد الحفظ السحابي.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'تعذّر قراءة الصورة.');
    }
  };

  const handleSaveBranding = async () => {
    setSavingBranding(true);
    try {
      await onSaveBranding(brandingForm);
    } finally {
      setSavingBranding(false);
    }
  };

  const handleExportBackup = async () => {
    try {
      await downloadBackupJson(workspace);
      onNotify('success', 'تم تصدير النسخة الاحتياطية الآمنة (JSON + SHA-256).');
    } catch {
      onNotify('error', 'تعذّر تصدير النسخة الاحتياطية.');
    }
  };

  const handleBackupFileSelected = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = await parseAndValidateBackup(file);
      setPendingRestore(parsed);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'ملف النسخة غير صالح.');
    } finally {
      if (restoreInputRef.current) restoreInputRef.current.value = '';
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore) return;
    setRestoring(true);
    try {
      await onRestoreBackup(pendingRestore);
      setPendingRestore(null);
    } finally {
      setRestoring(false);
    }
  };

  const tabs = [
    { id: 'company', label: 'بيانات الشركة', icon: Building2 },
    { id: 'templates', label: 'قوالب الفواتير', icon: LayoutTemplate },
    { id: 'branding', label: 'الشعار والختم والتوقيع', icon: Stamp },
    { id: 'backup', label: 'النسخ الاحتياطي', icon: ShieldCheck },
  ] as const;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="hidden sm:flex w-11 h-11 rounded-xl bg-[#0F172A] text-white items-center justify-center shrink-0">
            <Building2 className="w-5 h-5 text-[#E6C98F]" strokeWidth={1.85} />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
              الإعدادات والهوية والقوالب
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              الحساب المتصل: <span dir="ltr" className="font-mono text-xs">{userEmail}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center justify-center gap-2 h-11 sm:h-10 px-4 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer w-full sm:w-auto"
        >
          <LogOut className="w-4 h-4" />
          تسجيل الخروج
        </button>
      </div>

      {/* Scrollable Mobile-Friendly Sub Tabs with Icons */}
      <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl min-w-max">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`h-10 px-3.5 sm:px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  active ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#A87C44]' : 'text-slate-500'}`} strokeWidth={1.9} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Company Settings */}
      {subTab === 'company' && (
        <form onSubmit={handleSaveConfig} className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5 max-w-4xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">اسم الشركة *</label>
              <input type="text" required value={configForm.companyName} onChange={(e) => setConfigForm({ ...configForm, companyName: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">الشعار اللفظي / الوصف</label>
              <input type="text" value={configForm.tagline} onChange={(e) => setConfigForm({ ...configForm, tagline: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">الرقم الضريبي</label>
              <input type="text" value={configForm.taxNumber} onChange={(e) => setConfigForm({ ...configForm, taxNumber: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">السجل التجاري</label>
              <input type="text" value={configForm.commercialReg} onChange={(e) => setConfigForm({ ...configForm, commercialReg: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">المدينة</label>
              <input type="text" value={configForm.city} onChange={(e) => setConfigForm({ ...configForm, city: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">رقم الهاتف</label>
              <input type="tel" value={configForm.phone} onChange={(e) => setConfigForm({ ...configForm, phone: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">العنوان التفصيلي</label>
              <input type="text" value={configForm.address} onChange={(e) => setConfigForm({ ...configForm, address: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">العملة</label>
              <select value={configForm.currency} onChange={(e) => setConfigForm({ ...configForm, currency: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm">
                {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">نسبة ضريبة القيمة المضافة (%)</label>
              <input type="number" step="0.5" min="0" max="100" value={configForm.vatRate} onChange={(e) => setConfigForm({ ...configForm, vatRate: Number(e.target.value) })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">بادئة فواتير المبيعات</label>
              <input type="text" value={configForm.invoicePrefix} onChange={(e) => setConfigForm({ ...configForm, invoicePrefix: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">بادئة فواتير المشتريات</label>
              <input type="text" value={configForm.purchasePrefix} onChange={(e) => setConfigForm({ ...configForm, purchasePrefix: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">اسم المسؤول المعتمد للتوقيع</label>
              <input type="text" value={configForm.signerName} onChange={(e) => setConfigForm({ ...configForm, signerName: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">المسمى الوظيفي</label>
              <input type="text" value={configForm.signerTitle} onChange={(e) => setConfigForm({ ...configForm, signerTitle: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">عنوان الختم الرسمي</label>
              <input type="text" value={configForm.stampSubtitle} onChange={(e) => setConfigForm({ ...configForm, stampSubtitle: e.target.value })} placeholder="الإدارة المالية" className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">لون الختم</label>
              <div className="flex items-center gap-2">
                {['#0F172A', '#1E3A8A', '#0F766E', '#991B1B', '#A87C44'].map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setConfigForm({ ...configForm, stampColor: color })}
                    aria-label={`اختيار لون ${color}`}
                    className={`w-9 h-9 rounded-full border-2 cursor-pointer ${
                      configForm.stampColor === color ? 'border-[#0F172A] scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">الشروط الافتراضية أسفل الفاتورة</label>
              <textarea rows={2} value={configForm.defaultTerms} onChange={(e) => setConfigForm({ ...configForm, defaultTerms: e.target.value })} className="w-full p-3 rounded-lg border border-slate-300 text-sm" />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button type="submit" disabled={savingConfig} className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-6 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-[#1E293B] cursor-pointer disabled:opacity-60">
              <Save className="w-4 h-4" />
              {savingConfig ? 'جاري الحفظ...' : 'حفظ إعدادات الشركة'}
            </button>
          </div>
        </form>
      )}

      {/* Upgraded Inline Templates & Full Design Studio Panel */}
      {subTab === 'templates' && (
        <div className="space-y-5">
          {/* Header & Sub-Navigation */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[#A87C44]" />
                  استوديو القوالب والترويسة والشعار والخطوط والصفوف
                </h2>
                <p className="text-xs text-slate-500">
                  12 قالباً فاخراً و14 خطاً عربياً مع ضبط كامل للترويسة واللوقو والصفوف — يمكنك حفظ التعديلات مباشرة لتطبيقها على جميع فواتيرك.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenTemplatePreview(galleryDesign)}
                  className="h-10 px-3.5 rounded-lg border border-slate-300 bg-white text-[#0F172A] text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5" />
                  معاينة كاملة
                </button>
                <button
                  type="button"
                  disabled={savingDesignCustom}
                  onClick={() => void handleSaveCustomDesign()}
                  className="h-10 px-4 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingDesignCustom ? 'جاري الحفظ...' : 'حفظ التصميم كافتراضي'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto -mx-2 px-2">
              <div className="inline-flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl min-w-max">
                {([
                  { id: 'gallery', label: 'القوالب (12)', icon: LayoutTemplate },
                  { id: 'fonts', label: 'الخطوط (14)', icon: Type },
                  { id: 'header', label: 'ضبط الترويسة', icon: PanelTop },
                  { id: 'logo', label: 'ضبط اللوقو', icon: ImageIcon },
                  { id: 'rows', label: 'ضبط الصفوف', icon: Table2 },
                ] as const).map((item) => {
                  const Icon = item.icon;
                  const active = designSubTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setDesignSubTab(item.id)}
                      className={`h-9 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#0F172A] shadow-xs'
                          : 'text-slate-600 hover:text-[#0F172A]'
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#A87C44]' : 'text-slate-500'}`} />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 12 Live Templates Gallery */}
          {designSubTab === 'gallery' && (
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 flex-wrap">
                {([
                  ['all', 'الكل (12)'],
                  ['luxury', 'فاخرة'],
                  ['corporate', 'مؤسسية'],
                  ['modern', 'عصرية'],
                  ['minimal', 'مينيمال'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setTemplateFilter(val)}
                    className={`h-8 px-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      templateFilter === val
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {filteredTemplates.map((tpl) => {
                  const isCurrentDefault = workspace.config.invoiceTemplate === tpl.id;
                  const cardDesign: InvoiceDesignSettings = {
                    ...galleryDesign,
                    invoiceTemplate: tpl.id,
                    invoiceAccent:
                      galleryDesign.invoiceTemplate === tpl.id
                        ? galleryDesign.invoiceAccent
                        : tpl.accent,
                    invoiceFont:
                      galleryDesign.invoiceTemplate === tpl.id
                        ? galleryDesign.invoiceFont
                        : tpl.recommendedFont,
                    headerLayout:
                      galleryDesign.invoiceTemplate === tpl.id
                        ? galleryDesign.headerLayout
                        : 'template',
                    designExtras: {
                      ...resolveDesignExtras(galleryDesign.designExtras),
                      headerBgMode:
                        galleryDesign.invoiceTemplate === tpl.id
                          ? resolveDesignExtras(galleryDesign.designExtras).headerBgMode
                          : 'template',
                    },
                  };
                  const isSaving = savingTemplateId === tpl.id;

                  return (
                    <div
                      key={tpl.id}
                      className={`bg-white rounded-2xl border overflow-hidden flex flex-col transition-all ${
                        isCurrentDefault
                          ? 'border-[#0F172A] ring-2 ring-[#0F172A]/12 shadow-sm'
                          : 'border-slate-200 hover:border-slate-400 hover:shadow-sm'
                      }`}
                    >
                      <div className="p-3 bg-slate-100 border-b border-slate-200 relative">
                        <div className="rounded-lg overflow-hidden border border-slate-200 shadow-sm bg-white">
                          <ScaledInvoicePreview
                            invoice={previewInvoice}
                            config={liveConfig}
                            branding={liveBranding}
                            design={cardDesign}
                          />
                        </div>

                        {isCurrentDefault && (
                          <div className="absolute top-5 start-5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0F172A] text-white text-[11px] font-semibold shadow">
                            <Check className="w-3 h-3 text-[#E6C98F]" strokeWidth={2.5} />
                            الافتراضي
                          </div>
                        )}
                      </div>

                      <div className="p-4 flex flex-col gap-3 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-bold text-[#0F172A]">{tpl.name}</h3>
                              <span className="text-[10.5px] font-semibold text-[#A87C44]">{tpl.badge}</span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{tpl.subtitle}</p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0 pt-1">
                            <span className="w-3.5 h-3.5 rounded-full border border-white ring-1 ring-slate-200" style={{ backgroundColor: tpl.primary }} />
                            <span className="w-3.5 h-3.5 rounded-full border border-white ring-1 ring-slate-200" style={{ backgroundColor: tpl.accent }} />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 mt-auto pt-1">
                          <button
                            type="button"
                            onClick={() => onOpenTemplatePreview(cardDesign)}
                            className="h-10 rounded-lg border border-slate-300 bg-white text-[#0F172A] text-xs font-semibold hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            معاينة وتخصيص
                          </button>
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => void handleApplyDefaultTemplate(cardDesign)}
                            className={`h-10 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors ${
                              isCurrentDefault
                                ? 'bg-[#0F766E] text-white hover:bg-teal-800'
                                : 'bg-[#0F172A] text-white hover:bg-[#1E293B]'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            {isSaving ? 'جاري الحفظ...' : isCurrentDefault ? 'مُفعّل حالياً' : 'تعيين كافتراضي'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Split Controls + Live Sticky Preview for Fonts / Header / Logo / Rows */}
          {designSubTab !== 'gallery' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-6 xl:col-span-7 bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
                {designSubTab === 'fonts' && (
                  <FontsControlsPanel
                    design={galleryDesign}
                    onChange={updateGalleryDesign}
                  />
                )}
                {designSubTab === 'header' && (
                  <HeaderControlsPanel
                    design={galleryDesign}
                    primary={activeTemplateMeta.primary}
                    onChange={updateGalleryDesign}
                  />
                )}
                {designSubTab === 'logo' && (
                  <LogoControlsPanel
                    design={galleryDesign}
                    onChange={updateGalleryDesign}
                  />
                )}
                {designSubTab === 'rows' && (
                  <RowsControlsPanel
                    design={galleryDesign}
                    primary={activeTemplateMeta.primary}
                    onChange={updateGalleryDesign}
                  />
                )}
              </div>

              <div className="lg:col-span-6 xl:col-span-5 lg:sticky lg:top-6 space-y-3">
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                    <span className="font-bold text-[#0F172A]">معاينة مباشرة — {activeTemplateMeta.name}</span>
                    <span className="font-mono text-[11px] text-slate-500">{galleryDesign.invoiceFont}</span>
                  </div>
                  <div className="p-3 bg-slate-100">
                    <div className="rounded-lg overflow-hidden border border-slate-200 shadow-sm bg-white">
                      <ScaledInvoicePreview
                        invoice={previewInvoice}
                        config={liveConfig}
                        branding={liveBranding}
                        design={galleryDesign}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Branding: Logo, Signature, Stamp */}
      {subTab === 'branding' && (
        <div className="space-y-5 max-w-5xl">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
            {/* Logo Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-100 text-[#0F172A] flex items-center justify-center shrink-0">
                  <ImageIcon className="w-4 h-4 text-[#A87C44]" strokeWidth={1.9} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">شعار الشركة</h2>
                  <p className="text-xs text-slate-500 mt-0.5">يظهر أعلى كل فاتورة PDF وفي لوحة التحكم</p>
                </div>
              </div>
              <div className="h-36 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center p-4">
                <img
                  src={brandingForm.logoDataUrl || JAGUAR_EMBLEM_URL}
                  alt="معاينة شعار الشركة"
                  referrerPolicy="no-referrer"
                  className="max-h-28 max-w-full object-contain"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="flex-1 h-11 sm:h-10 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0F172A] hover:bg-slate-50 flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  رفع شعار
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadAsset(e.target.files?.[0], 'logoDataUrl')} />
                </label>
                {brandingForm.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setBrandingForm({ ...brandingForm, logoDataUrl: '' })}
                    className="h-11 w-11 sm:h-10 sm:w-10 rounded-lg border border-slate-200 text-slate-500 hover:text-[#BE123C] flex items-center justify-center cursor-pointer"
                    aria-label="إزالة الشعار المخصص"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Official Stamp Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-50 text-[#A87C44] flex items-center justify-center shrink-0">
                  <Stamp className="w-4 h-4" strokeWidth={1.9} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">الختم الرسمي</h2>
                  <p className="text-xs text-slate-500 mt-0.5">استخدم الختم التلقائي أو ارفع صورة ختمك</p>
                </div>
              </div>
              <div className="h-36 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center p-2">
                <CompanyStamp
                  config={{ ...workspace.config, ...configForm }}
                  branding={{ ...workspace.branding, ...brandingForm }}
                  size={112}
                />
              </div>
              <div className="space-y-2">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={brandingForm.useGeneratedStamp}
                    onChange={(e) => setBrandingForm({ ...brandingForm, useGeneratedStamp: e.target.checked })}
                    className="w-4 h-4 accent-[#0F172A]"
                  />
                  استخدام الختم الرقمي التلقائي باسم الشركة
                </label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 h-11 sm:h-10 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0F172A] hover:bg-slate-50 flex items-center justify-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    رفع صورة ختم
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadAsset(e.target.files?.[0], 'stampDataUrl')} />
                  </label>
                  {brandingForm.stampDataUrl && (
                    <button
                      type="button"
                      onClick={() => setBrandingForm({ ...brandingForm, stampDataUrl: '', useGeneratedStamp: true })}
                      className="h-11 w-11 sm:h-10 sm:w-10 rounded-lg border border-slate-200 text-slate-500 hover:text-[#BE123C] flex items-center justify-center cursor-pointer"
                      aria-label="حذف الختم المرفوع"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Signature Upload Preview */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-teal-50 text-[#0F766E] flex items-center justify-center shrink-0">
                  <FileSignature className="w-4 h-4" strokeWidth={1.9} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">التوقيع المعتمد</h2>
                  <p className="text-xs text-slate-500 mt-0.5">يُدرج أسفل كل فاتورة PDF رسمية</p>
                </div>
              </div>
              <div className="h-36 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center p-4">
                {brandingForm.signatureDataUrl ? (
                  <img
                    src={brandingForm.signatureDataUrl}
                    alt="معاينة التوقيع"
                    referrerPolicy="no-referrer"
                    className="max-h-24 max-w-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-slate-400">لم يتم إضافة توقيع بعد</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <label className="flex-1 h-11 sm:h-10 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0F172A] hover:bg-slate-50 flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  رفع صورة توقيع
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadAsset(e.target.files?.[0], 'signatureDataUrl')} />
                </label>
                {brandingForm.signatureDataUrl && (
                  <button
                    type="button"
                    onClick={() => setBrandingForm({ ...brandingForm, signatureDataUrl: '' })}
                    className="h-11 w-11 sm:h-10 sm:w-10 rounded-lg border border-slate-200 text-slate-500 hover:text-[#BE123C] flex items-center justify-center cursor-pointer"
                    aria-label="حذف التوقيع"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Draw Signature Pad */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
            <h3 className="text-sm font-bold text-[#0F172A] mb-3 flex items-center gap-2">
              <FileSignature className="w-4 h-4 text-[#A87C44]" />
              أو ارسم التوقيع مباشرة هنا (متوافق مع شاشات اللمس والجوال)
            </h3>
            <SignaturePad
              initialDataUrl={brandingForm.signatureDataUrl}
              onSave={(dataUrl) => {
                setBrandingForm((prev) => ({ ...prev, signatureDataUrl: dataUrl }));
                if (dataUrl) onNotify('success', 'تم التقاط التوقيع. اضغط "حفظ الهوية البصرية" للاعتماد النهائي.');
              }}
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={savingBranding}
              onClick={handleSaveBranding}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-6 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-[#1E293B] cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {savingBranding ? 'جاري الحفظ...' : 'حفظ الهوية البصرية'}
            </button>
          </div>
        </div>
      )}

      {/* Backup & Restore */}
      {subTab === 'backup' && (
        <div className="space-y-5 max-w-4xl">
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#0F766E] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" strokeWidth={1.9} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">النسخ الاحتياطي السحابي والمحلي</h2>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  يتم حفظ جميع بياناتك تلقائياً في قاعدة بيانات سحابية مؤمّنة ومعزولة لحسابك فقط. يمكنك أيضاً تنزيل نسخة احتياطية كاملة بصيغة JSON محمية ببصمة تحقق SHA-256 واسترجاعها في أي وقت.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-y border-slate-100 text-xs">
              <div>
                <span className="text-slate-500 block">الفواتير</span>
                <span className="font-mono text-base font-bold text-[#0F172A] tabular-nums">{formatNumber(workspace.invoices.length)}</span>
              </div>
              <div>
                <span className="text-slate-500 block">الأصناف</span>
                <span className="font-mono text-base font-bold text-[#0F172A] tabular-nums">{formatNumber(workspace.products.length)}</span>
              </div>
              <div>
                <span className="text-slate-500 block">العملاء والموردون</span>
                <span className="font-mono text-base font-bold text-[#0F172A] tabular-nums">{formatNumber(workspace.contacts.length)}</span>
              </div>
              <div>
                <span className="text-slate-500 block">العمليات المالية</span>
                <span className="font-mono text-base font-bold text-[#0F172A] tabular-nums">{formatNumber(workspace.transactions.length)}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-5">
              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-[#1E293B] cursor-pointer"
              >
                <Download className="w-4 h-4" />
                تصدير نسخة احتياطية كاملة (JSON)
              </button>

              <label className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg border border-slate-300 bg-white text-[#0F172A] text-sm font-semibold hover:bg-slate-50 cursor-pointer">
                <FileJson className="w-4 h-4 text-[#A87C44]" />
                استرجاع نسخة احتياطية
                <input
                  ref={restoreInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => handleBackupFileSelected(e.target.files?.[0])}
                />
              </label>
            </div>
          </div>

          {pendingRestore && (
            <div className="bg-amber-50/60 border border-amber-300 rounded-xl p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-bold text-[#0F172A]">تم التحقق من سلامة النسخة الاحتياطية (SHA-256)</h3>
              <p className="text-xs text-slate-700 leading-relaxed">
                تاريخ التصدير: <span className="font-mono">{pendingRestore.payload.exportedAt.slice(0, 10)}</span> · تحتوي على:{' '}
                <strong className="font-mono">{pendingRestore.payload.data.invoices.length}</strong> فاتورة،{' '}
                <strong className="font-mono">{pendingRestore.payload.data.products.length}</strong> صنف،{' '}
                <strong className="font-mono">{pendingRestore.payload.data.contacts.length}</strong> جهة،{' '}
                <strong className="font-mono">{pendingRestore.payload.data.transactions.length}</strong> عملية مالية.
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <button
                  type="button"
                  disabled={restoring}
                  onClick={handleConfirmRestore}
                  className="h-11 sm:h-10 px-5 rounded-lg bg-[#0F766E] text-white text-sm font-semibold hover:bg-teal-800 cursor-pointer disabled:opacity-60"
                >
                  {restoring ? 'جاري الاسترجاع...' : 'تأكيد واسترجاع البيانات الآن'}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingRestore(null)}
                  className="h-11 sm:h-10 px-4 rounded-lg border border-slate-300 bg-white text-sm font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}

          {workspace.invoices.length === 0 && workspace.products.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-50 text-[#A87C44] flex items-center justify-center shrink-0">
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">هل تريد تجربة التطبيق ببيانات جاهزة؟</h3>
                  <p className="text-xs text-slate-500 mt-0.5">يضيف مستودعاً و4 أصناف و3 جهات وفاتورتين و5 قيود مالية يمكنك حذفها لاحقاً.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onSeedSample}
                className="inline-flex items-center justify-center gap-2 h-11 sm:h-10 px-4 rounded-lg border border-[#A87C44] text-sm font-semibold text-[#0F172A] hover:bg-amber-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Database className="w-4 h-4 text-[#A87C44]" />
                تحميل بيانات تجريبية
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
