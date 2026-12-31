import type {
  CompanyConfig,
  HeaderBgMode,
  HeaderDividerStyle,
  HeaderLayout,
  HeaderPadding,
  InvoiceDesignExtras,
  InvoiceDesignSettings,
  InvoiceFontFamily,
  InvoiceTemplateId,
  LogoBgMode,
  LogoPosition,
  LogoShape,
  RowDividerStyle,
  RowFontWeight,
  RowZebraMode,
  TableBorderRadius,
  TableBorderTone,
  TableDensity,
  TableHeaderStyle,
  TableNumberAlign,
  TableStyle,
} from '../types';

export interface TemplateMeta {
  id: InvoiceTemplateId;
  name: string;
  subtitle: string;
  badge: string;
  category: 'luxury' | 'corporate' | 'minimal' | 'modern';
  primary: string;
  accent: string;
  secondary: string;
  surfaceTint: string;
  recommendedFont: InvoiceFontFamily;
}

export const INVOICE_TEMPLATE_META: TemplateMeta[] = [
  {
    id: 'royal-gold',
    name: 'الملكي الذهبي',
    subtitle: 'فخامة تنفيذية بإطار مزدوج وشعار بارز',
    badge: 'فاخر',
    category: 'luxury',
    primary: '#0B1221',
    accent: '#B88D48',
    secondary: '#E6C98F',
    surfaceTint: '#FAF7F0',
    recommendedFont: 'Cairo',
  },
  {
    id: 'crimson-prestige',
    name: 'القرمزي الملكي',
    subtitle: 'خمري فاخر مع شريط ذهبي شامبانيا وتفاصيل دقيقة',
    badge: 'جديد · فاخر',
    category: 'luxury',
    primary: '#4C0519',
    accent: '#C59B5F',
    secondary: '#F3E5CA',
    surfaceTint: '#FDF6F6',
    recommendedFont: 'El Messiri',
  },
  {
    id: 'emerald-split',
    name: 'الزمردي الهندسي',
    subtitle: 'عمود جانبي داكن وتقسيم عصري متوازن',
    badge: 'معماري',
    category: 'modern',
    primary: '#064E3B',
    accent: '#0F766E',
    secondary: '#A7F3D0',
    surfaceTint: '#F1FAF7',
    recommendedFont: 'IBM Plex Sans Arabic',
  },
  {
    id: 'teal-horizon',
    name: 'الأفق الفيروزي',
    subtitle: 'ترويسة بترولية مائلة بلمسة فيروزية هادئة',
    badge: 'جديد · عصري',
    category: 'modern',
    primary: '#0F3D46',
    accent: '#0D9488',
    secondary: '#99F6E4',
    surfaceTint: '#F0FAFB',
    recommendedFont: 'Readex Pro',
  },
  {
    id: 'cobalt-corporate',
    name: 'الأزرق المؤسسي',
    subtitle: 'هوية شركات كبرى مع شريط بيانات رسمي',
    badge: 'مؤسسي',
    category: 'corporate',
    primary: '#172554',
    accent: '#1D4ED8',
    secondary: '#93C5FD',
    surfaceTint: '#F2F6FE',
    recommendedFont: 'Tajawal',
  },
  {
    id: 'indigo-minimal',
    name: 'النيلي العصري',
    subtitle: 'بساطة نوردية راقية مع رقم فاتورة بارز',
    badge: 'جديد · مينيمال',
    category: 'minimal',
    primary: '#1E1B4B',
    accent: '#4F46E5',
    secondary: '#C7D2FE',
    surfaceTint: '#F5F6FE',
    recommendedFont: 'Alexandria',
  },
  {
    id: 'bronze-atelier',
    name: 'أتيليه البرونز',
    subtitle: 'زوايا معمارية برونزية وألوان دافئة متناسقة',
    badge: 'جديد · فاخر',
    category: 'luxury',
    primary: '#2B2118',
    accent: '#A46C3B',
    secondary: '#E8D1B8',
    surfaceTint: '#FAF6F1',
    recommendedFont: 'Markazi Text',
  },
  {
    id: 'forest-heritage',
    name: 'التراث الزمردي',
    subtitle: 'ترويسة رسمية بأخضر الغابات وإطار نحاسي',
    badge: 'جديد · رسمي',
    category: 'corporate',
    primary: '#143326',
    accent: '#B08A3C',
    secondary: '#DFD2B1',
    surfaceTint: '#F4F7F4',
    recommendedFont: 'Noto Kufi Arabic',
  },
  {
    id: 'obsidian-editorial',
    name: 'المعماري التحريري',
    subtitle: 'رأس مجلات راقٍ بخطوط هندسية دقيقة',
    badge: 'مينيمال',
    category: 'minimal',
    primary: '#111827',
    accent: '#3F3F46',
    secondary: '#D4D4D8',
    surfaceTint: '#F6F6F7',
    recommendedFont: 'Almarai',
  },
  {
    id: 'sand-signature',
    name: 'الرملي الكلاسيكي',
    subtitle: 'توقيع كلاسيكي متماثل وزخارف فاخرة',
    badge: 'كلاسيكي',
    category: 'luxury',
    primary: '#3E2723',
    accent: '#A16207',
    secondary: '#E7D5BA',
    surfaceTint: '#FBF7F1',
    recommendedFont: 'Amiri',
  },
  {
    id: 'slate-tech',
    name: 'التقني التنفيذي',
    subtitle: 'بطاقات دقيقة وشبكة نقطية حديثة',
    badge: 'تقني',
    category: 'modern',
    primary: '#0F172A',
    accent: '#4338CA',
    secondary: '#C7D2FE',
    surfaceTint: '#F4F5FD',
    recommendedFont: 'IBM Plex Sans Arabic',
  },
  {
    id: 'pearl-executive',
    name: 'اللؤلؤي التنفيذي',
    subtitle: 'تقرير مجلس إدارة أنيق بلون لؤلؤي وفولاذي',
    badge: 'جديد · رسمي',
    category: 'corporate',
    primary: '#1E293B',
    accent: '#64748B',
    secondary: '#CBD5E1',
    surfaceTint: '#F8F7F4',
    recommendedFont: 'Mada',
  },
];

export interface FontOption {
  value: InvoiceFontFamily;
  label: string;
  styleTag: string;
  sample: string;
}

export const INVOICE_FONT_OPTIONS: FontOption[] = [
  { value: 'Cairo', label: 'Cairo — القاهرة', styleTag: 'حديث ومتوازن', sample: 'فاتورة ضريبية معتمدة' },
  { value: 'Readex Pro', label: 'Readex Pro — ريدكس برو', styleTag: 'تقني معاصر', sample: 'فاتورة ضريبية معتمدة' },
  { value: 'Alexandria', label: 'Alexandria — الإسكندرية', styleTag: 'هندسي فاخر', sample: 'فاتورة ضريبية معتمدة' },
  { value: 'IBM Plex Sans Arabic', label: 'IBM Plex Arabic', styleTag: 'مؤسسي حاد', sample: 'فاتورة ضريبية معتمدة' },
  { value: 'Tajawal', label: 'Tajawal — تجوال', styleTag: 'ناعم ومقروء', sample: 'فاتورة ضريبية معتمدة' },
  { value: 'Almarai', label: 'Almarai — المراعي', styleTag: 'هندسي أنيق', sample: 'فاتورة ضريبية معتمدة' },
  { value: 'Noto Kufi Arabic', label: 'Noto Kufi — نوتو كوفي', styleTag: 'رسمي متزن', sample: 'فاتورة ضريبية معتمدة' },
  { value: 'El Messiri', label: 'El Messiri — المسيري', styleTag: 'راقي وفخم', sample: 'فاتورة ضريبية معتمدة' },
  { value: 'Changa', label: 'Changa — تشانجا', styleTag: 'واضح وقوي', sample: 'فاتورة ضريبية معتمدة' },
  { value: 'Reem Kufi', label: 'Reem Kufi — ريم كوفي', styleTag: 'كوفي عصري', sample: 'فاتورة ضريبية معتمدة' },
  { value: 'Mada', label: 'Mada — مدى', styleTag: 'بسيط ومريح', sample: 'فاتورة ضريبية معتمدة' },
  { value: 'Amiri', label: 'Amiri — أميري', styleTag: 'كلاسيكي فاخر', sample: 'فاتورة ضريبية معتمدة' },
  { value: 'Markazi Text', label: 'Markazi Text — مركزي', styleTag: 'تحريري كلاسيكي', sample: 'فاتورة ضريبية معتمدة' },
  { value: 'Lateef', label: 'Lateef — لطيف', styleTag: 'نسخي أنيق', sample: 'فاتورة ضريبية معتمدة' },
];

export const HEADER_LAYOUT_OPTIONS: Array<{ value: HeaderLayout; label: string; desc: string }> = [
  { value: 'template', label: 'حسب القالب', desc: 'تصميم الترويسة الأصلي للقالب المختار' },
  { value: 'banner', label: 'شريط كامل', desc: 'خلفية فاخرة ممتدة بكامل العرض' },
  { value: 'split', label: 'مقسّم هندسي', desc: 'شعار فاتح يميناً وبطاقة داكنة يساراً' },
  { value: 'centered', label: 'متوسط رسمي', desc: 'توسيط متماثل للشعار واسم الشركة' },
  { value: 'minimal', label: 'معماري بسيط', desc: 'أبيض نظيف مع خط فاصل حاد' },
  { value: 'card', label: 'بطاقة عصرية', desc: 'إطار مستدير ناعم بنمط تقني' },
];

export const TABLE_STYLE_OPTIONS: Array<{ value: TableStyle; label: string; desc: string }> = [
  { value: 'striped', label: 'صفوف مخططة', desc: 'تبادل لوني مريح للعين' },
  { value: 'grid', label: 'شبكة كاملة', desc: 'حدود أفقية وعمودية واضحة' },
  { value: 'minimal', label: 'بسيط أنيق', desc: 'خطوط خفيفة بدون إطار خارجي' },
  { value: 'elevated', label: 'مؤطّر حديث', desc: 'إطار متكامل بظل لطيف' },
  { value: 'ledger', label: 'دفتر محاسبي', desc: 'فواصل عمودية للمبالغ والكميات' },
  { value: 'classic-double', label: 'كلاسيكي مزدوج', desc: 'خطوط مزدوجة فاخرة للرأس والذيل' },
  { value: 'cards', label: 'بطاقات صفوف', desc: 'كل بند في بطاقة منفصلة' },
];

export const TABLE_HEADER_STYLE_OPTIONS: Array<{ value: TableHeaderStyle; label: string }> = [
  { value: 'dark', label: 'داكن' },
  { value: 'primary', label: 'لون التمييز' },
  { value: 'gradient', label: 'متدرج' },
  { value: 'soft', label: 'فاتح ناعم' },
  { value: 'outlined', label: 'محدّد' },
  { value: 'underline', label: 'خط سفلي' },
];

export const DEFAULT_TYPOGRAPHY_SIZES = {
  invoiceFontScale: 1,
  logoSize: 70,
  companyNameSize: 22,
  docTitleSize: 18,
  metaFontSize: 11,
  tableHeaderFontSize: 11.5,
  tableBodyFontSize: 11.5,
  totalsFontSize: 12,
  footerFontSize: 10,
} as const;

export const DEFAULT_DESIGN_EXTRAS: InvoiceDesignExtras = {
  logoVisible: true,
  logoBgMode: 'white',
  logoPosition: 'right',
  logoBorderWidth: 1.5,
  logoPadding: 6,
  watermarkOpacity: 5,
  headerBgMode: 'template',
  headerDividerStyle: 'solid',
  headerPadY: 28,
  showHeaderTaxInfo: true,
  rowPadY: 11,
  rowZebra: 'tinted',
  rowDividerStyle: 'solid',
  rowBorderWidth: 1,
  rowFontWeight: 'normal',
};

export const ACCENT_SWATCHES = [
  '#B88D48',
  '#C59B5F',
  '#0F172A',
  '#064E3B',
  '#0D9488',
  '#1D4ED8',
  '#4F46E5',
  '#A46C3B',
  '#881337',
  '#64748B',
];

const VALID_TEMPLATES = new Set<InvoiceTemplateId>(INVOICE_TEMPLATE_META.map((t) => t.id));
const VALID_FONTS = new Set<InvoiceFontFamily>(INVOICE_FONT_OPTIONS.map((f) => f.value));
const VALID_LOGO_SHAPES = new Set<LogoShape>(['rounded', 'square', 'circle', 'none']);
const VALID_LOGO_BG = new Set<LogoBgMode>(['white', 'transparent', 'soft']);
const VALID_LOGO_POS = new Set<LogoPosition>(['right', 'center', 'left']);
const VALID_HEADER_BG = new Set<HeaderBgMode>(['template', 'dark', 'white', 'gradient', 'tinted']);
const VALID_HEADER_DIV = new Set<HeaderDividerStyle>(['solid', 'double', 'accent', 'none']);
const VALID_ROW_ZEBRA = new Set<RowZebraMode>(['none', 'subtle', 'tinted']);
const VALID_ROW_DIV = new Set<RowDividerStyle>(['solid', 'dashed', 'dotted', 'none']);
const VALID_ROW_WEIGHT = new Set<RowFontWeight>(['normal', 'medium', 'semibold']);
const VALID_HEADER_LAYOUTS = new Set<HeaderLayout>(['template', 'banner', 'split', 'centered', 'minimal', 'card']);
const VALID_HEADER_PADDING = new Set<HeaderPadding>(['compact', 'normal', 'spacious']);
const VALID_TABLE_STYLES = new Set<TableStyle>(['striped', 'grid', 'minimal', 'elevated', 'ledger', 'classic-double', 'cards']);
const VALID_TABLE_DENSITY = new Set<TableDensity>(['compact', 'normal', 'spacious']);
const VALID_TABLE_HEADERS = new Set<TableHeaderStyle>(['primary', 'dark', 'soft', 'gradient', 'outlined', 'underline']);
const VALID_RADIUS = new Set<TableBorderRadius>(['none', 'sm', 'md', 'lg']);
const VALID_BORDER_TONE = new Set<TableBorderTone>(['neutral', 'accent', 'primary']);
const VALID_NUMBER_ALIGN = new Set<TableNumberAlign>(['left', 'center']);

export function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function resolveDesignExtras(input?: Partial<InvoiceDesignExtras> | null): InvoiceDesignExtras {
  const src = input && typeof input === 'object' ? input : {};
  return {
    logoVisible: typeof src.logoVisible === 'boolean' ? src.logoVisible : DEFAULT_DESIGN_EXTRAS.logoVisible,
    logoBgMode: src.logoBgMode && VALID_LOGO_BG.has(src.logoBgMode) ? src.logoBgMode : DEFAULT_DESIGN_EXTRAS.logoBgMode,
    logoPosition: src.logoPosition && VALID_LOGO_POS.has(src.logoPosition) ? src.logoPosition : DEFAULT_DESIGN_EXTRAS.logoPosition,
    logoBorderWidth: clampNum(src.logoBorderWidth, 0, 4, DEFAULT_DESIGN_EXTRAS.logoBorderWidth),
    logoPadding: Math.round(clampNum(src.logoPadding, 0, 16, DEFAULT_DESIGN_EXTRAS.logoPadding)),
    watermarkOpacity: Math.round(clampNum(src.watermarkOpacity, 3, 20, DEFAULT_DESIGN_EXTRAS.watermarkOpacity)),
    headerBgMode: src.headerBgMode && VALID_HEADER_BG.has(src.headerBgMode) ? src.headerBgMode : DEFAULT_DESIGN_EXTRAS.headerBgMode,
    headerDividerStyle: src.headerDividerStyle && VALID_HEADER_DIV.has(src.headerDividerStyle) ? src.headerDividerStyle : DEFAULT_DESIGN_EXTRAS.headerDividerStyle,
    headerPadY: Math.round(clampNum(src.headerPadY, 12, 56, DEFAULT_DESIGN_EXTRAS.headerPadY)),
    showHeaderTaxInfo: typeof src.showHeaderTaxInfo === 'boolean' ? src.showHeaderTaxInfo : DEFAULT_DESIGN_EXTRAS.showHeaderTaxInfo,
    rowPadY: Math.round(clampNum(src.rowPadY, 4, 24, DEFAULT_DESIGN_EXTRAS.rowPadY)),
    rowZebra: src.rowZebra && VALID_ROW_ZEBRA.has(src.rowZebra) ? src.rowZebra : DEFAULT_DESIGN_EXTRAS.rowZebra,
    rowDividerStyle: src.rowDividerStyle && VALID_ROW_DIV.has(src.rowDividerStyle) ? src.rowDividerStyle : DEFAULT_DESIGN_EXTRAS.rowDividerStyle,
    rowBorderWidth: clampNum(src.rowBorderWidth, 0, 2, DEFAULT_DESIGN_EXTRAS.rowBorderWidth),
    rowFontWeight: src.rowFontWeight && VALID_ROW_WEIGHT.has(src.rowFontWeight) ? src.rowFontWeight : DEFAULT_DESIGN_EXTRAS.rowFontWeight,
  };
}

export function resolveDesignFromConfig(config: Partial<CompanyConfig>): InvoiceDesignSettings {
  return {
    invoiceTemplate: config.invoiceTemplate && VALID_TEMPLATES.has(config.invoiceTemplate) ? config.invoiceTemplate : 'royal-gold',
    invoiceAccent: typeof config.invoiceAccent === 'string' && config.invoiceAccent.trim() ? config.invoiceAccent.slice(0, 20) : '#B88D48',
    invoiceFont: config.invoiceFont && VALID_FONTS.has(config.invoiceFont) ? config.invoiceFont : 'Cairo',
    invoiceFontScale: clampNum(config.invoiceFontScale, 0.8, 1.25, DEFAULT_TYPOGRAPHY_SIZES.invoiceFontScale),
    headerLayout: config.headerLayout && VALID_HEADER_LAYOUTS.has(config.headerLayout) ? config.headerLayout : 'template',
    headerPadding: config.headerPadding && VALID_HEADER_PADDING.has(config.headerPadding) ? config.headerPadding : 'normal',
    logoSize: Math.round(clampNum(config.logoSize, 36, 140, DEFAULT_TYPOGRAPHY_SIZES.logoSize)),
    logoShape: config.logoShape && VALID_LOGO_SHAPES.has(config.logoShape) ? config.logoShape : 'rounded',
    showHeaderTagline: config.showHeaderTagline ?? true,
    showHeaderContact: config.showHeaderContact ?? true,
    companyNameSize: clampNum(config.companyNameSize, 14, 38, DEFAULT_TYPOGRAPHY_SIZES.companyNameSize),
    docTitleSize: clampNum(config.docTitleSize, 14, 36, DEFAULT_TYPOGRAPHY_SIZES.docTitleSize),
    metaFontSize: clampNum(config.metaFontSize, 8, 16, DEFAULT_TYPOGRAPHY_SIZES.metaFontSize),
    tableHeaderFontSize: clampNum(config.tableHeaderFontSize, 9, 18, DEFAULT_TYPOGRAPHY_SIZES.tableHeaderFontSize),
    tableBodyFontSize: clampNum(config.tableBodyFontSize, 9, 18, DEFAULT_TYPOGRAPHY_SIZES.tableBodyFontSize),
    totalsFontSize: clampNum(config.totalsFontSize, 10, 22, DEFAULT_TYPOGRAPHY_SIZES.totalsFontSize),
    footerFontSize: clampNum(config.footerFontSize, 8, 15, DEFAULT_TYPOGRAPHY_SIZES.footerFontSize),
    tableStyle: config.tableStyle && VALID_TABLE_STYLES.has(config.tableStyle) ? config.tableStyle : 'striped',
    tableDensity: config.tableDensity && VALID_TABLE_DENSITY.has(config.tableDensity) ? config.tableDensity : 'normal',
    tableHeaderStyle: config.tableHeaderStyle && VALID_TABLE_HEADERS.has(config.tableHeaderStyle) ? config.tableHeaderStyle : 'dark',
    tableBorderRadius: config.tableBorderRadius && VALID_RADIUS.has(config.tableBorderRadius) ? config.tableBorderRadius : 'md',
    tableBorderTone: config.tableBorderTone && VALID_BORDER_TONE.has(config.tableBorderTone) ? config.tableBorderTone : 'neutral',
    tableNumberAlign: config.tableNumberAlign && VALID_NUMBER_ALIGN.has(config.tableNumberAlign) ? config.tableNumberAlign : 'left',
    showRowNumberCol: config.showRowNumberCol ?? true,
    showRowDividers: config.showRowDividers ?? true,
    showItemsSummaryBar: config.showItemsSummaryBar ?? false,
    showSkuCol: config.showSkuCol ?? true,
    showUnitCol: config.showUnitCol ?? true,
    showDiscountCol: config.showDiscountCol ?? true,
    showQrCode: config.showQrCode ?? true,
    showSignature: config.showSignature ?? true,
    showStamp: config.showStamp ?? true,
    showWatermark: config.showWatermark ?? false,
    footerNote: config.footerNote ?? 'شكراً لثقتكم وتعاملكم معنا — نسعد دائماً بخدمتكم',
    footerBankInfo: config.footerBankInfo ?? '',
    footerWebsite: config.footerWebsite ?? '',
    designExtras: resolveDesignExtras(config.designExtras),
  };
}
