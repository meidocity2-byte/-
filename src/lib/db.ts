import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { clampString, generateSafeId, todayISO, toNonNegativeNumber } from './utils';
import { DEFAULT_DESIGN_EXTRAS, resolveDesignExtras } from './design';
import type {
  CompanyBranding,
  CompanyConfig,
  Contact,
  Invoice,
  InvoiceItem,
  InvoiceStatus,
  PaymentMethod,
  Product,
  StockMovement,
  Transaction,
  Warehouse,
  WorkspaceData,
} from '../types';

export function defaultCompanyConfig(uid: string, userEmail = ''): CompanyConfig {
  return {
    ownerId: uid,
    companyName: 'شركة جاغوار للتجارة والخدمات',
    tagline: 'حلول متكاملة لإدارة الأعمال والتوريدات',
    taxNumber: '',
    commercialReg: '',
    address: '',
    city: 'الرياض',
    phone: '',
    email: userEmail,
    currency: 'ر.س',
    vatRate: 15,
    invoicePrefix: 'INV',
    purchasePrefix: 'PUR',
    nextInvoiceSeq: 1001,
    nextPurchaseSeq: 2001,
    stampColor: '#0F172A',
    stampSubtitle: 'الإدارة المالية',
    signerName: '',
    signerTitle: 'المدير العام',
    defaultTerms: 'تُدفع الفاتورة وفق الموعد المحدد أعلاه. البضاعة المباعة ترد أو تستبدل خلال 14 يوماً بحالتها الأصلية.',
    invoiceTemplate: 'royal-gold',
    invoiceAccent: '#A87C44',
    invoiceFont: 'Cairo',
    invoiceFontScale: 1,
    headerLayout: 'template',
    headerPadding: 'normal',
    logoSize: 70,
    logoShape: 'rounded',
    showHeaderTagline: true,
    showHeaderContact: true,
    companyNameSize: 22,
    docTitleSize: 18,
    metaFontSize: 11,
    tableHeaderFontSize: 11.5,
    tableBodyFontSize: 11.5,
    totalsFontSize: 12,
    footerFontSize: 10,
    tableStyle: 'striped',
    tableDensity: 'normal',
    tableHeaderStyle: 'dark',
    tableBorderRadius: 'md',
    tableBorderTone: 'neutral',
    tableNumberAlign: 'left',
    showRowNumberCol: true,
    showRowDividers: true,
    showItemsSummaryBar: false,
    showSkuCol: true,
    showUnitCol: true,
    showDiscountCol: true,
    showQrCode: true,
    showSignature: true,
    showStamp: true,
    showWatermark: false,
    footerNote: 'شكراً لثقتكم وتعاملكم معنا — نسعد دائماً بخدمتكم',
    footerBankInfo: '',
    footerWebsite: '',
    designExtras: { ...DEFAULT_DESIGN_EXTRAS },
  };
}

export function defaultCompanyBranding(uid: string): CompanyBranding {
  return {
    ownerId: uid,
    logoDataUrl: '',
    signatureDataUrl: '',
    stampDataUrl: '',
    useGeneratedStamp: true,
  };
}

function userRoot(uid: string) {
  return `users/${uid}`;
}

export async function loadWorkspaceData(uid: string, userEmail = ''): Promise<WorkspaceData> {
  const root = userRoot(uid);
  let config: CompanyConfig = defaultCompanyConfig(uid, userEmail);
  let branding: CompanyBranding = defaultCompanyBranding(uid);

  const configPath = `${root}/meta/config`;
  let configSnap;
  try {
    configSnap = await getDoc(doc(db, configPath));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, configPath);
  }

  if (configSnap.exists()) {
    config = { ...config, ...(configSnap.data() as Partial<CompanyConfig>), ownerId: uid };
  } else {
    try {
      await setDoc(doc(db, configPath), {
        ...config,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, configPath);
    }
  }

  const brandingPath = `${root}/meta/branding`;
  let brandingSnap;
  try {
    brandingSnap = await getDoc(doc(db, brandingPath));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, brandingPath);
  }

  if (brandingSnap.exists()) {
    branding = { ...branding, ...(brandingSnap.data() as Partial<CompanyBranding>), ownerId: uid };
  } else {
    try {
      await setDoc(doc(db, brandingPath), {
        ...branding,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, brandingPath);
    }
  }

  const fetchCollection = async <T extends { id: string }>(
    colName: string,
    maxDocs: number
  ): Promise<T[]> => {
    const path = `${root}/${colName}`;
    try {
      const q = query(
        collection(db, path),
        where('ownerId', '==', uid),
        limit(maxDocs)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({
        ...(d.data() as Omit<T, 'id'>),
        id: d.id,
      })) as T[];
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  };

  const [warehouses, products, contacts, invoices, transactions, stockMovements] =
    await Promise.all([
      fetchCollection<Warehouse>('warehouses', 50),
      fetchCollection<Product>('products', 500),
      fetchCollection<Contact>('contacts', 400),
      fetchCollection<Invoice>('invoices', 300),
      fetchCollection<Transaction>('transactions', 400),
      fetchCollection<StockMovement>('stockMovements', 300),
    ]);

  // Sort client-side to avoid requiring composite Firestore indexes
  invoices.sort((a, b) => b.issueDate.localeCompare(a.issueDate) || b.invoiceNumber.localeCompare(a.invoiceNumber));
  transactions.sort((a, b) => b.date.localeCompare(a.date));
  stockMovements.sort((a, b) => b.date.localeCompare(a.date));
  products.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  contacts.sort((a, b) => a.name.localeCompare(b.name, 'ar'));

  return {
    config,
    branding,
    warehouses,
    products,
    contacts,
    invoices,
    transactions,
    stockMovements,
  };
}

export async function saveCompanyConfig(
  uid: string,
  input: Omit<CompanyConfig, 'ownerId' | 'updatedAt'>
): Promise<CompanyConfig> {
  const path = `${userRoot(uid)}/meta/config`;
  const payload = {
    ownerId: uid,
    companyName: clampString(input.companyName || 'شركة جاغوار', 120),
    tagline: clampString(input.tagline, 160),
    taxNumber: clampString(input.taxNumber, 60),
    commercialReg: clampString(input.commercialReg, 60),
    address: clampString(input.address, 240),
    city: clampString(input.city, 80),
    phone: clampString(input.phone, 40),
    email: clampString(input.email, 120),
    currency: clampString(input.currency || 'ر.س', 16),
    vatRate: Math.min(100, toNonNegativeNumber(input.vatRate)),
    invoicePrefix: clampString(input.invoicePrefix || 'INV', 16),
    purchasePrefix: clampString(input.purchasePrefix || 'PUR', 16),
    nextInvoiceSeq: Math.max(1, Math.floor(Number(input.nextInvoiceSeq) || 1001)),
    nextPurchaseSeq: Math.max(1, Math.floor(Number(input.nextPurchaseSeq) || 2001)),
    stampColor: clampString(input.stampColor || '#0F172A', 20),
    stampSubtitle: clampString(input.stampSubtitle, 80),
    signerName: clampString(input.signerName, 100),
    signerTitle: clampString(input.signerTitle, 100),
    defaultTerms: clampString(input.defaultTerms, 500),
    invoiceTemplate: input.invoiceTemplate || 'royal-gold',
    invoiceAccent: clampString(input.invoiceAccent || '#A87C44', 20),
    invoiceFont: input.invoiceFont || 'Cairo',
    invoiceFontScale: Math.min(1.25, Math.max(0.8, Number(input.invoiceFontScale) || 1)),
    headerLayout: input.headerLayout || 'template',
    headerPadding: input.headerPadding || 'normal',
    logoSize: Math.min(140, Math.max(36, Math.round(Number(input.logoSize) || 70))),
    logoShape: input.logoShape || 'rounded',
    showHeaderTagline: input.showHeaderTagline ?? true,
    showHeaderContact: input.showHeaderContact ?? true,
    companyNameSize: Math.min(38, Math.max(14, Number(input.companyNameSize) || 22)),
    docTitleSize: Math.min(36, Math.max(14, Number(input.docTitleSize) || 18)),
    metaFontSize: Math.min(16, Math.max(8, Number(input.metaFontSize) || 11)),
    tableHeaderFontSize: Math.min(18, Math.max(9, Number(input.tableHeaderFontSize) || 11.5)),
    tableBodyFontSize: Math.min(18, Math.max(9, Number(input.tableBodyFontSize) || 11.5)),
    totalsFontSize: Math.min(22, Math.max(10, Number(input.totalsFontSize) || 12)),
    footerFontSize: Math.min(15, Math.max(8, Number(input.footerFontSize) || 10)),
    tableStyle: input.tableStyle || 'striped',
    tableDensity: input.tableDensity || 'normal',
    tableHeaderStyle: input.tableHeaderStyle || 'dark',
    tableBorderRadius: input.tableBorderRadius || 'md',
    tableBorderTone: input.tableBorderTone || 'neutral',
    tableNumberAlign: input.tableNumberAlign || 'left',
    showRowNumberCol: input.showRowNumberCol ?? true,
    showRowDividers: input.showRowDividers ?? true,
    showItemsSummaryBar: input.showItemsSummaryBar ?? false,
    showSkuCol: input.showSkuCol ?? true,
    showUnitCol: input.showUnitCol ?? true,
    showDiscountCol: input.showDiscountCol ?? true,
    showQrCode: input.showQrCode ?? true,
    showSignature: input.showSignature ?? true,
    showStamp: input.showStamp ?? true,
    showWatermark: input.showWatermark ?? false,
    footerNote: clampString(input.footerNote, 300),
    footerBankInfo: clampString(input.footerBankInfo, 260),
    footerWebsite: clampString(input.footerWebsite, 120),
    designExtras: resolveDesignExtras(input.designExtras),
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, path), payload);
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === 'not-found') {
      try {
        await setDoc(doc(db, path), payload);
      } catch (inner) {
        handleFirestoreError(inner, OperationType.CREATE, path);
      }
    } else {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }
  return { ...payload, updatedAt: new Date() };
}

export async function saveCompanyBranding(
  uid: string,
  input: Omit<CompanyBranding, 'ownerId' | 'updatedAt'>
): Promise<CompanyBranding> {
  const path = `${userRoot(uid)}/meta/branding`;
  const payload = {
    ownerId: uid,
    logoDataUrl: (input.logoDataUrl ?? '').slice(0, 280000),
    signatureDataUrl: (input.signatureDataUrl ?? '').slice(0, 220000),
    stampDataUrl: (input.stampDataUrl ?? '').slice(0, 220000),
    useGeneratedStamp: Boolean(input.useGeneratedStamp),
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, path), payload);
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === 'not-found') {
      try {
        await setDoc(doc(db, path), payload);
      } catch (inner) {
        handleFirestoreError(inner, OperationType.CREATE, path);
      }
    } else {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }
  return { ...payload, updatedAt: new Date() };
}

// ---- Warehouses ----
export async function upsertWarehouse(
  uid: string,
  data: Omit<Warehouse, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<Warehouse> {
  const id = existingId || generateSafeId('wh');
  const path = `${userRoot(uid)}/warehouses/${id}`;
  const clean = {
    name: clampString(data.name, 100),
    code: clampString(data.code, 32),
    location: clampString(data.location, 160),
    managerName: clampString(data.managerName, 100),
    isDefault: Boolean(data.isDefault),
    notes: clampString(data.notes, 300),
  };
  try {
    if (existingId) {
      await updateDoc(doc(db, path), { ...clean, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, path), {
        ownerId: uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
  return { id, ownerId: uid, ...clean };
}

export async function removeWarehouse(uid: string, id: string): Promise<void> {
  const path = `${userRoot(uid)}/warehouses/${id}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---- Products ----
export async function upsertProduct(
  uid: string,
  data: Omit<Product, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
  movementNote?: string
): Promise<Product> {
  const id = existingId || generateSafeId('prd');
  const path = `${userRoot(uid)}/products/${id}`;
  const clean = {
    name: clampString(data.name, 140),
    sku: clampString(data.sku, 50),
    category: clampString(data.category, 80),
    unit: clampString(data.unit || 'قطعة', 40),
    warehouseId: data.warehouseId,
    costPrice: toNonNegativeNumber(data.costPrice),
    salePrice: toNonNegativeNumber(data.salePrice),
    quantity: Math.round((Number(data.quantity) || 0) * 100) / 100,
    minStock: toNonNegativeNumber(data.minStock),
    barcode: clampString(data.barcode, 64),
    notes: clampString(data.notes, 300),
  };
  try {
    if (existingId) {
      await updateDoc(doc(db, path), { ...clean, updatedAt: serverTimestamp() });
    } else {
      const batch = writeBatch(db);
      batch.set(doc(db, path), {
        ownerId: uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (clean.quantity !== 0) {
        const movId = generateSafeId('mov');
        batch.set(doc(db, `${userRoot(uid)}/stockMovements/${movId}`), {
          ownerId: uid,
          productId: id,
          productName: clean.name,
          warehouseId: clean.warehouseId,
          type: 'in',
          quantityChange: clean.quantity,
          quantityAfter: clean.quantity,
          reason: clampString(movementNote || 'رصيد افتتاحي للصنف', 200),
          referenceId: '',
          date: todayISO(),
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
  return { id, ownerId: uid, ...clean };
}

export async function adjustProductStock(
  uid: string,
  product: Product,
  type: 'in' | 'out' | 'adjust',
  amount: number,
  reason: string
): Promise<{ product: Product; movement: StockMovement }> {
  const safeAmount = Number(amount) || 0;
  let newQty = product.quantity;
  let delta = 0;

  if (type === 'in') {
    delta = Math.abs(safeAmount);
    newQty = Math.round((product.quantity + delta) * 100) / 100;
  } else if (type === 'out') {
    delta = -Math.abs(safeAmount);
    newQty = Math.round((product.quantity + delta) * 100) / 100;
  } else {
    newQty = Math.round(safeAmount * 100) / 100;
    delta = Math.round((newQty - product.quantity) * 100) / 100;
  }

  const root = userRoot(uid);
  const movId = generateSafeId('mov');
  const movement: StockMovement = {
    id: movId,
    ownerId: uid,
    productId: product.id,
    productName: product.name,
    warehouseId: product.warehouseId,
    type,
    quantityChange: delta,
    quantityAfter: newQty,
    reason: clampString(reason || (type === 'in' ? 'توريد مخزني' : type === 'out' ? 'صرف مخزني' : 'تسوية جردية'), 200),
    referenceId: '',
    date: todayISO(),
  };

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, root, 'products', product.id), {
      quantity: newQty,
      updatedAt: serverTimestamp(),
    });
    const { id: _movId, ...movementData } = movement;
    void _movId;
    batch.set(doc(db, root, 'stockMovements', movId), {
      ...movementData,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${root}/products/${product.id}`);
  }

  return { product: { ...product, quantity: newQty }, movement };
}

export async function removeProduct(uid: string, id: string): Promise<void> {
  const path = `${userRoot(uid)}/products/${id}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---- Contacts ----
export async function upsertContact(
  uid: string,
  data: Omit<Contact, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<Contact> {
  const id = existingId || generateSafeId('cnt');
  const path = `${userRoot(uid)}/contacts/${id}`;
  const clean = {
    type: data.type,
    name: clampString(data.name, 120),
    companyName: clampString(data.companyName, 120),
    phone: clampString(data.phone, 40),
    email: clampString(data.email, 120),
    taxNumber: clampString(data.taxNumber, 60),
    address: clampString(data.address, 240),
    openingBalance: Math.round((Number(data.openingBalance) || 0) * 100) / 100,
    notes: clampString(data.notes, 400),
  };
  try {
    if (existingId) {
      await updateDoc(doc(db, path), { ...clean, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, path), {
        ownerId: uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
  return { id, ownerId: uid, ...clean };
}

export async function removeContact(uid: string, id: string): Promise<void> {
  const path = `${userRoot(uid)}/contacts/${id}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---- Invoices ----
export async function createInvoiceAtomic(
  uid: string,
  input: Omit<Invoice, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  currentProducts: Product[],
  config: CompanyConfig
): Promise<{
  invoice: Invoice;
  nextSeqUpdated: number;
}> {
  const root = userRoot(uid);
  const invId = generateSafeId(input.type === 'sale' ? 'inv' : 'pur');

  const safeItems: InvoiceItem[] = input.items.slice(0, 50).map((item) => ({
    productId: item.productId || '',
    name: clampString(item.name, 140),
    sku: clampString(item.sku, 50),
    unit: clampString(item.unit || 'قطعة', 40),
    quantity: Math.max(0.01, Number(item.quantity) || 1),
    unitPrice: toNonNegativeNumber(item.unitPrice),
    costPrice: toNonNegativeNumber(item.costPrice),
    discount: toNonNegativeNumber(item.discount),
    total: toNonNegativeNumber(item.total),
  }));

  const invoice: Invoice = {
    id: invId,
    ownerId: uid,
    type: input.type,
    invoiceNumber: clampString(input.invoiceNumber, 40),
    contactId: clampString(input.contactId, 128),
    contactName: clampString(input.contactName || 'عميل نقدي', 140),
    contactPhone: clampString(input.contactPhone, 40),
    contactAddress: clampString(input.contactAddress, 240),
    contactTaxNumber: clampString(input.contactTaxNumber, 60),
    warehouseId: clampString(input.warehouseId, 128),
    issueDate: input.issueDate || todayISO(),
    dueDate: input.dueDate || '',
    status: input.status,
    paymentMethod: input.paymentMethod,
    items: safeItems,
    subtotal: toNonNegativeNumber(input.subtotal),
    discountAmount: toNonNegativeNumber(input.discountAmount),
    taxRate: Math.min(100, toNonNegativeNumber(input.taxRate)),
    taxAmount: toNonNegativeNumber(input.taxAmount),
    totalAmount: toNonNegativeNumber(input.totalAmount),
    paidAmount: toNonNegativeNumber(input.paidAmount),
    remainingAmount: toNonNegativeNumber(input.remainingAmount),
    costTotal: toNonNegativeNumber(input.costTotal),
    notes: clampString(input.notes, 500),
    terms: clampString(input.terms, 500),
  };

  const nextSeqUpdated =
    input.type === 'sale' ? config.nextInvoiceSeq + 1 : config.nextPurchaseSeq + 1;

  try {
    const batch = writeBatch(db);
    const { id: _ignoreId, ...invDoc } = invoice;
    void _ignoreId;
    batch.set(doc(db, root, 'invoices', invId), {
      ...invDoc,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Update sequence number
    batch.update(doc(db, root, 'meta', 'config'), {
      [input.type === 'sale' ? 'nextInvoiceSeq' : 'nextPurchaseSeq']: nextSeqUpdated,
      updatedAt: serverTimestamp(),
    });

    // Update inventory quantities for active (non-draft, non-cancelled) invoices
    if (invoice.status !== 'draft' && invoice.status !== 'cancelled') {
      const productMap = new Map(currentProducts.map((p) => [p.id, p]));
      const deltaByProduct = new Map<string, number>();

      for (const item of safeItems) {
        if (!item.productId || !productMap.has(item.productId)) continue;
        const delta = invoice.type === 'sale' ? -item.quantity : item.quantity;
        deltaByProduct.set(item.productId, (deltaByProduct.get(item.productId) || 0) + delta);
      }

      for (const [productId, delta] of deltaByProduct.entries()) {
        const prod = productMap.get(productId);
        if (!prod) continue;
        const newQty = Math.round((prod.quantity + delta) * 100) / 100;
        batch.update(doc(db, root, 'products', productId), {
          quantity: newQty,
          updatedAt: serverTimestamp(),
        });
        const movId = generateSafeId('mov');
        batch.set(doc(db, root, 'stockMovements', movId), {
          ownerId: uid,
          productId,
          productName: prod.name,
          warehouseId: prod.warehouseId,
          type: invoice.type === 'sale' ? 'out' : 'in',
          quantityChange: delta,
          quantityAfter: newQty,
          reason:
            invoice.type === 'sale'
              ? `بيع بموجب فاتورة ${invoice.invoiceNumber}`
              : `شراء بموجب فاتورة ${invoice.invoiceNumber}`,
          referenceId: invId,
          date: invoice.issueDate,
          createdAt: serverTimestamp(),
        });
      }

      // Record cashflow transaction if paidAmount > 0
      if (invoice.paidAmount > 0) {
        const txId = generateSafeId('tx');
        batch.set(doc(db, root, 'transactions', txId), {
          ownerId: uid,
          type: invoice.type === 'sale' ? 'income' : 'expense',
          category: invoice.type === 'sale' ? 'مبيعات فواتير' : 'مشتريات بضاعة',
          amount: invoice.paidAmount,
          date: invoice.issueDate,
          paymentMethod: invoice.paymentMethod,
          referenceType: invoice.type === 'sale' ? 'invoice' : 'purchase',
          referenceId: invId,
          description:
            invoice.type === 'sale'
              ? `تحصيل فاتورة مبيعات ${invoice.invoiceNumber} — ${invoice.contactName}`
              : `سداد فاتورة مشتريات ${invoice.invoiceNumber} — ${invoice.contactName}`,
          notes: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${root}/invoices/${invId}`);
  }

  return { invoice, nextSeqUpdated };
}

export async function recordInvoicePayment(
  uid: string,
  invoice: Invoice,
  paymentAmount: number,
  paymentMethod: PaymentMethod
): Promise<Invoice> {
  const safePay = Math.min(invoice.remainingAmount, toNonNegativeNumber(paymentAmount));
  if (safePay <= 0) return invoice;

  const newPaid = Math.round((invoice.paidAmount + safePay) * 100) / 100;
  const newRemaining = Math.max(0, Math.round((invoice.totalAmount - newPaid) * 100) / 100);
  const newStatus: InvoiceStatus = newRemaining <= 0.009 ? 'paid' : 'partial';

  const root = userRoot(uid);
  const txId = generateSafeId('tx');

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, root, 'invoices', invoice.id), {
      status: newStatus,
      paidAmount: newPaid,
      remainingAmount: newRemaining,
      paymentMethod,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, root, 'transactions', txId), {
      ownerId: uid,
      type: invoice.type === 'sale' ? 'income' : 'expense',
      category: invoice.type === 'sale' ? 'تحصيل مديونيات' : 'مشتريات بضاعة',
      amount: safePay,
      date: todayISO(),
      paymentMethod,
      referenceType: invoice.type === 'sale' ? 'invoice' : 'purchase',
      referenceId: invoice.id,
      description:
        invoice.type === 'sale'
          ? `دفعة فاتورة مبيعات ${invoice.invoiceNumber} — ${invoice.contactName}`
          : `سداد دفعة فاتورة مشتريات ${invoice.invoiceNumber} — ${invoice.contactName}`,
      notes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${root}/invoices/${invoice.id}`);
  }

  return {
    ...invoice,
    status: newStatus,
    paidAmount: newPaid,
    remainingAmount: newRemaining,
    paymentMethod,
  };
}

export async function cancelInvoiceAtomic(
  uid: string,
  invoice: Invoice,
  currentProducts: Product[]
): Promise<Invoice> {
  if (invoice.status === 'cancelled') return invoice;
  const root = userRoot(uid);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, root, 'invoices', invoice.id), {
      status: 'cancelled',
      paidAmount: invoice.paidAmount,
      remainingAmount: 0,
      paymentMethod: invoice.paymentMethod,
      updatedAt: serverTimestamp(),
    });

    if (invoice.status !== 'draft') {
      const productMap = new Map(currentProducts.map((p) => [p.id, p]));
      const deltaByProduct = new Map<string, number>();

      for (const item of invoice.items) {
        if (!item.productId || !productMap.has(item.productId)) continue;
        // Reverse stock impact
        const delta = invoice.type === 'sale' ? item.quantity : -item.quantity;
        deltaByProduct.set(item.productId, (deltaByProduct.get(item.productId) || 0) + delta);
      }

      for (const [productId, delta] of deltaByProduct.entries()) {
        const prod = productMap.get(productId);
        if (!prod) continue;
        const newQty = Math.round((prod.quantity + delta) * 100) / 100;
        batch.update(doc(db, root, 'products', productId), {
          quantity: newQty,
          updatedAt: serverTimestamp(),
        });
        const movId = generateSafeId('mov');
        batch.set(doc(db, root, 'stockMovements', movId), {
          ownerId: uid,
          productId,
          productName: prod.name,
          warehouseId: prod.warehouseId,
          type: 'adjust',
          quantityChange: delta,
          quantityAfter: newQty,
          reason: `إلغاء فاتورة ${invoice.invoiceNumber}`,
          referenceId: invoice.id,
          date: todayISO(),
          createdAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${root}/invoices/${invoice.id}`);
  }

  return { ...invoice, status: 'cancelled', remainingAmount: 0 };
}

export async function removeInvoice(uid: string, id: string): Promise<void> {
  const path = `${userRoot(uid)}/invoices/${id}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---- Transactions ----
export async function upsertTransaction(
  uid: string,
  data: Omit<Transaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<Transaction> {
  const id = existingId || generateSafeId('tx');
  const path = `${userRoot(uid)}/transactions/${id}`;
  const clean = {
    type: data.type,
    category: clampString(data.category, 80),
    amount: Math.max(0.01, toNonNegativeNumber(data.amount)),
    date: data.date || todayISO(),
    paymentMethod: data.paymentMethod,
    referenceType: data.referenceType || 'manual',
    referenceId: clampString(data.referenceId, 128),
    description: clampString(data.description, 240),
    notes: clampString(data.notes, 400),
  };
  try {
    if (existingId) {
      await updateDoc(doc(db, path), {
        type: clean.type,
        category: clean.category,
        amount: clean.amount,
        date: clean.date,
        paymentMethod: clean.paymentMethod,
        description: clean.description,
        notes: clean.notes,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, path), {
        ownerId: uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
  return { id, ownerId: uid, ...clean };
}

export async function removeTransaction(uid: string, id: string): Promise<void> {
  const path = `${userRoot(uid)}/transactions/${id}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---- Explicit One-Time Sample Data Seeding (user-triggered only) ----
export async function seedSampleBusinessData(uid: string): Promise<void> {
  const root = userRoot(uid);
  const today = todayISO();

  const whId = 'wh-main-sample';
  const sampleProducts = [
    { id: 'prd-sample-1', name: 'لابتوب أعمال Pro 14 بوصة', sku: 'JG-101', category: 'أجهزة إلكترونية', unit: 'جهاز', costPrice: 3200, salePrice: 4450, quantity: 18, minStock: 5 },
    { id: 'prd-sample-2', name: 'طابعة ليزر مكتبية متعددة المهام', sku: 'JG-102', category: 'معدات مكتبية', unit: 'جهاز', costPrice: 950, salePrice: 1380, quantity: 12, minStock: 4 },
    { id: 'prd-sample-3', name: 'شاشة احترافية 27 بوصة 4K', sku: 'JG-103', category: 'أجهزة إلكترونية', unit: 'شاشة', costPrice: 1100, salePrice: 1650, quantity: 3, minStock: 5 },
    { id: 'prd-sample-4', name: 'كرسي مكتب إرجونوميك فاخر', sku: 'JG-104', category: 'أثاث مكتبي', unit: 'قطعة', costPrice: 520, salePrice: 890, quantity: 25, minStock: 6 },
  ];

  const sampleContacts = [
    { id: 'cnt-sample-1', type: 'customer', name: 'مؤسسة النخبة للتقنية', companyName: 'النخبة القابضة', phone: '0501234567', email: 'info@elite-tech.sa', taxNumber: '300123456700003', address: 'الرياض، طريق الملك فهد', openingBalance: 0, notes: 'عميل رئيسي' },
    { id: 'cnt-sample-2', type: 'customer', name: 'شركة آفاق الإنشاءات', companyName: 'آفاق المحدودة', phone: '0559876543', email: 'sales@afaq.sa', taxNumber: '300987654300003', address: 'جدة، حي الشاطئ', openingBalance: 0, notes: '' },
    { id: 'cnt-sample-3', type: 'supplier', name: 'الشركة العالمية للتوريدات', companyName: 'العالمية للاستيراد', phone: '0541112233', email: 'supply@global-co.sa', taxNumber: '310444555600003', address: 'الدمام، المنطقة التجارية', openingBalance: 0, notes: 'مورد أجهزة إلكترونية' },
  ];

  // Offset dates across past months for meaningful analytics chart
  const monthAgo = (m: number, day = 12) => {
    const d = new Date();
    d.setMonth(d.getMonth() - m);
    d.setDate(Math.min(day, 26));
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const sampleInvoices = [
    {
      id: 'inv-sample-1',
      type: 'sale',
      invoiceNumber: 'INV-1001',
      contactId: 'cnt-sample-1',
      contactName: 'مؤسسة النخبة للتقنية',
      contactPhone: '0501234567',
      contactAddress: 'الرياض، طريق الملك فهد',
      contactTaxNumber: '300123456700003',
      warehouseId: whId,
      issueDate: monthAgo(2, 14),
      dueDate: monthAgo(2, 28),
      status: 'paid',
      paymentMethod: 'bank',
      items: [{ productId: 'prd-sample-1', name: 'لابتوب أعمال Pro 14 بوصة', sku: 'JG-101', unit: 'جهاز', quantity: 4, unitPrice: 4450, costPrice: 3200, discount: 0, total: 17800 }],
      subtotal: 17800,
      discountAmount: 0,
      taxRate: 15,
      taxAmount: 2670,
      totalAmount: 20470,
      paidAmount: 20470,
      remainingAmount: 0,
      costTotal: 12800,
      notes: 'توريد أجهزة للفريق الإداري',
      terms: 'شامل الضمان لمدة سنتين',
    },
    {
      id: 'inv-sample-2',
      type: 'sale',
      invoiceNumber: 'INV-1002',
      contactId: 'cnt-sample-2',
      contactName: 'شركة آفاق الإنشاءات',
      contactPhone: '0559876543',
      contactAddress: 'جدة، حي الشاطئ',
      contactTaxNumber: '300987654300003',
      warehouseId: whId,
      issueDate: today,
      dueDate: today,
      status: 'partial',
      paymentMethod: 'bank',
      items: [
        { productId: 'prd-sample-2', name: 'طابعة ليزر مكتبية متعددة المهام', sku: 'JG-102', unit: 'جهاز', quantity: 3, unitPrice: 1380, costPrice: 950, discount: 0, total: 4140 },
        { productId: 'prd-sample-4', name: 'كرسي مكتب إرجونوميك فاخر', sku: 'JG-104', unit: 'قطعة', quantity: 6, unitPrice: 890, costPrice: 520, discount: 240, total: 5100 },
      ],
      subtotal: 9240,
      discountAmount: 0,
      taxRate: 15,
      taxAmount: 1386,
      totalAmount: 10626,
      paidAmount: 6000,
      remainingAmount: 4626,
      costTotal: 5970,
      notes: 'دفعة أولى عند الاستلام',
      terms: 'الرصيد المتبقي خلال 15 يوماً',
    },
  ];

  const sampleTx = [
    { id: 'tx-sample-1', type: 'income', category: 'مبيعات فواتير', amount: 20470, date: monthAgo(2, 14), paymentMethod: 'bank', referenceType: 'invoice', referenceId: 'inv-sample-1', description: 'تحصيل فاتورة مبيعات INV-1001', notes: '' },
    { id: 'tx-sample-2', type: 'expense', category: 'إيجار ومرافق', amount: 5500, date: monthAgo(1, 5), paymentMethod: 'bank', referenceType: 'manual', referenceId: '', description: 'إيجار المقر الإداري والمستودع', notes: '' },
    { id: 'tx-sample-3', type: 'income', category: 'خدمات واستشارات', amount: 14200, date: monthAgo(1, 18), paymentMethod: 'bank', referenceType: 'manual', referenceId: '', description: 'عقد صيانة ودعم تقني شهري', notes: '' },
    { id: 'tx-sample-4', type: 'income', category: 'مبيعات فواتير', amount: 6000, date: today, paymentMethod: 'bank', referenceType: 'invoice', referenceId: 'inv-sample-2', description: 'دفعة أولى فاتورة INV-1002', notes: '' },
    { id: 'tx-sample-5', type: 'expense', category: 'تسويق وإعلان', amount: 2300, date: today, paymentMethod: 'card', referenceType: 'manual', referenceId: '', description: 'حملة إعلانية رقمية', notes: '' },
  ];

  // Check existing docs so re-seeding is safe and never tries to overwrite immutable createdAt
  const [configSnap, whSnap, prodSnaps, contactSnaps, invSnaps, txSnaps] = await Promise.all([
    getDoc(doc(db, root, 'meta', 'config')),
    getDoc(doc(db, root, 'warehouses', whId)),
    Promise.all(sampleProducts.map((p) => getDoc(doc(db, root, 'products', p.id)))),
    Promise.all(sampleContacts.map((c) => getDoc(doc(db, root, 'contacts', c.id)))),
    Promise.all(sampleInvoices.map((inv) => getDoc(doc(db, root, 'invoices', inv.id)))),
    Promise.all(sampleTx.map((tx) => getDoc(doc(db, root, 'transactions', tx.id)))),
  ]);

  const batch = writeBatch(db);
  let hasWrites = false;

  if (!whSnap.exists()) {
    batch.set(doc(db, root, 'warehouses', whId), {
      ownerId: uid,
      name: 'المستودع الرئيسي — الرياض',
      code: 'WH-01',
      location: 'المدينة الصناعية الثانية',
      managerName: 'أحمد العتيبي',
      isDefault: true,
      notes: 'المستودع المركزي للتخزين والشحن',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    hasWrites = true;
  }

  sampleProducts.forEach((p, idx) => {
    if (prodSnaps[idx].exists()) return;
    const { id, ...productData } = p;
    batch.set(doc(db, root, 'products', id), {
      ownerId: uid,
      warehouseId: whId,
      barcode: '',
      notes: '',
      ...productData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    hasWrites = true;
  });

  sampleContacts.forEach((c, idx) => {
    if (contactSnaps[idx].exists()) return;
    const { id, ...contactData } = c;
    batch.set(doc(db, root, 'contacts', id), {
      ownerId: uid,
      ...contactData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    hasWrites = true;
  });

  sampleInvoices.forEach((inv, idx) => {
    if (invSnaps[idx].exists()) return;
    const { id, ...invoiceData } = inv;
    batch.set(doc(db, root, 'invoices', id), {
      ownerId: uid,
      ...invoiceData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    hasWrites = true;
  });

  sampleTx.forEach((tx, idx) => {
    if (txSnaps[idx].exists()) return;
    const { id, ...txData } = tx;
    batch.set(doc(db, root, 'transactions', id), {
      ownerId: uid,
      ...txData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    hasWrites = true;
  });

  const currentSeq = configSnap.exists()
    ? Number((configSnap.data() as Partial<CompanyConfig>).nextInvoiceSeq) || 1001
    : 1001;
  if (currentSeq < 1003) {
    batch.update(doc(db, root, 'meta', 'config'), {
      nextInvoiceSeq: 1003,
      updatedAt: serverTimestamp(),
    });
    hasWrites = true;
  }

  if (!hasWrites) return;

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, root);
  }
}
