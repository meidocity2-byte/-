import React from 'react';
import {
  Check,
  AlignLeft,
  AlignCenter,
  AlignRight,
  RotateCcw,
} from 'lucide-react';
import {
  DEFAULT_DESIGN_EXTRAS,
  DEFAULT_TYPOGRAPHY_SIZES,
  HEADER_LAYOUT_OPTIONS,
  INVOICE_FONT_OPTIONS,
  resolveDesignExtras,
  TABLE_HEADER_STYLE_OPTIONS,
  TABLE_STYLE_OPTIONS,
  ACCENT_SWATCHES,
} from '../lib/design';
import type {
  HeaderBgMode,
  HeaderDividerStyle,
  HeaderLayout,
  InvoiceDesignExtras,
  InvoiceDesignSettings,
  InvoiceFontFamily,
  LogoBgMode,
  LogoPosition,
  LogoShape,
  RowDividerStyle,
  RowFontWeight,
  RowZebraMode,
  TableBorderRadius,
  TableBorderTone,
  TableNumberAlign,
} from '../types';

// Reusable crisp slider row with tabular value readout
export function DesignSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = 'px',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700">{label}</span>
        <span className="font-mono text-[11px] font-bold text-[#0F172A] bg-white border border-slate-200 px-1.5 py-0.5 rounded tabular-nums">
          {Number.isInteger(value) ? value : value.toFixed(1)}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#0F172A] cursor-pointer h-1.5"
      />
    </div>
  );
}

// Crisp CSS miniature wireframes for header layout selection
export function HeaderMiniWireframe({
  layout,
  primary,
  accent,
}: {
  layout: HeaderLayout;
  primary: string;
  accent: string;
}) {
  if (layout === 'banner') {
    return (
      <div className="h-10 w-full rounded bg-slate-100 overflow-hidden flex flex-col border border-slate-200">
        <div className="h-5 w-full flex items-center justify-between px-1.5" style={{ backgroundColor: primary }}>
          <span className="w-3 h-3 rounded-sm bg-white/90" />
          <span className="w-6 h-2 rounded-[2px]" style={{ backgroundColor: accent }} />
        </div>
        <div className="h-[2px] w-full" style={{ backgroundColor: accent }} />
        <div className="flex-1 px-1.5 flex items-center gap-1">
          <span className="h-1 w-8 rounded bg-slate-300" />
        </div>
      </div>
    );
  }
  if (layout === 'split') {
    return (
      <div className="h-10 w-full rounded bg-white overflow-hidden grid grid-cols-5 border border-slate-200">
        <div className="col-span-3 flex items-center gap-1 px-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-slate-300" />
          <span className="h-1.5 w-6 rounded bg-slate-400" />
        </div>
        <div className="col-span-2 flex flex-col justify-center items-end px-1 gap-0.5" style={{ backgroundColor: primary }}>
          <span className="h-1 w-5 rounded bg-white/80" />
          <span className="h-1 w-3 rounded" style={{ backgroundColor: accent }} />
        </div>
      </div>
    );
  }
  if (layout === 'centered') {
    return (
      <div className="h-10 w-full rounded bg-slate-50 overflow-hidden flex flex-col items-center justify-center gap-0.5 border border-slate-200 border-b-2" style={{ borderBottomColor: accent }}>
        <span className="w-3 h-3 rounded-full bg-white border" style={{ borderColor: accent }} />
        <span className="h-1 w-10 rounded" style={{ backgroundColor: primary }} />
        <span className="h-[1.5px] w-6 rounded" style={{ backgroundColor: accent }} />
      </div>
    );
  }
  if (layout === 'minimal') {
    return (
      <div className="h-10 w-full rounded bg-white overflow-hidden flex flex-col justify-between p-1.5 border border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-[2px] border border-slate-300" />
            <span className="h-1.5 w-7 rounded bg-slate-700" />
          </div>
          <span className="h-2 w-5 rounded-[2px]" style={{ backgroundColor: primary }} />
        </div>
        <div className="h-[2px] w-full" style={{ backgroundColor: primary }} />
      </div>
    );
  }
  if (layout === 'card') {
    return (
      <div className="h-10 w-full rounded bg-white p-1 flex items-center border border-slate-200">
        <div className="w-full h-full rounded border flex items-center justify-between px-1.5 bg-slate-50" style={{ borderColor: accent }}>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-white border border-slate-300" />
            <span className="h-1.5 w-6 rounded bg-slate-600" />
          </div>
          <span className="w-5 h-4 rounded-[3px]" style={{ backgroundColor: primary }} />
        </div>
      </div>
    );
  }
  return (
    <div className="h-10 w-full rounded bg-slate-50 overflow-hidden flex flex-col border border-dashed border-slate-300 items-center justify-center gap-0.5">
      <div className="flex items-center gap-0.5">
        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: primary }} />
        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: accent }} />
      </div>
      <span className="text-[9px] font-bold text-slate-500">افتراضي القالب</span>
    </div>
  );
}

// Crisp CSS miniature previews for the 7 table styles
export function TableMiniPreview({
  styleId,
  primary,
  accent,
}: {
  styleId: string;
  primary: string;
  accent: string;
}) {
  if (styleId === 'cards') {
    return (
      <div className="space-y-1 w-full">
        <div className="h-2 rounded-[2px]" style={{ backgroundColor: primary }} />
        <div className="h-2.5 rounded-[2px] bg-white border border-slate-200 border-r-2" style={{ borderRightColor: accent }} />
        <div className="h-2.5 rounded-[2px] bg-slate-50 border border-slate-200 border-r-2" style={{ borderRightColor: primary }} />
      </div>
    );
  }
  if (styleId === 'grid') {
    return (
      <div className="w-full border border-slate-300 rounded-[2px] overflow-hidden">
        <div className="h-2" style={{ backgroundColor: primary }} />
        <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-300 border-t border-slate-300 h-2.5 bg-white" />
        <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-300 border-t border-slate-300 h-2.5 bg-slate-50" />
      </div>
    );
  }
  if (styleId === 'ledger') {
    return (
      <div className="w-full border border-slate-400 rounded-[2px] overflow-hidden">
        <div className="h-2" style={{ backgroundColor: primary }} />
        <div className="grid grid-cols-4 divide-x divide-x-reverse divide-slate-300 border-t border-slate-300 h-2.5 bg-white" />
        <div className="grid grid-cols-4 divide-x divide-x-reverse divide-slate-300 border-t border-slate-300 h-2.5 bg-slate-100/70" />
      </div>
    );
  }
  if (styleId === 'classic-double') {
    return (
      <div className="w-full border-y-[3px] border-double" style={{ borderColor: primary }}>
        <div className="h-2 border-b-[2px]" style={{ backgroundColor: `${accent}22`, borderBottomColor: accent }} />
        <div className="h-2.5 border-b border-slate-200 bg-white" />
        <div className="h-2.5 bg-slate-50" />
      </div>
    );
  }
  if (styleId === 'minimal') {
    return (
      <div className="w-full space-y-1">
        <div className="h-2 border-b-2" style={{ borderBottomColor: primary }} />
        <div className="h-2 border-b border-slate-200" />
        <div className="h-2 border-b border-slate-200" />
      </div>
    );
  }
  if (styleId === 'elevated') {
    return (
      <div className="w-full border border-slate-300 rounded shadow-xs overflow-hidden bg-white">
        <div className="h-2" style={{ backgroundColor: primary }} />
        <div className="h-2.5 border-t border-slate-200" />
        <div className="h-2.5 border-t border-slate-200" />
      </div>
    );
  }
  return (
    <div className="w-full rounded-[2px] overflow-hidden border-b-2" style={{ borderBottomColor: primary }}>
      <div className="h-2" style={{ backgroundColor: primary }} />
      <div className="h-2.5 bg-white" />
      <div className="h-2.5" style={{ backgroundColor: `${accent}18` }} />
    </div>
  );
}

interface SectionPanelProps {
  design: InvoiceDesignSettings;
  primary: string;
  onChange: (patch: Partial<InvoiceDesignSettings>) => void;
}

function updateExtras(
  design: InvoiceDesignSettings,
  onChange: (patch: Partial<InvoiceDesignSettings>) => void,
  patch: Partial<InvoiceDesignExtras>
) {
  onChange({
    designExtras: {
      ...resolveDesignExtras(design.designExtras),
      ...patch,
    },
  });
}

// ---- ضبط الترويسة ----
export function HeaderControlsPanel({ design, primary, onChange }: SectionPanelProps) {
  const extras = resolveDesignExtras(design.designExtras);
  const accent = design.invoiceAccent || primary;

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-bold text-[#0F172A]">تخطيط الترويسة</label>
          <button
            type="button"
            onClick={() => {
              onChange({
                headerLayout: 'template',
                companyNameSize: DEFAULT_TYPOGRAPHY_SIZES.companyNameSize,
                docTitleSize: DEFAULT_TYPOGRAPHY_SIZES.docTitleSize,
                showHeaderTagline: true,
                showHeaderContact: true,
                designExtras: {
                  ...extras,
                  headerBgMode: DEFAULT_DESIGN_EXTRAS.headerBgMode,
                  headerDividerStyle: DEFAULT_DESIGN_EXTRAS.headerDividerStyle,
                  headerPadY: DEFAULT_DESIGN_EXTRAS.headerPadY,
                  showHeaderTaxInfo: DEFAULT_DESIGN_EXTRAS.showHeaderTaxInfo,
                },
              });
            }}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#0F172A] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>إعادة ضبط</span>
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
          {HEADER_LAYOUT_OPTIONS.map((opt) => {
            const active = design.headerLayout === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ headerLayout: opt.value })}
                className={`rounded-xl border p-2 text-start transition-all cursor-pointer space-y-1.5 ${
                  active
                    ? 'border-[#0F172A] ring-2 ring-[#0F172A]/10 bg-slate-50'
                    : 'border-slate-200 hover:border-slate-400 bg-white'
                }`}
              >
                <HeaderMiniWireframe layout={opt.value} primary={primary} accent={accent} />
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-[#0F172A] truncate">{opt.label}</span>
                  {active && <Check className="w-3.5 h-3.5 text-[#0F172A] shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#0F172A] mb-2">خلفية الترويسة</label>
        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 gap-1.5">
          {([
            ['template', 'القالب'],
            ['dark', 'داكنة'],
            ['gradient', 'متدرجة'],
            ['tinted', 'ناعمة'],
            ['white', 'بيضاء'],
          ] as Array<[HeaderBgMode, string]>).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => updateExtras(design, onChange, { headerBgMode: val })}
              className={`h-9 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap px-2 ${
                extras.headerBgMode === val
                  ? 'border-[#0F172A] bg-[#0F172A] text-white'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50 bg-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#0F172A] mb-2">الخط الفاصل أسفل الترويسة</label>
        <div className="grid grid-cols-4 gap-1.5">
          {([
            ['solid', 'صلب'],
            ['accent', 'سميك ملون'],
            ['double', 'مزدوج'],
            ['none', 'بدون'],
          ] as Array<[HeaderDividerStyle, string]>).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => updateExtras(design, onChange, { headerDividerStyle: val })}
              className={`h-9 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap px-1.5 ${
                extras.headerDividerStyle === val
                  ? 'border-[#0F172A] bg-[#0F172A] text-white'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50 bg-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3.5">
        <DesignSlider
          label="ارتفاع / مسافة الترويسة"
          value={extras.headerPadY}
          min={12}
          max={56}
          step={2}
          onChange={(val) => updateExtras(design, onChange, { headerPadY: val })}
        />
        <DesignSlider
          label="حجم اسم الشركة"
          value={design.companyNameSize}
          min={14}
          max={38}
          step={1}
          onChange={(val) => onChange({ companyNameSize: val })}
        />
        <DesignSlider
          label="حجم عنوان الفاتورة"
          value={design.docTitleSize}
          min={14}
          max={36}
          step={1}
          onChange={(val) => onChange({ docTitleSize: val })}
        />
      </div>

      <div className="space-y-1 pt-2 border-t border-slate-100">
        <label className="block text-xs font-bold text-[#0F172A] mb-1">العناصر الظاهرة في الترويسة</label>
        <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer py-1.5 min-h-[38px]">
          <span>إظهار الوصف / الشعار اللفظي</span>
          <input
            type="checkbox"
            checked={design.showHeaderTagline}
            onChange={(e) => onChange({ showHeaderTagline: e.target.checked })}
            className="w-4 h-4 accent-[#0F172A]"
          />
        </label>
        <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer py-1.5 min-h-[38px]">
          <span>إظهار المدينة والهاتف</span>
          <input
            type="checkbox"
            checked={design.showHeaderContact}
            onChange={(e) => onChange({ showHeaderContact: e.target.checked })}
            className="w-4 h-4 accent-[#0F172A]"
          />
        </label>
        <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer py-1.5 min-h-[38px]">
          <span>إظهار الرقم الضريبي والسجل التجاري</span>
          <input
            type="checkbox"
            checked={extras.showHeaderTaxInfo}
            onChange={(e) => updateExtras(design, onChange, { showHeaderTaxInfo: e.target.checked })}
            className="w-4 h-4 accent-[#0F172A]"
          />
        </label>
      </div>
    </div>
  );
}

// ---- ضبط اللوقو ----
export function LogoControlsPanel({ design, onChange }: Omit<SectionPanelProps, 'primary'>) {
  const extras = resolveDesignExtras(design.designExtras);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2.5 text-xs font-bold text-[#0F172A] cursor-pointer">
          <input
            type="checkbox"
            checked={extras.logoVisible}
            onChange={(e) => updateExtras(design, onChange, { logoVisible: e.target.checked })}
            className="w-4 h-4 accent-[#0F172A]"
          />
          <span>إظهار الشعار (اللوقو) في الفاتورة</span>
        </label>
        <button
          type="button"
          onClick={() => {
            onChange({
              logoSize: DEFAULT_TYPOGRAPHY_SIZES.logoSize,
              logoShape: 'rounded',
              showWatermark: false,
              designExtras: {
                ...extras,
                logoVisible: DEFAULT_DESIGN_EXTRAS.logoVisible,
                logoBgMode: DEFAULT_DESIGN_EXTRAS.logoBgMode,
                logoPosition: DEFAULT_DESIGN_EXTRAS.logoPosition,
                logoBorderWidth: DEFAULT_DESIGN_EXTRAS.logoBorderWidth,
                logoPadding: DEFAULT_DESIGN_EXTRAS.logoPadding,
                watermarkOpacity: DEFAULT_DESIGN_EXTRAS.watermarkOpacity,
              },
            });
          }}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#0F172A] cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>إعادة ضبط</span>
        </button>
      </div>

      <div className={`space-y-5 transition-opacity ${extras.logoVisible ? 'opacity-100' : 'opacity-45 pointer-events-none'}`}>
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3.5">
          <DesignSlider
            label="حجم الشعار"
            value={design.logoSize}
            min={36}
            max={140}
            step={2}
            onChange={(val) => onChange({ logoSize: val })}
          />
          <DesignSlider
            label="حشوة داخلية للشعار"
            value={extras.logoPadding}
            min={0}
            max={16}
            step={1}
            onChange={(val) => updateExtras(design, onChange, { logoPadding: val })}
          />
          <DesignSlider
            label="سُمك إطار الشعار"
            value={extras.logoBorderWidth}
            min={0}
            max={4}
            step={0.5}
            onChange={(val) => updateExtras(design, onChange, { logoBorderWidth: val })}
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-2">شكل إطار الشعار</label>
          <div className="grid grid-cols-4 gap-1.5">
            {([
              ['rounded', 'مستدير'],
              ['square', 'مربع'],
              ['circle', 'دائري'],
              ['none', 'بدون إطار'],
            ] as Array<[LogoShape, string]>).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => onChange({ logoShape: val })}
                className={`h-9 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap px-1.5 ${
                  design.logoShape === val
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 bg-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-2">خلفية الشعار</label>
          <div className="grid grid-cols-3 gap-2">
            {([
              ['white', 'بيضاء'],
              ['soft', 'ناعمة ملونة'],
              ['transparent', 'شفافة'],
            ] as Array<[LogoBgMode, string]>).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => updateExtras(design, onChange, { logoBgMode: val })}
                className={`h-9 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                  extras.logoBgMode === val
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 bg-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-2">موقع الشعار في الترويسة</label>
          <div className="grid grid-cols-3 gap-2">
            {([
              ['right', 'يمين', AlignRight],
              ['center', 'وسط', AlignCenter],
              ['left', 'يسار', AlignLeft],
            ] as Array<[LogoPosition, string, React.ComponentType<{ className?: string }>]>).map(([val, label, Icon]) => (
              <button
                key={val}
                type="button"
                onClick={() => updateExtras(design, onChange, { logoPosition: val })}
                className={`h-9 rounded-lg border text-[11px] font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors ${
                  extras.logoPosition === val
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 bg-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
        <label className="flex items-center justify-between text-xs font-bold text-[#0F172A] cursor-pointer">
          <span>علامة مائية للشعار خلف الفاتورة</span>
          <input
            type="checkbox"
            checked={design.showWatermark}
            onChange={(e) => onChange({ showWatermark: e.target.checked })}
            className="w-4 h-4 accent-[#0F172A]"
          />
        </label>
        {design.showWatermark && (
          <DesignSlider
            label="شفافية العلامة المائية"
            value={extras.watermarkOpacity}
            min={3}
            max={20}
            step={1}
            unit="%"
            onChange={(val) => updateExtras(design, onChange, { watermarkOpacity: val })}
          />
        )}
      </div>
    </div>
  );
}

// ---- ضبط الصفوف والجدول ----
export function RowsControlsPanel({ design, primary, onChange }: SectionPanelProps) {
  const extras = resolveDesignExtras(design.designExtras);
  const accent = design.invoiceAccent || primary;

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-bold text-[#0F172A]">تصميم الجدول (7 أنماط)</label>
          <button
            type="button"
            onClick={() => {
              onChange({
                tableStyle: 'striped',
                tableHeaderStyle: 'dark',
                tableBorderTone: 'neutral',
                tableBorderRadius: 'md',
                tableNumberAlign: 'left',
                tableBodyFontSize: DEFAULT_TYPOGRAPHY_SIZES.tableBodyFontSize,
                tableHeaderFontSize: DEFAULT_TYPOGRAPHY_SIZES.tableHeaderFontSize,
                showRowDividers: true,
                designExtras: {
                  ...extras,
                  rowPadY: DEFAULT_DESIGN_EXTRAS.rowPadY,
                  rowZebra: DEFAULT_DESIGN_EXTRAS.rowZebra,
                  rowDividerStyle: DEFAULT_DESIGN_EXTRAS.rowDividerStyle,
                  rowBorderWidth: DEFAULT_DESIGN_EXTRAS.rowBorderWidth,
                  rowFontWeight: DEFAULT_DESIGN_EXTRAS.rowFontWeight,
                },
              });
            }}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#0F172A] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>إعادة ضبط</span>
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
          {TABLE_STYLE_OPTIONS.map((opt) => {
            const active = design.tableStyle === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ tableStyle: opt.value })}
                className={`rounded-xl border p-2.5 text-start transition-all cursor-pointer space-y-2 ${
                  active
                    ? 'border-[#0F172A] ring-2 ring-[#0F172A]/10 bg-slate-50'
                    : 'border-slate-200 hover:border-slate-400 bg-white'
                }`}
              >
                <TableMiniPreview styleId={opt.value} primary={primary} accent={accent} />
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-[#0F172A] truncate">{opt.label}</span>
                  {active && <Check className="w-3.5 h-3.5 text-[#0F172A] shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#0F172A] mb-2">نمط رأس الجدول</label>
        <div className="grid grid-cols-3 gap-1.5">
          {TABLE_HEADER_STYLE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange({ tableHeaderStyle: opt.value })}
              className={`h-9 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                design.tableHeaderStyle === opt.value
                  ? 'border-[#0F172A] bg-[#0F172A] text-white'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50 bg-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3.5">
        <div className="text-xs font-bold text-[#0F172A]">ضبط مقاسات الصفوف والخطوط</div>
        <DesignSlider
          label="ارتفاع الصف (الحشوة العمودية)"
          value={extras.rowPadY}
          min={4}
          max={24}
          step={1}
          onChange={(val) => updateExtras(design, onChange, { rowPadY: val })}
        />
        <DesignSlider
          label="حجم خط الصفوف"
          value={design.tableBodyFontSize}
          min={9}
          max={18}
          step={0.5}
          onChange={(val) => onChange({ tableBodyFontSize: val })}
        />
        <DesignSlider
          label="سُمك الفاصل بين الصفوف"
          value={extras.rowBorderWidth}
          min={0}
          max={2}
          step={0.5}
          onChange={(val) => updateExtras(design, onChange, { rowBorderWidth: val })}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-2">تظليل الصفوف المتبادلة</label>
          <div className="grid grid-cols-3 gap-1.5">
            {([
              ['none', 'بدون'],
              ['subtle', 'رمادي خفيف'],
              ['tinted', 'بلون القالب'],
            ] as Array<[RowZebraMode, string]>).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => updateExtras(design, onChange, { rowZebra: val })}
                className={`h-9 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  extras.rowZebra === val
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 bg-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-2">نوع الخط الفاصل بين الصفوف</label>
          <div className="grid grid-cols-4 gap-1.5">
            {([
              ['solid', 'صلب'],
              ['dashed', 'متقطع'],
              ['dotted', 'منقّط'],
              ['none', 'بدون'],
            ] as Array<[RowDividerStyle, string]>).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => updateExtras(design, onChange, { rowDividerStyle: val })}
                className={`h-9 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  extras.rowDividerStyle === val
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 bg-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-2">سماكة خط الصفوف</label>
          <div className="grid grid-cols-3 gap-1.5">
            {([
              ['normal', 'عادي'],
              ['medium', 'متوسط'],
              ['semibold', 'عريض'],
            ] as Array<[RowFontWeight, string]>).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => updateExtras(design, onChange, { rowFontWeight: val })}
                className={`h-9 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  extras.rowFontWeight === val
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 bg-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-2">لون الحدود</label>
          <div className="grid grid-cols-3 gap-1">
            {([
              ['neutral', 'محايد'],
              ['accent', 'تمييز'],
              ['primary', 'داكن'],
            ] as Array<[TableBorderTone, string]>).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => onChange({ tableBorderTone: val })}
                className={`h-9 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  design.tableBorderTone === val
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 bg-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-2">محاذاة الأرقام</label>
          <div className="grid grid-cols-2 gap-1">
            {([
              ['left', 'يسار', AlignLeft],
              ['center', 'وسط', AlignCenter],
            ] as Array<[TableNumberAlign, string, React.ComponentType<{ className?: string }>]>).map(([val, label, Icon]) => (
              <button
                key={val}
                type="button"
                onClick={() => onChange({ tableNumberAlign: val })}
                className={`h-9 rounded-lg border text-[11px] font-semibold cursor-pointer flex items-center justify-center gap-1 ${
                  design.tableNumberAlign === val
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 bg-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#0F172A] mb-2">استدارة زوايا الجدول</label>
        <div className="grid grid-cols-4 gap-1.5">
          {([
            ['none', 'حادة'],
            ['sm', 'صغيرة'],
            ['md', 'متوسطة'],
            ['lg', 'كبيرة'],
          ] as Array<[TableBorderRadius, string]>).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => onChange({ tableBorderRadius: val })}
              className={`h-9 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                design.tableBorderRadius === val
                  ? 'border-[#0F172A] bg-[#0F172A] text-white'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50 bg-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1 pt-2 border-t border-slate-100">
        <label className="block text-xs font-bold text-[#0F172A] mb-1">خيارات الأعمدة والملخص</label>
        {([
          ['showRowNumberCol', 'إظهار عمود الترقيم (#)'],
          ['showRowDividers', 'خطوط فاصلة بين الصفوف'],
          ['showItemsSummaryBar', 'شريط ملخص عدد الأصناف والكميات'],
          ['showSkuCol', 'إظهار رمز الصنف (SKU)'],
          ['showUnitCol', 'إظهار عمود الوحدة'],
          ['showDiscountCol', 'إظهار عمود الخصم'],
          ['showQrCode', 'إظهار رمز التحقق QR'],
        ] as const).map(([key, label]) => (
          <label key={key} className="flex items-center justify-between text-xs text-slate-700 cursor-pointer py-1.5 min-h-[38px]">
            <span>{label}</span>
            <input
              type="checkbox"
              checked={design[key]}
              onChange={(e) => onChange({ [key]: e.target.checked })}
              className="w-4 h-4 accent-[#0F172A]"
            />
          </label>
        ))}
      </div>
    </div>
  );
}

// ---- الخطوط العربية والألوان ----
export function FontsControlsPanel({
  design,
  onChange,
  compact = false,
}: {
  design: InvoiceDesignSettings;
  onChange: (patch: Partial<InvoiceDesignSettings>) => void;
  compact?: boolean;
}) {
  return (
    <div className="space-y-5">
      <div>
        <label className="block text-xs font-bold text-[#0F172A] mb-2">
          خطوط عربية احترافية ({INVOICE_FONT_OPTIONS.length} خط)
        </label>
        <div className={compact ? 'space-y-1.5' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5'}>
          {INVOICE_FONT_OPTIONS.map((f) => {
            const active = design.invoiceFont === f.value;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => onChange({ invoiceFont: f.value as InvoiceFontFamily })}
                className={`w-full px-3 py-2.5 rounded-xl border text-start flex items-center justify-between gap-2 cursor-pointer transition-all min-h-[54px] ${
                  active
                    ? 'border-[#0F172A] bg-slate-50 ring-2 ring-[#0F172A]/10'
                    : 'border-slate-200 bg-white hover:border-slate-400'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11.5px] font-bold text-[#0F172A] truncate">{f.label}</span>
                    <span className="text-[10px] text-slate-400 shrink-0">· {f.styleTag}</span>
                  </div>
                  <div
                    className="text-[15px] text-slate-700 mt-1 truncate"
                    style={{ fontFamily: `'${f.value}', 'Cairo', sans-serif` }}
                  >
                    {f.sample} — 12,450.00
                  </div>
                </div>
                {active && <Check className="w-4 h-4 text-[#0F172A] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#0F172A]">جميع أحجام الخطوط</span>
          <button
            type="button"
            onClick={() => {
              onChange({
                invoiceFontScale: DEFAULT_TYPOGRAPHY_SIZES.invoiceFontScale,
                companyNameSize: DEFAULT_TYPOGRAPHY_SIZES.companyNameSize,
                docTitleSize: DEFAULT_TYPOGRAPHY_SIZES.docTitleSize,
                metaFontSize: DEFAULT_TYPOGRAPHY_SIZES.metaFontSize,
                tableHeaderFontSize: DEFAULT_TYPOGRAPHY_SIZES.tableHeaderFontSize,
                tableBodyFontSize: DEFAULT_TYPOGRAPHY_SIZES.tableBodyFontSize,
                totalsFontSize: DEFAULT_TYPOGRAPHY_SIZES.totalsFontSize,
                footerFontSize: DEFAULT_TYPOGRAPHY_SIZES.footerFontSize,
              });
            }}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#0F172A] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>إعادة ضبط</span>
          </button>
        </div>

        <DesignSlider
          label="المقياس العام للخطوط"
          value={Math.round(design.invoiceFontScale * 100)}
          min={80}
          max={125}
          step={5}
          unit="%"
          onChange={(val) => onChange({ invoiceFontScale: Number((val / 100).toFixed(2)) })}
        />

        <div className={`pt-2 border-t border-slate-200 ${compact ? 'space-y-3' : 'grid grid-cols-1 sm:grid-cols-2 gap-3.5'}`}>
          <DesignSlider label="اسم الشركة" value={design.companyNameSize} min={14} max={38} step={1} onChange={(val) => onChange({ companyNameSize: val })} />
          <DesignSlider label="عنوان الفاتورة" value={design.docTitleSize} min={14} max={36} step={1} onChange={(val) => onChange({ docTitleSize: val })} />
          <DesignSlider label="التواريخ وبيانات العميل" value={design.metaFontSize} min={8} max={16} step={0.5} onChange={(val) => onChange({ metaFontSize: val })} />
          <DesignSlider label="رأس الجدول (العناوين)" value={design.tableHeaderFontSize} min={9} max={18} step={0.5} onChange={(val) => onChange({ tableHeaderFontSize: val })} />
          <DesignSlider label="صفوف وبنود الجدول" value={design.tableBodyFontSize} min={9} max={18} step={0.5} onChange={(val) => onChange({ tableBodyFontSize: val })} />
          <DesignSlider label="ملخص الإجماليات" value={design.totalsFontSize} min={10} max={22} step={0.5} onChange={(val) => onChange({ totalsFontSize: val })} />
          <DesignSlider label="الملاحظات والتذييل" value={design.footerFontSize} min={8} max={15} step={0.5} onChange={(val) => onChange({ footerFontSize: val })} />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#0F172A] mb-2">لون التمييز الأساسي</label>
        <div className="flex flex-wrap gap-2">
          {ACCENT_SWATCHES.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => onChange({ invoiceAccent: color })}
              aria-label={`اختيار اللون ${color}`}
              className={`w-9 h-9 rounded-full border-2 cursor-pointer transition-transform ${
                design.invoiceAccent.toLowerCase() === color.toLowerCase()
                  ? 'border-[#0F172A] scale-110'
                  : 'border-white ring-1 ring-slate-200'
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
          <label className="w-9 h-9 rounded-full border border-dashed border-slate-400 flex items-center justify-center cursor-pointer overflow-hidden" title="لون مخصص">
            <input
              type="color"
              value={design.invoiceAccent}
              onChange={(e) => onChange({ invoiceAccent: e.target.value })}
              className="w-11 h-11 -m-1 cursor-pointer"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
