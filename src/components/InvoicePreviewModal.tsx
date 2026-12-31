import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Download,
  Printer,
  X,
  LayoutTemplate,
  PanelTop,
  Type,
  Table2,
  FileCheck2,
  ImageDown,
  MessageCircle,
  Save,
  SlidersHorizontal,
  Check,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Share2,
  RotateCcw,
  Image as ImageIcon,
} from 'lucide-react';
import {
  INVOICE_TEMPLATE_META,
  InvoiceDocumentRenderer,
  resolveDesignFromConfig,
  ScaledInvoicePreview,
} from './InvoiceTemplates';
import {
  FontsControlsPanel,
  HeaderControlsPanel,
  LogoControlsPanel,
  RowsControlsPanel,
} from './DesignControls';
import {
  exportElementToPdf,
  exportElementToPng,
  printInvoiceSheet,
  shareInvoiceToWhatsApp,
} from '../lib/pdf';
import { INVOICE_STATUS_LABELS } from '../lib/utils';
import type {
  CompanyBranding,
  CompanyConfig,
  Invoice,
  InvoiceDesignSettings,
} from '../types';

interface InvoicePreviewModalProps {
  invoice: Invoice | null;
  config: CompanyConfig;
  branding: CompanyBranding;
  initialDesignOverride?: Partial<InvoiceDesignSettings> | null;
  onSaveDesign: (design: InvoiceDesignSettings) => Promise<void>;
  onClose: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

type StudioTab = 'templates' | 'header' | 'logo' | 'font' | 'table' | 'footer';

// Shared controls are imported from ./DesignControls

export function InvoicePreviewModal({
  invoice,
  config,
  branding,
  initialDesignOverride,
  onSaveDesign,
  onClose,
  onNotify,
}: InvoicePreviewModalProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [design, setDesign] = useState<InvoiceDesignSettings>(() => ({
    ...resolveDesignFromConfig(config),
    ...(initialDesignOverride || {}),
  }));
  const [studioOpen, setStudioOpen] = useState(true);
  const [studioTab, setStudioTab] = useState<StudioTab>('templates');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [savingDesign, setSavingDesign] = useState(false);

  const [fitScale, setFitScale] = useState(1);
  const [manualZoom, setManualZoom] = useState<number | null>(null);
  const activeScale = manualZoom ?? fitScale;

  useEffect(() => {
    if (invoice) {
      setDesign({
        ...resolveDesignFromConfig(config),
        ...(initialDesignOverride || {}),
      });
      setManualZoom(null);
    }
  }, [invoice, config, initialDesignOverride]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setStudioOpen(false);
    }
  }, [invoice]);

  useLayoutEffect(() => {
    if (!invoice) return;
    const el = canvasRef.current;
    if (!el) return;
    const calc = () => {
      const padding = window.innerWidth < 640 ? 20 : 48;
      const available = el.clientWidth - padding;
      if (available > 0) {
        const computed = Math.min(1, Math.max(0.32, available / 794));
        setFitScale(Number(computed.toFixed(3)));
      }
    };
    calc();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(calc);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, [invoice, studioOpen]);

  if (!invoice) return null;

  const updateDesign = (patch: Partial<InvoiceDesignSettings>) => {
    setDesign((prev) => ({ ...prev, ...patch }));
  };

  const handleResetDesign = () => {
    setDesign(resolveDesignFromConfig(config));
    onNotify('success', 'تمت إعادة ضبط التصميم إلى الإعدادات المحفوظة للشركة.');
  };

  const handleDownloadPdf = async () => {
    if (!sheetRef.current) return;
    setBusyAction('pdf');
    try {
      await exportElementToPdf(sheetRef.current, `${invoice.invoiceNumber}-${invoice.contactName}.pdf`);
      onNotify('success', `تم تحميل الفاتورة ${invoice.invoiceNumber} بصيغة PDF بنجاح.`);
    } catch {
      onNotify('error', 'تعذّر إنشاء PDF مباشرة. جرّب زر الطباعة وحفظها كـ PDF.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadImage = async () => {
    if (!sheetRef.current) return;
    setBusyAction('img');
    try {
      await exportElementToPng(sheetRef.current, `${invoice.invoiceNumber}-${invoice.contactName}.png`);
      onNotify('success', `تم حفظ صورة الفاتورة ${invoice.invoiceNumber} بجودة عالية.`);
    } catch {
      onNotify('error', 'تعذّر تصدير صورة الفاتورة.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleWhatsAppShare = async (mode: 'pdf' | 'image') => {
    if (!sheetRef.current) return;
    setBusyAction(mode === 'pdf' ? 'wa-pdf' : 'wa-img');
    try {
      const effectiveConfig: CompanyConfig = { ...config, ...design };
      const res = await shareInvoiceToWhatsApp(mode, sheetRef.current, invoice, effectiveConfig);
      if (res.method === 'native') {
        onNotify('success', `تم فتح قائمة المشاركة لإرسال الفاتورة (${mode === 'pdf' ? 'PDF' : 'صورة'}) عبر واتساب.`);
      } else if (res.copiedToClipboard) {
        onNotify('success', 'تم تحميل صورة الفاتورة ونسخها للحافظة — افتح محادثة واتساب واضغط لصق (Ctrl+V) لإرسالها فوراً.');
      } else {
        onNotify(
          'success',
          mode === 'pdf'
            ? 'تم تحميل ملف PDF وفتح واتساب بملخص الفاتورة — أرفق الملف المحمّل وأرسله مباشرة.'
            : 'تم تحميل صورة الفاتورة وفتح واتساب بملخص الفاتورة — أرفق الصورة وأرسلها مباشرة.'
        );
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      onNotify('error', 'تعذّر تجهيز الفاتورة للإرسال عبر واتساب.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveDefaultDesign = async () => {
    setSavingDesign(true);
    try {
      await onSaveDesign(design);
    } finally {
      setSavingDesign(false);
    }
  };

  const currentMeta = INVOICE_TEMPLATE_META.find((t) => t.id === design.invoiceTemplate) || INVOICE_TEMPLATE_META[0];
  const scaledHeight = Math.round(1080 * activeScale);
  const scaledWidth = Math.round(794 * activeScale);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-[2px] flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`استوديو ومعاينة الفاتورة ${invoice.invoiceNumber}`}
    >
      {/* Top Toolbar */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-5 h-14 sm:h-16 flex items-center justify-between gap-2 shrink-0 pt-safe">
        <div className="min-w-0 flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المعاينة"
            className="h-10 w-10 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer shrink-0 sm:hidden"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-[#0F172A] truncate leading-tight">
              الفاتورة {invoice.invoiceNumber}
            </h2>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              {invoice.contactName} · {INVOICE_STATUS_LABELS[invoice.status]}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStudioOpen((v) => !v)}
            className={`hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              studioOpen
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : 'bg-white text-[#0F172A] border-slate-300 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>استوديو التصميم</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setStudioOpen((v) => !v)}
            className={`sm:hidden inline-flex items-center gap-1.5 h-10 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              studioOpen
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : 'bg-white text-[#0F172A] border-slate-300'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>تخصيص</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => handleWhatsAppShare('pdf')}
            className="hidden md:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            title="إرسال الفاتورة PDF مباشرة عبر واتساب"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            {busyAction === 'wa-pdf' ? 'جاري التجهيز...' : 'واتساب PDF'}
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => handleWhatsAppShare('image')}
            className="hidden md:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#15803D] text-[#15803D] bg-white hover:bg-green-50 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            title="إرسال الفاتورة كصورة عالية الدقة عبر واتساب"
          >
            <Share2 className="w-3.5 h-3.5" />
            {busyAction === 'wa-img' ? 'جاري التجهيز...' : 'واتساب صورة'}
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleDownloadImage}
            className="hidden xl:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <ImageDown className="w-3.5 h-3.5" />
            {busyAction === 'img' ? '...' : 'حفظ صورة'}
          </button>
          <button
            type="button"
            onClick={printInvoiceSheet}
            className="hidden lg:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            طباعة
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 h-10 sm:h-9 px-3 sm:px-3.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{busyAction === 'pdf' ? 'جاري التصدير...' : 'تحميل PDF'}</span>
            <span className="sm:hidden">PDF</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المعاينة"
            className="hidden sm:flex h-9 w-9 rounded-lg border border-slate-200 items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        {studioOpen && (
          <button
            type="button"
            aria-label="إغلاق لوحة التصميم"
            onClick={() => setStudioOpen(false)}
            className="lg:hidden fixed inset-0 bg-black/40 z-20 cursor-pointer"
          />
        )}

        {/* Design Studio Sidebar / Mobile Bottom Sheet */}
        {studioOpen && (
          <aside className="fixed lg:static inset-x-0 bottom-0 lg:inset-auto max-h-[82vh] lg:max-h-none w-full lg:w-[376px] bg-white rounded-t-3xl lg:rounded-none border-t lg:border-t-0 lg:border-e border-slate-200 shadow-2xl lg:shadow-none flex flex-col shrink-0 z-30">
            {/* Mobile Sheet Handle */}
            <div className="lg:hidden flex items-center justify-between px-4 pt-3 pb-1 shrink-0">
              <div className="w-10" />
              <div className="w-10 h-1 rounded-full bg-slate-300" />
              <button
                type="button"
                onClick={() => setStudioOpen(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 6 Studio Tabs */}
            <div className="grid grid-cols-6 border-b border-slate-200 bg-slate-50 shrink-0">
              {([
                { id: 'templates', label: 'القوالب', icon: LayoutTemplate },
                { id: 'header', label: 'الترويسة', icon: PanelTop },
                { id: 'logo', label: 'اللوقو', icon: ImageIcon },
                { id: 'font', label: 'الخطوط', icon: Type },
                { id: 'table', label: 'الصفوف', icon: Table2 },
                { id: 'footer', label: 'التذييل', icon: FileCheck2 },
              ] as const).map((t) => {
                const Icon = t.icon;
                const active = studioTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setStudioTab(t.id)}
                    className={`py-2.5 px-0.5 flex flex-col items-center gap-1 text-[10px] font-semibold border-b-2 transition-colors cursor-pointer min-h-[54px] justify-center ${
                      active
                        ? 'border-[#0F172A] text-[#0F172A] bg-white'
                        : 'border-transparent text-slate-500 hover:text-[#0F172A]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-[#A87C44]' : ''}`} strokeWidth={1.9} />
                    <span className="truncate max-w-full">{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Studio Body */}
            <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-5">
              {/* TAB 1: Live Templates (12 templates) */}
              {studioTab === 'templates' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-slate-600 font-medium">
                      معاينة حية لـ {INVOICE_TEMPLATE_META.length} قالباً احترافياً:
                    </p>
                    <button
                      type="button"
                      onClick={handleResetDesign}
                      className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-500 hover:text-[#0F172A] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>المحفوظ</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {INVOICE_TEMPLATE_META.map((tpl) => {
                      const active = design.invoiceTemplate === tpl.id;
                      const previewDesign: InvoiceDesignSettings = {
                        ...design,
                        invoiceTemplate: tpl.id,
                        invoiceAccent: tpl.accent,
                        invoiceFont: tpl.recommendedFont,
                        headerLayout: 'template',
                        designExtras: {
                          ...(design.designExtras || resolveDesignFromConfig(config).designExtras!),
                          headerBgMode: 'template',
                        },
                      };
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => {
                            updateDesign({
                              invoiceTemplate: tpl.id,
                              invoiceAccent: tpl.accent,
                              invoiceFont: tpl.recommendedFont,
                              headerLayout: 'template',
                              designExtras: {
                                ...(design.designExtras || resolveDesignFromConfig(config).designExtras!),
                                headerBgMode: 'template',
                              },
                            });
                            if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                              setStudioOpen(false);
                            }
                          }}
                          className={`group rounded-xl border overflow-hidden text-start transition-all cursor-pointer flex flex-col bg-white ${
                            active
                              ? 'border-[#0F172A] ring-2 ring-[#0F172A]/15 shadow-sm'
                              : 'border-slate-200 hover:border-slate-400 hover:shadow-sm'
                          }`}
                        >
                          <div className="relative w-full bg-slate-100 border-b border-slate-200 overflow-hidden p-1.5">
                            <div className="rounded-[4px] overflow-hidden shadow-xs border border-slate-200/80 bg-white">
                              <ScaledInvoicePreview
                                invoice={invoice}
                                config={config}
                                branding={branding}
                                design={previewDesign}
                              />
                            </div>
                            {active && (
                              <span className="w-5 h-5 rounded-full bg-[#0F172A] text-white flex items-center justify-center absolute top-2.5 start-2.5 shadow-sm">
                                <Check className="w-3 h-3" strokeWidth={2.5} />
                              </span>
                            )}
                          </div>
                          <div className="p-2.5 space-y-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-[#0F172A] truncate">{tpl.name}</span>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: tpl.primary }} />
                                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: tpl.accent }} />
                              </div>
                            </div>
                            <p className="text-[10px] text-slate-500 line-clamp-1">{tpl.badge}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: Header Designer */}
              {studioTab === 'header' && (
                <HeaderControlsPanel
                  design={design}
                  primary={currentMeta.primary}
                  onChange={updateDesign}
                />
              )}

              {/* TAB 3: Logo Designer */}
              {studioTab === 'logo' && (
                <LogoControlsPanel
                  design={design}
                  onChange={updateDesign}
                />
              )}

              {/* TAB 4: Fonts & Typography Matrix + Accent Color */}
              {studioTab === 'font' && (
                <FontsControlsPanel
                  design={design}
                  onChange={updateDesign}
                  compact
                />
              )}

              {/* TAB 5: Rows & Table Designer */}
              {studioTab === 'table' && (
                <RowsControlsPanel
                  design={design}
                  primary={currentMeta.primary}
                  onChange={updateDesign}
                />
              )}

              {/* TAB 5: Footer, Signature, Stamp, Watermark */}
              {studioTab === 'footer' && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-[#0F172A]">الاعتمادات والعناصر</label>
                    {([
                      ['showSignature', 'إظهار توقيع الشركة'],
                      ['showStamp', 'إظهار الختم الرسمي'],
                      ['showWatermark', 'علامة مائية خفيفة للشعار'],
                    ] as const).map(([key, label]) => (
                      <label key={key} className="flex items-center justify-between text-xs text-slate-700 cursor-pointer py-1.5 min-h-[40px]">
                        <span>{label}</span>
                        <input
                          type="checkbox"
                          checked={design[key]}
                          onChange={(e) => updateDesign({ [key]: e.target.checked })}
                          className="w-4 h-4 accent-[#0F172A]"
                        />
                      </label>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0F172A] mb-1.5">رسالة التزييل (الشكر / الملاحظة)</label>
                    <textarea
                      rows={2}
                      maxLength={300}
                      value={design.footerNote}
                      onChange={(e) => updateDesign({ footerNote: e.target.value })}
                      placeholder="شكراً لتعاملكم معنا..."
                      className="w-full p-2.5 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0F172A] mb-1.5">بيانات التحويل البنكي (IBAN)</label>
                    <textarea
                      rows={2}
                      maxLength={260}
                      value={design.footerBankInfo}
                      onChange={(e) => updateDesign({ footerBankInfo: e.target.value })}
                      placeholder="مثال: بنك الخرطوم — رقم الحساب / IBAN..."
                      className="w-full p-2.5 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0F172A] mb-1.5">الموقع الإلكتروني / الحساب</label>
                    <input
                      type="text"
                      maxLength={120}
                      value={design.footerWebsite}
                      onChange={(e) => updateDesign({ footerWebsite: e.target.value })}
                      placeholder="www.yourcompany.com"
                      dir="ltr"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-mono"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Save Default Design Action */}
            <div className="p-3.5 pb-safe border-t border-slate-200 bg-slate-50 shrink-0">
              <button
                type="button"
                disabled={savingDesign}
                onClick={handleSaveDefaultDesign}
                className="w-full h-11 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {savingDesign ? 'جاري الحفظ...' : 'حفظ التصميم كافتراضي للشركة'}
              </button>
            </div>
          </aside>
        )}

        {/* Responsive Live Canvas */}
        <div className="flex-1 flex flex-col overflow-hidden bg-[#E5E7EB]">
          <div className="bg-slate-200/80 border-b border-slate-300/70 px-3 sm:px-5 h-10 flex items-center justify-between gap-2 shrink-0 text-xs">
            <span className="text-slate-600 font-medium truncate">
              القالب: <strong className="text-[#0F172A]">{currentMeta.name}</strong>
              <span className="hidden sm:inline text-slate-400 mx-1.5">|</span>
              <span className="hidden sm:inline font-mono text-[11px] text-slate-600">
                الشعار {design.logoSize}px · الشركة {design.companyNameSize}px
              </span>
            </span>
            <div className="flex items-center gap-1 shrink-0" dir="ltr">
              <button
                type="button"
                onClick={() => setManualZoom(Math.max(0.35, Number((activeScale - 0.1).toFixed(2))))}
                aria-label="تصغير المعاينة"
                className="h-7 w-7 rounded bg-white border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-[11px] font-semibold text-[#0F172A] w-11 text-center tabular-nums">
                {Math.round(activeScale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setManualZoom(Math.min(1.15, Number((activeScale + 0.1).toFixed(2))))}
                aria-label="تكبير المعاينة"
                className="h-7 w-7 rounded bg-white border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setManualZoom(null)}
                title="ملاءمة عرض الشاشة"
                className="h-7 px-2 rounded bg-white border border-slate-300 flex items-center gap-1 text-[11px] font-medium text-[#0F172A] hover:bg-slate-50 cursor-pointer"
              >
                <Maximize2 className="w-3 h-3" />
                <span className="hidden sm:inline">ملاءمة</span>
              </button>
            </div>
          </div>

          <div ref={canvasRef} className="flex-1 overflow-auto p-3 sm:p-6 flex justify-center items-start">
            <div
              style={{
                width: `${scaledWidth}px`,
                minHeight: `${scaledHeight}px`,
                position: 'relative',
                flexShrink: 0,
              }}
            >
              <div
                className="shadow-xl"
                style={{
                  width: '794px',
                  transform: `scale(${activeScale})`,
                  transformOrigin: 'top right',
                  position: 'absolute',
                  top: 0,
                  right: 0,
                }}
              >
                <InvoiceDocumentRenderer
                  ref={sheetRef}
                  invoice={invoice}
                  config={config}
                  branding={branding}
                  design={design}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile WhatsApp & Export Action Bar */}
      <div className="md:hidden bg-white border-t border-slate-200 px-3 py-2.5 pb-safe grid grid-cols-3 gap-2 shrink-0">
        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => handleWhatsAppShare('pdf')}
          className="h-11 rounded-lg bg-[#15803D] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">{busyAction === 'wa-pdf' ? '...' : 'واتساب PDF'}</span>
        </button>
        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => handleWhatsAppShare('image')}
          className="h-11 rounded-lg border border-[#15803D] text-[#15803D] bg-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <Share2 className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">{busyAction === 'wa-img' ? '...' : 'واتساب صورة'}</span>
        </button>
        <button
          type="button"
          disabled={busyAction !== null}
          onClick={handleDownloadImage}
          className="h-11 rounded-lg border border-slate-300 text-[#0F172A] bg-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <ImageDown className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">حفظ صورة</span>
        </button>
      </div>
    </div>
  );
}
