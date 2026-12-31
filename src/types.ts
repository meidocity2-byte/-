export type InvoiceType = 'sale' | 'purchase';
export type InvoiceStatus = 'draft' | 'paid' | 'partial' | 'unpaid' | 'cancelled';
export type PaymentMethod = 'cash' | 'bank' | 'card' | 'credit';
export type ContactType = 'customer' | 'supplier';
export type TransactionType = 'income' | 'expense';
export type StockMovementType = 'in' | 'out' | 'adjust';

export type NavSection =
  | 'dashboard'
  | 'invoices'
  | 'inventory'
  | 'contacts'
  | 'finance'
  | 'settings';

export type InvoiceTemplateId =
  | 'royal-gold'
  | 'emerald-split'
  | 'obsidian-editorial'
  | 'cobalt-corporate'
  | 'sand-signature'
  | 'slate-tech'
  | 'crimson-prestige'
  | 'teal-horizon'
  | 'bronze-atelier'
  | 'indigo-minimal'
  | 'forest-heritage'
  | 'pearl-executive';

export type InvoiceFontFamily =
  | 'Cairo'
  | 'Tajawal'
  | 'IBM Plex Sans Arabic'
  | 'Almarai'
  | 'Amiri'
  | 'Readex Pro'
  | 'Alexandria'
  | 'Changa'
  | 'Noto Kufi Arabic'
  | 'El Messiri'
  | 'Reem Kufi'
  | 'Mada'
  | 'Markazi Text'
  | 'Lateef';

export type HeaderLayout =
  | 'template'
  | 'banner'
  | 'split'
  | 'centered'
  | 'minimal'
  | 'card';

export type HeaderPadding = 'compact' | 'normal' | 'spacious';
export type LogoShape = 'rounded' | 'square' | 'circle' | 'none';
export type LogoBgMode = 'white' | 'transparent' | 'soft';
export type LogoPosition = 'right' | 'center' | 'left';
export type HeaderBgMode = 'template' | 'dark' | 'white' | 'gradient' | 'tinted';
export type HeaderDividerStyle = 'solid' | 'double' | 'accent' | 'none';
export type RowZebraMode = 'none' | 'subtle' | 'tinted';
export type RowDividerStyle = 'solid' | 'dashed' | 'dotted' | 'none';
export type RowFontWeight = 'normal' | 'medium' | 'semibold';

export interface InvoiceDesignExtras {
  logoVisible: boolean;
  logoBgMode: LogoBgMode;
  logoPosition: LogoPosition;
  logoBorderWidth: number;
  logoPadding: number;
  watermarkOpacity: number;
  headerBgMode: HeaderBgMode;
  headerDividerStyle: HeaderDividerStyle;
  headerPadY: number;
  showHeaderTaxInfo: boolean;
  rowPadY: number;
  rowZebra: RowZebraMode;
  rowDividerStyle: RowDividerStyle;
  rowBorderWidth: number;
  rowFontWeight: RowFontWeight;
}

export type TableStyle =
  | 'striped'
  | 'grid'
  | 'minimal'
  | 'elevated'
  | 'ledger'
  | 'classic-double'
  | 'cards';

export type TableDensity = 'compact' | 'normal' | 'spacious';

export type TableHeaderStyle =
  | 'primary'
  | 'dark'
  | 'soft'
  | 'gradient'
  | 'outlined'
  | 'underline';

export type TableBorderRadius = 'none' | 'sm' | 'md' | 'lg';
export type TableBorderTone = 'neutral' | 'accent' | 'primary';
export type TableNumberAlign = 'left' | 'center';

export interface InvoiceDesignSettings {
  invoiceTemplate: InvoiceTemplateId;
  invoiceAccent: string;
  invoiceFont: InvoiceFontFamily;
  invoiceFontScale: number;
  headerLayout: HeaderLayout;
  headerPadding: HeaderPadding;
  logoSize: number;
  logoShape: LogoShape;
  showHeaderTagline: boolean;
  showHeaderContact: boolean;
  companyNameSize: number;
  docTitleSize: number;
  metaFontSize: number;
  tableHeaderFontSize: number;
  tableBodyFontSize: number;
  totalsFontSize: number;
  footerFontSize: number;
  tableStyle: TableStyle;
  tableDensity: TableDensity;
  tableHeaderStyle: TableHeaderStyle;
  tableBorderRadius: TableBorderRadius;
  tableBorderTone: TableBorderTone;
  tableNumberAlign: TableNumberAlign;
  showRowNumberCol: boolean;
  showRowDividers: boolean;
  showItemsSummaryBar: boolean;
  showSkuCol: boolean;
  showUnitCol: boolean;
  showDiscountCol: boolean;
  showQrCode: boolean;
  showSignature: boolean;
  showStamp: boolean;
  showWatermark: boolean;
  footerNote: string;
  footerBankInfo: string;
  footerWebsite: string;
  designExtras?: InvoiceDesignExtras;
}

export interface CompanyConfig extends InvoiceDesignSettings {
  ownerId: string;
  companyName: string;
  tagline: string;
  taxNumber: string;
  commercialReg: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  currency: string;
  vatRate: number;
  invoicePrefix: string;
  purchasePrefix: string;
  nextInvoiceSeq: number;
  nextPurchaseSeq: number;
  stampColor: string;
  stampSubtitle: string;
  signerName: string;
  signerTitle: string;
  defaultTerms: string;
  updatedAt?: unknown;
}

export interface CompanyBranding {
  ownerId: string;
  logoDataUrl: string;
  signatureDataUrl: string;
  stampDataUrl: string;
  useGeneratedStamp: boolean;
  updatedAt?: unknown;
}

export interface Warehouse {
  id: string;
  ownerId: string;
  name: string;
  code: string;
  location: string;
  managerName: string;
  isDefault: boolean;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  ownerId: string;
  name: string;
  sku: string;
  category: string;
  unit: string;
  warehouseId: string;
  costPrice: number;
  salePrice: number;
  quantity: number;
  minStock: number;
  barcode: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Contact {
  id: string;
  ownerId: string;
  type: ContactType;
  name: string;
  companyName: string;
  phone: string;
  email: string;
  taxNumber: string;
  address: string;
  openingBalance: number;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InvoiceItem {
  productId: string;
  name: string;
  sku: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  discount: number;
  total: number;
}

export interface Invoice {
  id: string;
  ownerId: string;
  type: InvoiceType;
  invoiceNumber: string;
  contactId: string;
  contactName: string;
  contactPhone: string;
  contactAddress: string;
  contactTaxNumber: string;
  warehouseId: string;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  paymentMethod: PaymentMethod;
  items: InvoiceItem[];
  subtotal: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  costTotal: number;
  notes: string;
  terms: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Transaction {
  id: string;
  ownerId: string;
  type: TransactionType;
  category: string;
  amount: number;
  date: string;
  paymentMethod: PaymentMethod;
  referenceType: 'manual' | 'invoice' | 'purchase';
  referenceId: string;
  description: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StockMovement {
  id: string;
  ownerId: string;
  productId: string;
  productName: string;
  warehouseId: string;
  type: StockMovementType;
  quantityChange: number;
  quantityAfter: number;
  reason: string;
  referenceId: string;
  date: string;
  createdAt?: unknown;
}

export interface WorkspaceData {
  config: CompanyConfig;
  branding: CompanyBranding;
  warehouses: Warehouse[];
  products: Product[];
  contacts: Contact[];
  invoices: Invoice[];
  transactions: Transaction[];
  stockMovements: StockMovement[];
}

export interface BackupPayload {
  app: 'JAGUAR';
  schemaVersion: 1;
  exportedAt: string;
  checksum: string;
  data: {
    config: Omit<CompanyConfig, 'ownerId' | 'updatedAt'>;
    branding: Omit<CompanyBranding, 'ownerId' | 'updatedAt'>;
    warehouses: Array<Omit<Warehouse, 'ownerId' | 'createdAt' | 'updatedAt'>>;
    products: Array<Omit<Product, 'ownerId' | 'createdAt' | 'updatedAt'>>;
    contacts: Array<Omit<Contact, 'ownerId' | 'createdAt' | 'updatedAt'>>;
    invoices: Array<Omit<Invoice, 'ownerId' | 'createdAt' | 'updatedAt'>>;
    transactions: Array<Omit<Transaction, 'ownerId' | 'createdAt' | 'updatedAt'>>;
    stockMovements: Array<Omit<StockMovement, 'ownerId' | 'createdAt'>>;
  };
}
