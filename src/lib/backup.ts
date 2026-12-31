import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { z } from 'zod';
import { db, handleFirestoreError, OperationType } from './firebase';
import { clampString, generateSafeId, toNonNegativeNumber } from './utils';
import type { BackupPayload, WorkspaceData } from '../types';

const invoiceItemSchema = z.object({
  productId: z.string().max(128).default(''),
  name: z.string().min(1).max(140),
  sku: z.string().max(50).default(''),
  unit: z.string().min(1).max(40).default('قطعة'),
  quantity: z.number().positive(),
  unitPrice: z.number().min(0),
  costPrice: z.number().min(0).default(0),
  discount: z.number().min(0).default(0),
  total: z.number().min(0),
});

const backupSchema = z.object({
  app: z.literal('JAGUAR'),
  schemaVersion: z.literal(1),
  exportedAt: z.string(),
  checksum: z.string().optional(),
  data: z.object({
    config: z.object({
      companyName: z.string().min(1).max(120),
      tagline: z.string().max(160).default(''),
      taxNumber: z.string().max(60).default(''),
      commercialReg: z.string().max(60).default(''),
      address: z.string().max(240).default(''),
      city: z.string().max(80).default(''),
      phone: z.string().max(40).default(''),
      email: z.string().max(120).default(''),
      currency: z.string().min(1).max(16).default('ر.س'),
      vatRate: z.number().min(0).max(100).default(15),
      invoicePrefix: z.string().min(1).max(16).default('INV'),
      purchasePrefix: z.string().min(1).max(16).default('PUR'),
      nextInvoiceSeq: z.number().int().positive().default(1001),
      nextPurchaseSeq: z.number().int().positive().default(2001),
      stampColor: z.string().max(20).default('#0F172A'),
      stampSubtitle: z.string().max(80).default(''),
      signerName: z.string().max(100).default(''),
      signerTitle: z.string().max(100).default(''),
      defaultTerms: z.string().max(500).default(''),
      invoiceTemplate: z.enum(['royal-gold', 'emerald-split', 'obsidian-editorial', 'cobalt-corporate', 'sand-signature', 'slate-tech', 'crimson-prestige', 'teal-horizon', 'bronze-atelier', 'indigo-minimal', 'forest-heritage', 'pearl-executive']).default('royal-gold'),
      invoiceAccent: z.string().max(20).default('#A87C44'),
      invoiceFont: z.enum(['Cairo', 'Tajawal', 'IBM Plex Sans Arabic', 'Almarai', 'Amiri', 'Readex Pro', 'Alexandria', 'Changa', 'Noto Kufi Arabic', 'El Messiri', 'Reem Kufi', 'Mada', 'Markazi Text', 'Lateef']).default('Cairo'),
      invoiceFontScale: z.number().min(0.8).max(1.25).default(1),
      headerLayout: z.enum(['template', 'banner', 'split', 'centered', 'minimal', 'card']).default('template'),
      headerPadding: z.enum(['compact', 'normal', 'spacious']).default('normal'),
      logoSize: z.number().min(36).max(140).default(70),
      logoShape: z.enum(['rounded', 'square', 'circle', 'none']).default('rounded'),
      showHeaderTagline: z.boolean().default(true),
      showHeaderContact: z.boolean().default(true),
      companyNameSize: z.number().min(14).max(38).default(22),
      docTitleSize: z.number().min(14).max(36).default(18),
      metaFontSize: z.number().min(8).max(16).default(11),
      tableHeaderFontSize: z.number().min(9).max(18).default(11.5),
      tableBodyFontSize: z.number().min(9).max(18).default(11.5),
      totalsFontSize: z.number().min(10).max(22).default(12),
      footerFontSize: z.number().min(8).max(15).default(10),
      tableStyle: z.enum(['striped', 'grid', 'minimal', 'elevated', 'ledger', 'classic-double', 'cards']).default('striped'),
      tableDensity: z.enum(['compact', 'normal', 'spacious']).default('normal'),
      tableHeaderStyle: z.enum(['primary', 'dark', 'soft', 'gradient', 'outlined', 'underline']).default('dark'),
      tableBorderRadius: z.enum(['none', 'sm', 'md', 'lg']).default('md'),
      tableBorderTone: z.enum(['neutral', 'accent', 'primary']).default('neutral'),
      tableNumberAlign: z.enum(['left', 'center']).default('left'),
      showRowNumberCol: z.boolean().default(true),
      showRowDividers: z.boolean().default(true),
      showItemsSummaryBar: z.boolean().default(false),
      showSkuCol: z.boolean().default(true),
      showUnitCol: z.boolean().default(true),
      showDiscountCol: z.boolean().default(true),
      showQrCode: z.boolean().default(true),
      showSignature: z.boolean().default(true),
      showStamp: z.boolean().default(true),
      showWatermark: z.boolean().default(false),
      footerNote: z.string().max(300).default(''),
      footerBankInfo: z.string().max(260).default(''),
      footerWebsite: z.string().max(120).default(''),
      designExtras: z.object({
        logoVisible: z.boolean().default(true),
        logoBgMode: z.enum(['white', 'transparent', 'soft']).default('white'),
        logoPosition: z.enum(['right', 'center', 'left']).default('right'),
        logoBorderWidth: z.number().min(0).max(4).default(1.5),
        logoPadding: z.number().min(0).max(16).default(6),
        watermarkOpacity: z.number().min(3).max(20).default(5),
        headerBgMode: z.enum(['template', 'dark', 'white', 'gradient', 'tinted']).default('template'),
        headerDividerStyle: z.enum(['solid', 'double', 'accent', 'none']).default('solid'),
        headerPadY: z.number().min(12).max(56).default(28),
        showHeaderTaxInfo: z.boolean().default(true),
        rowPadY: z.number().min(4).max(24).default(11),
        rowZebra: z.enum(['none', 'subtle', 'tinted']).default('tinted'),
        rowDividerStyle: z.enum(['solid', 'dashed', 'dotted', 'none']).default('solid'),
        rowBorderWidth: z.number().min(0).max(2).default(1),
        rowFontWeight: z.enum(['normal', 'medium', 'semibold']).default('normal'),
      }).optional(),
    }),
    branding: z.object({
      logoDataUrl: z.string().max(280000).default(''),
      signatureDataUrl: z.string().max(220000).default(''),
      stampDataUrl: z.string().max(220000).default(''),
      useGeneratedStamp: z.boolean().default(true),
    }),
    warehouses: z.array(
      z.object({
        id: z.string().min(1).max(128),
        name: z.string().min(1).max(100),
        code: z.string().max(32).default(''),
        location: z.string().max(160).default(''),
        managerName: z.string().max(100).default(''),
        isDefault: z.boolean().default(false),
        notes: z.string().max(300).default(''),
      })
    ).max(100),
    products: z.array(
      z.object({
        id: z.string().min(1).max(128),
        name: z.string().min(1).max(140),
        sku: z.string().max(50).default(''),
        category: z.string().max(80).default(''),
        unit: z.string().min(1).max(40).default('قطعة'),
        warehouseId: z.string().min(1).max(128),
        costPrice: z.number().min(0),
        salePrice: z.number().min(0),
        quantity: z.number(),
        minStock: z.number().min(0).default(0),
        barcode: z.string().max(64).default(''),
        notes: z.string().max(300).default(''),
      })
    ).max(1000),
    contacts: z.array(
      z.object({
        id: z.string().min(1).max(128),
        type: z.enum(['customer', 'supplier']),
        name: z.string().min(1).max(120),
        companyName: z.string().max(120).default(''),
        phone: z.string().max(40).default(''),
        email: z.string().max(120).default(''),
        taxNumber: z.string().max(60).default(''),
        address: z.string().max(240).default(''),
        openingBalance: z.number().default(0),
        notes: z.string().max(400).default(''),
      })
    ).max(1000),
    invoices: z.array(
      z.object({
        id: z.string().min(1).max(128),
        type: z.enum(['sale', 'purchase']),
        invoiceNumber: z.string().min(1).max(40),
        contactId: z.string().max(128).default(''),
        contactName: z.string().min(1).max(140),
        contactPhone: z.string().max(40).default(''),
        contactAddress: z.string().max(240).default(''),
        contactTaxNumber: z.string().max(60).default(''),
        warehouseId: z.string().max(128).default(''),
        issueDate: z.string().min(8).max(20),
        dueDate: z.string().max(20).default(''),
        status: z.enum(['draft', 'paid', 'partial', 'unpaid', 'cancelled']),
        paymentMethod: z.enum(['cash', 'bank', 'card', 'credit']),
        items: z.array(invoiceItemSchema).min(1).max(50),
        subtotal: z.number().min(0),
        discountAmount: z.number().min(0),
        taxRate: z.number().min(0).max(100),
        taxAmount: z.number().min(0),
        totalAmount: z.number().min(0),
        paidAmount: z.number().min(0),
        remainingAmount: z.number().min(0),
        costTotal: z.number().min(0).default(0),
        notes: z.string().max(500).default(''),
        terms: z.string().max(500).default(''),
      })
    ).max(1000),
    transactions: z.array(
      z.object({
        id: z.string().min(1).max(128),
        type: z.enum(['income', 'expense']),
        category: z.string().min(1).max(80),
        amount: z.number().positive(),
        date: z.string().min(8).max(20),
        paymentMethod: z.enum(['cash', 'bank', 'card', 'credit']),
        referenceType: z.enum(['manual', 'invoice', 'purchase']).default('manual'),
        referenceId: z.string().max(128).default(''),
        description: z.string().min(1).max(240),
        notes: z.string().max(400).default(''),
      })
    ).max(1000),
    stockMovements: z.array(
      z.object({
        id: z.string().min(1).max(128),
        productId: z.string().min(1).max(128),
        productName: z.string().min(1).max(140),
        warehouseId: z.string().min(1).max(128),
        type: z.enum(['in', 'out', 'adjust']),
        quantityChange: z.number(),
        quantityAfter: z.number(),
        reason: z.string().min(1).max(200),
        referenceId: z.string().max(128).default(''),
        date: z.string().min(8).max(20),
      })
    ).max(1000).default([]),
  }),
});

async function computeChecksum(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `len-${input.length}`;
}

export async function downloadBackupJson(workspace: WorkspaceData): Promise<void> {
  const { ownerId: _co, updatedAt: _cu, ...config } = workspace.config;
  const { ownerId: _bo, updatedAt: _bu, ...branding } = workspace.branding;
  void _co; void _cu; void _bo; void _bu;

  const data: BackupPayload['data'] = {
    config,
    branding,
    warehouses: workspace.warehouses.map(({ ownerId: _o, createdAt: _c, updatedAt: _u, ...rest }) => {
      void _o; void _c; void _u; return rest;
    }),
    products: workspace.products.map(({ ownerId: _o, createdAt: _c, updatedAt: _u, ...rest }) => {
      void _o; void _c; void _u; return rest;
    }),
    contacts: workspace.contacts.map(({ ownerId: _o, createdAt: _c, updatedAt: _u, ...rest }) => {
      void _o; void _c; void _u; return rest;
    }),
    invoices: workspace.invoices.map(({ ownerId: _o, createdAt: _c, updatedAt: _u, ...rest }) => {
      void _o; void _c; void _u; return rest;
    }),
    transactions: workspace.transactions.map(({ ownerId: _o, createdAt: _c, updatedAt: _u, ...rest }) => {
      void _o; void _c; void _u; return rest;
    }),
    stockMovements: workspace.stockMovements.map(({ ownerId: _o, createdAt: _c, ...rest }) => {
      void _o; void _c; return rest;
    }),
  };

  const checksum = await computeChecksum(JSON.stringify(data));
  const payload: BackupPayload = {
    app: 'JAGUAR',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    checksum,
    data,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const dateTag = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `JAGUAR-backup-${dateTag}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface ParsedBackupResult {
  payload: BackupPayload;
  checksumValid: boolean;
}

export async function parseAndValidateBackup(file: File): Promise<ParsedBackupResult> {
  const text = await file.text();
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('ملف النسخة الاحتياطية ليس بصيغة JSON صالحة.');
  }

  const parsed = backupSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error('بنية ملف النسخة الاحتياطية غير متوافقة مع نظام JAGUAR.');
  }

  const expectedChecksum = await computeChecksum(JSON.stringify(parsed.data.data));
  const checksumValid = !parsed.data.checksum || parsed.data.checksum === expectedChecksum;
  if (!checksumValid) {
    throw new Error('تحقق السلامة (SHA-256) فشل — قد يكون الملف قد تم تعديله أو تلفه.');
  }

  return {
    payload: {
      ...parsed.data,
      checksum: parsed.data.checksum || expectedChecksum,
    } as BackupPayload,
    checksumValid,
  };
}

function sanitizeId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  return cleaned.length > 0 ? cleaned : generateSafeId(prefix);
}

export interface ExistingBackupDocIds {
  warehouses: Set<string>;
  products: Set<string>;
  contacts: Set<string>;
  invoices: Map<string, string>; // id -> status
  transactions: Set<string>;
}

export async function restoreBackupToFirestore(
  uid: string,
  backup: BackupPayload,
  existing?: ExistingBackupDocIds
): Promise<number> {
  const root = `users/${uid}`;
  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  ops.push((b) =>
    b.set(doc(db, root, 'meta', 'config'), {
      ownerId: uid,
      ...backup.data.config,
      updatedAt: serverTimestamp(),
    })
  );

  ops.push((b) =>
    b.set(doc(db, root, 'meta', 'branding'), {
      ownerId: uid,
      logoDataUrl: backup.data.branding.logoDataUrl.slice(0, 280000),
      signatureDataUrl: backup.data.branding.signatureDataUrl.slice(0, 220000),
      stampDataUrl: backup.data.branding.stampDataUrl.slice(0, 220000),
      useGeneratedStamp: backup.data.branding.useGeneratedStamp,
      updatedAt: serverTimestamp(),
    })
  );

  for (const w of backup.data.warehouses) {
    const id = sanitizeId(w.id, 'wh');
    const data = {
      name: clampString(w.name, 100),
      code: clampString(w.code, 32),
      location: clampString(w.location, 160),
      managerName: clampString(w.managerName, 100),
      isDefault: Boolean(w.isDefault),
      notes: clampString(w.notes, 300),
      updatedAt: serverTimestamp(),
    };
    const ref = doc(db, root, 'warehouses', id);
    if (existing?.warehouses.has(id)) {
      ops.push((b) => b.update(ref, data));
    } else {
      ops.push((b) => b.set(ref, { ownerId: uid, ...data, createdAt: serverTimestamp() }));
    }
  }

  for (const p of backup.data.products) {
    const id = sanitizeId(p.id, 'prd');
    const data = {
      name: clampString(p.name, 140),
      sku: clampString(p.sku, 50),
      category: clampString(p.category, 80),
      unit: clampString(p.unit, 40),
      warehouseId: sanitizeId(p.warehouseId, 'wh'),
      costPrice: toNonNegativeNumber(p.costPrice),
      salePrice: toNonNegativeNumber(p.salePrice),
      quantity: p.quantity,
      minStock: toNonNegativeNumber(p.minStock),
      barcode: clampString(p.barcode, 64),
      notes: clampString(p.notes, 300),
      updatedAt: serverTimestamp(),
    };
    const ref = doc(db, root, 'products', id);
    if (existing?.products.has(id)) {
      ops.push((b) => b.update(ref, data));
    } else {
      ops.push((b) => b.set(ref, { ownerId: uid, ...data, createdAt: serverTimestamp() }));
    }
  }

  for (const c of backup.data.contacts) {
    const id = sanitizeId(c.id, 'cnt');
    const data = {
      type: c.type,
      name: clampString(c.name, 120),
      companyName: clampString(c.companyName, 120),
      phone: clampString(c.phone, 40),
      email: clampString(c.email, 120),
      taxNumber: clampString(c.taxNumber, 60),
      address: clampString(c.address, 240),
      openingBalance: c.openingBalance,
      notes: clampString(c.notes, 400),
      updatedAt: serverTimestamp(),
    };
    const ref = doc(db, root, 'contacts', id);
    if (existing?.contacts.has(id)) {
      ops.push((b) => b.update(ref, data));
    } else {
      ops.push((b) => b.set(ref, { ownerId: uid, ...data, createdAt: serverTimestamp() }));
    }
  }

  for (const inv of backup.data.invoices) {
    const id = sanitizeId(inv.id, inv.type === 'sale' ? 'inv' : 'pur');
    const existingStatus = existing?.invoices.get(id);
    if (existingStatus === 'cancelled') continue;
    const updateData = {
      contactId: clampString(inv.contactId, 128),
      contactName: clampString(inv.contactName, 140),
      contactPhone: clampString(inv.contactPhone, 40),
      contactAddress: clampString(inv.contactAddress, 240),
      contactTaxNumber: clampString(inv.contactTaxNumber, 60),
      warehouseId: clampString(inv.warehouseId, 128),
      issueDate: inv.issueDate,
      dueDate: inv.dueDate,
      status: inv.status,
      paymentMethod: inv.paymentMethod,
      items: inv.items.slice(0, 50),
      subtotal: toNonNegativeNumber(inv.subtotal),
      discountAmount: toNonNegativeNumber(inv.discountAmount),
      taxRate: Math.min(100, toNonNegativeNumber(inv.taxRate)),
      taxAmount: toNonNegativeNumber(inv.taxAmount),
      totalAmount: toNonNegativeNumber(inv.totalAmount),
      paidAmount: toNonNegativeNumber(inv.paidAmount),
      remainingAmount: toNonNegativeNumber(inv.remainingAmount),
      costTotal: toNonNegativeNumber(inv.costTotal),
      notes: clampString(inv.notes, 500),
      terms: clampString(inv.terms, 500),
      updatedAt: serverTimestamp(),
    };
    const ref = doc(db, root, 'invoices', id);
    if (existingStatus !== undefined) {
      ops.push((b) => b.update(ref, updateData));
    } else {
      ops.push((b) =>
        b.set(ref, {
          ownerId: uid,
          type: inv.type,
          invoiceNumber: clampString(inv.invoiceNumber, 40),
          ...updateData,
          createdAt: serverTimestamp(),
        })
      );
    }
  }

  for (const tx of backup.data.transactions) {
    const id = sanitizeId(tx.id, 'tx');
    const updateData = {
      type: tx.type,
      category: clampString(tx.category, 80),
      amount: Math.max(0.01, toNonNegativeNumber(tx.amount)),
      date: tx.date,
      paymentMethod: tx.paymentMethod,
      description: clampString(tx.description, 240),
      notes: clampString(tx.notes, 400),
      updatedAt: serverTimestamp(),
    };
    const ref = doc(db, root, 'transactions', id);
    if (existing?.transactions.has(id)) {
      ops.push((b) => b.update(ref, updateData));
    } else {
      ops.push((b) =>
        b.set(ref, {
          ownerId: uid,
          referenceType: tx.referenceType,
          referenceId: clampString(tx.referenceId, 128),
          ...updateData,
          createdAt: serverTimestamp(),
        })
      );
    }
  }

  for (const m of backup.data.stockMovements) {
    const id = generateSafeId('mov');
    ops.push((b) =>
      b.set(doc(db, root, 'stockMovements', id), {
        ownerId: uid,
        productId: sanitizeId(m.productId, 'prd'),
        productName: clampString(m.productName, 140),
        warehouseId: sanitizeId(m.warehouseId, 'wh'),
        type: m.type,
        quantityChange: m.quantityChange,
        quantityAfter: m.quantityAfter,
        reason: clampString(m.reason, 200),
        referenceId: clampString(m.referenceId, 128),
        date: m.date,
        createdAt: serverTimestamp(),
      })
    );
  }

  // Commit in chunks of 250 operations to stay well under Firestore's 500 limit
  const chunkSize = 250;
  try {
    for (let i = 0; i < ops.length; i += chunkSize) {
      const batch = writeBatch(db);
      for (const op of ops.slice(i, i + chunkSize)) {
        op(batch);
      }
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, root);
  }

  return ops.length;
}
