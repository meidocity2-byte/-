import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { CompanyStamp } from './CompanyStamp';
import {
  formatCurrency,
  formatDateAr,
  formatNumber,
  INVOICE_STATUS_LABELS,
  JAGUAR_EMBLEM_URL,
  PAYMENT_METHOD_LABELS,
  todayISO,
} from '../lib/utils';
import {
  ACCENT_SWATCHES,
  clampNum,
  DEFAULT_DESIGN_EXTRAS,
  DEFAULT_TYPOGRAPHY_SIZES,
  HEADER_LAYOUT_OPTIONS,
  INVOICE_FONT_OPTIONS,
  INVOICE_TEMPLATE_META,
  resolveDesignExtras,
  resolveDesignFromConfig,
  TABLE_HEADER_STYLE_OPTIONS,
  TABLE_STYLE_OPTIONS,
  type FontOption,
  type TemplateMeta,
} from '../lib/design';
import type {
  CompanyBranding,
  CompanyConfig,
  HeaderLayout,
  Invoice,
  InvoiceDesignSettings,
} from '../types';

export {
  ACCENT_SWATCHES,
  DEFAULT_DESIGN_EXTRAS,
  DEFAULT_TYPOGRAPHY_SIZES,
  HEADER_LAYOUT_OPTIONS,
  INVOICE_FONT_OPTIONS,
  INVOICE_TEMPLATE_META,
  resolveDesignExtras,
  resolveDesignFromConfig,
  TABLE_HEADER_STYLE_OPTIONS,
  TABLE_STYLE_OPTIONS,
  type FontOption,
  type TemplateMeta,
};

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '#0F172A').replace('#', '');
  if (clean.length !== 6) return `rgba(15, 23, 42, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Shared cache so gallery thumbnails sharing the same invoice only generate QR once
const qrCache = new Map<string, string>();

export function buildSamplePreviewInvoice(config: CompanyConfig): Invoice {
  const date = todayISO();
  const vatRate = Number.isFinite(config.vatRate) ? config.vatRate : 15;
  const items = [
    {
      productId: 'sample-1',
      name: 'توريد وتركيب نظام إدارة مبيعات متكامل',
      sku: 'SRV-104',
      unit: 'باقة',
      quantity: 1,
      unitPrice: 4500,
      costPrice: 2800,
      discount: 250,
      total: 4250,
    },
    {
      productId: 'sample-2',
      name: 'طابعة فواتير حرارية لاسلكية 80mm',
      sku: 'PRD-218',
      unit: 'جهاز',
      quantity: 2,
      unitPrice: 850,
      costPrice: 540,
      discount: 0,
      total: 1700,
    },
    {
      productId: 'sample-3',
      name: 'عقد دعم فني وصيانة سنوية شاملة',
      sku: 'MNT-009',
      unit: 'سنة',
      quantity: 1,
      unitPrice: 1200,
      costPrice: 400,
      discount: 0,
      total: 1200,
    },
  ];
  const subtotal = 7150;
  const discountAmount = 150;
  const taxable = subtotal - discountAmount;
  const taxAmount = Math.round(taxable * (vatRate / 100) * 100) / 100;
  const totalAmount = Math.round((taxable + taxAmount) * 100) / 100;
  const paidAmount = Math.round(totalAmount * 0.65 * 100) / 100;
  const remainingAmount = Math.round((totalAmount - paidAmount) * 100) / 100;
  return {
    id: 'sample-preview',
    ownerId: config.ownerId || 'preview',
    type: 'sale',
    invoiceNumber: `${config.invoicePrefix || 'INV'}-2025-018`,
    contactId: 'sample-contact',
    contactName: 'شركة الأفق للتجارة والاستثمار',
    contactPhone: '+249 91 234 5678',
    contactAddress: 'الخرطوم — حي الرياض، شارع المشتل',
    contactTaxNumber: '310045982100003',
    warehouseId: 'wh-1',
    issueDate: date,
    dueDate: date,
    status: 'partial',
    paymentMethod: 'bank',
    items,
    subtotal,
    discountAmount,
    taxRate: vatRate,
    taxAmount,
    totalAmount,
    paidAmount,
    remainingAmount,
    costTotal: 4280,
    notes: 'يشمل السعر التوصيل والتدريب الأولي لفريق العمل خلال 5 أيام عمل.',
    terms: config.defaultTerms || 'الضمان سارٍ لمدة عام كامل ضد عيوب التصنيع.',
    createdAt: date,
    updatedAt: date,
  };
}

interface InvoiceDocumentRendererProps {
  invoice: Invoice;
  config: CompanyConfig;
  branding: CompanyBranding;
  design: InvoiceDesignSettings;
  isPreview?: boolean;
}

export const InvoiceDocumentRenderer = React.forwardRef<HTMLDivElement, InvoiceDocumentRendererProps>(
  ({ invoice, config, branding, design, isPreview = false }, ref) => {
    const meta = INVOICE_TEMPLATE_META.find((t) => t.id === design.invoiceTemplate) || INVOICE_TEMPLATE_META[0];
    const primary = meta.primary;
    const accent = design.invoiceAccent || meta.accent;
    const scale = clampNum(design.invoiceFontScale, 0.8, 1.25, 1);
    const fontFamily = `'${design.invoiceFont}', 'Cairo', 'Tajawal', sans-serif`;
    const isSale = invoice.type === 'sale';
    const docTitle = isSale ? 'فاتورة ضريبية' : 'فاتورة مشتريات';
    const docSubTitle = isSale ? 'TAX INVOICE' : 'PURCHASE ORDER';
    const partyHeading = isSale ? 'فاتورة إلى / العميل' : 'فاتورة من / المورد';
    const logoSrc = branding.logoDataUrl || JAGUAR_EMBLEM_URL;
    const tpl = design.invoiceTemplate;

    // Granular header, logo, row & typography controls
    const extras = resolveDesignExtras(design.designExtras);
    const headerLayout = design.headerLayout || 'template';
    const headerPadY = extras.headerPadY;
    const logoSize = clampNum(design.logoSize, 36, 140, 70);
    const logoShape = design.logoShape || 'rounded';
    const logoRadius =
      logoShape === 'circle'
        ? '50%'
        : logoShape === 'square'
          ? '4px'
          : logoShape === 'none'
            ? '0px'
            : `${Math.max(8, Math.round(logoSize * 0.18))}px`;
    const showHeaderTagline = design.showHeaderTagline ?? true;
    const showHeaderContact = design.showHeaderContact ?? true;
    const showHeaderTaxInfo = extras.showHeaderTaxInfo;
    const headerDividerBottom = (fallbackColor: string, fallbackWidth = 2) => {
      if (extras.headerDividerStyle === 'none') return 'none';
      if (extras.headerDividerStyle === 'double') return `4px double ${accent}`;
      if (extras.headerDividerStyle === 'accent') return `3.5px solid ${accent}`;
      return `${fallbackWidth}px solid ${fallbackColor}`;
    };

    const companyNamePx = clampNum(design.companyNameSize, 14, 38, 22);
    const docTitlePx = clampNum(design.docTitleSize, 14, 36, 18);
    const metaPx = clampNum(design.metaFontSize, 8, 16, 11);
    const tblHeaderPx = clampNum(design.tableHeaderFontSize, 9, 18, 11.5);
    const tblBodyPx = clampNum(design.tableBodyFontSize, 9, 18, 11.5);
    const totalsPx = clampNum(design.totalsFontSize, 10, 22, 12);
    const footerPx = clampNum(design.footerFontSize, 8, 15, 10);

    const fs = (px: number) => `${(px * scale).toFixed(1)}px`;

    const qrKey = `${primary}|${config.companyName}|${config.taxNumber}|${invoice.invoiceNumber}|${invoice.issueDate}|${invoice.totalAmount}|${invoice.taxAmount}|${config.currency}`;
    const [qrDataUrl, setQrDataUrl] = useState<string>(() => (design.showQrCode ? qrCache.get(qrKey) || '' : ''));

    useEffect(() => {
      if (!design.showQrCode) {
        setQrDataUrl('');
        return;
      }
      const cached = qrCache.get(qrKey);
      if (cached) {
        setQrDataUrl(cached);
        return;
      }
      let active = true;
      const qrText = [
        `الشركة: ${config.companyName}`,
        config.taxNumber ? `الرقم الضريبي: ${config.taxNumber}` : '',
        `الفاتورة: ${invoice.invoiceNumber}`,
        `التاريخ: ${invoice.issueDate}`,
        `الإجمالي: ${invoice.totalAmount.toFixed(2)} ${config.currency}`,
        `الضريبة: ${invoice.taxAmount.toFixed(2)} ${config.currency}`,
      ]
        .filter(Boolean)
        .join('\n');

      QRCode.toDataURL(qrText, {
        width: 148,
        margin: 1,
        color: { dark: primary, light: '#FFFFFF' },
      })
        .then((url) => {
          qrCache.set(qrKey, url);
          if (active) setQrDataUrl(url);
        })
        .catch(() => {
          if (active) setQrDataUrl('');
        });
      return () => {
        active = false;
      };
    }, [design.showQrCode, qrKey, config.companyName, config.taxNumber, config.currency, invoice.invoiceNumber, invoice.issueDate, invoice.totalAmount, invoice.taxAmount, primary]);

    // Status pill palette
    const statusMeta =
      invoice.status === 'paid'
        ? { color: '#0F766E', bg: '#ECFDF5', border: '#A7F3D0' }
        : invoice.status === 'partial'
          ? { color: '#B45309', bg: '#FFFBEB', border: '#FDE68A' }
          : invoice.status === 'unpaid'
            ? { color: '#BE123C', bg: '#FFF1F2', border: '#FECDD3' }
            : { color: '#475569', bg: '#F8FAFC', border: '#E2E8F0' };

    // Shared longhand box border helper (avoids React shorthand/longhand conflict warnings)
    const boxBorders = (color: string, width = 1, style: 'solid' | 'double' | 'dashed' = 'solid') => ({
      borderTop: `${width}px ${style} ${color}`,
      borderRight: `${width}px ${style} ${color}`,
      borderBottom: `${width}px ${style} ${color}`,
      borderLeft: `${width}px ${style} ${color}`,
    });

    // Shared Logo Frame respecting logoVisible, logoSize, logoShape, logoBgMode, logoBorderWidth, logoPadding
    const renderLogo = (defaultBg: string, defaultBorderColor: string, _pad = 6, sizeOverride?: number) => {
      void _pad;
      if (!extras.logoVisible) return null;
      const sz = sizeOverride ?? logoSize;
      const bg =
        logoShape === 'none' || extras.logoBgMode === 'transparent'
          ? 'transparent'
          : extras.logoBgMode === 'soft'
            ? meta.surfaceTint
            : defaultBg;
      const bWidth = logoShape === 'none' ? 0 : extras.logoBorderWidth;
      const padPx = logoShape === 'none' ? 0 : extras.logoPadding;
      return (
        <div
          style={{
            width: `${sz}px`,
            height: `${sz}px`,
            borderRadius: logoRadius,
            backgroundColor: bg,
            padding: `${Math.min(padPx, Math.round(sz * 0.2))}px`,
            ...(bWidth > 0 ? boxBorders(defaultBorderColor, bWidth) : {}),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxSizing: 'border-box',
            overflow: 'hidden',
          }}
        >
          <img
            src={logoSrc}
            alt={config.companyName}
            referrerPolicy="no-referrer"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
              borderRadius: logoShape === 'circle' ? '50%' : '0',
            }}
          />
        </div>
      );
    };

    const renderStatusChip = () => (
      <span
        style={{
          display: 'inline-block',
          padding: '2px 10px',
          borderRadius: '4px',
          fontSize: fs(Math.max(8, metaPx - 0.5)),
          fontWeight: 700,
          color: statusMeta.color,
          backgroundColor: statusMeta.bg,
          ...boxBorders(statusMeta.border, 1),
          lineHeight: 1.5,
        }}
      >
        {INVOICE_STATUS_LABELS[invoice.status]}
      </span>
    );

    // ---- Structured 4-Cell Executive Meta Ribbon ----
    const renderMetaStrip = (styleMode: 'tint' | 'outline' | 'dark-accent') => {
      const cellBorder = styleMode === 'dark-accent' ? hexToRgba(accent, 0.25) : hexToRgba(primary, 0.12);
      const bg = styleMode === 'tint' ? meta.surfaceTint : '#FFFFFF';
      const cells = [
        { label: 'تاريخ الإصدار', value: formatDateAr(invoice.issueDate) },
        { label: 'تاريخ الاستحقاق', value: invoice.dueDate ? formatDateAr(invoice.dueDate) : 'عند الإصدار' },
        { label: 'طريقة الدفع', value: PAYMENT_METHOD_LABELS[invoice.paymentMethod] },
        { label: 'حالة السداد', value: INVOICE_STATUS_LABELS[invoice.status], isStatus: true },
      ];
      return (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            marginTop: '18px',
            backgroundColor: bg,
            borderRadius: tpl === 'obsidian-editorial' || headerLayout === 'minimal' ? '0' : '8px',
            overflow: 'hidden',
            ...boxBorders(cellBorder, 1),
          }}
        >
          {cells.map((cell, i) => (
            <div
              key={cell.label}
              style={{
                padding: '10px 14px',
                borderLeft: i < cells.length - 1 ? `1px solid ${cellBorder}` : 'none',
                backgroundColor: cell.isStatus ? hexToRgba(statusMeta.color, 0.04) : 'transparent',
              }}
            >
              <div style={{ fontSize: fs(Math.max(7.5, metaPx - 1.5)), fontWeight: 700, color: '#64748B', marginBottom: '3px', letterSpacing: '0.02em' }}>
                {cell.label}
              </div>
              {cell.isStatus ? (
                <div style={{ marginTop: '1px' }}>{renderStatusChip()}</div>
              ) : (
                <div style={{ fontSize: fs(metaPx + 0.5), fontWeight: 700, color: primary }}>
                  {cell.value}
                </div>
              )}
            </div>
          ))}
        </div>
      );
    };

    // ---- Dual Party Cards (Issuer + Recipient) ----
    const renderPartiesGrid = (variant: 'boxed' | 'minimal' | 'accented') => {
      const cardBorder = hexToRgba(primary, 0.14);
      const isMin = variant === 'minimal';
      const isAcc = variant === 'accented';
      const baseCard: React.CSSProperties = {
        padding: isMin ? '12px 0' : '14px 16px',
        backgroundColor: isMin ? 'transparent' : variant === 'boxed' ? '#FFFFFF' : meta.surfaceTint,
        borderRadius: isMin ? '0' : '8px',
        borderTop: isMin ? `2px solid ${primary}` : isAcc ? `1px solid ${hexToRgba(accent, 0.35)}` : `1px solid ${cardBorder}`,
        borderRight: isMin ? 'none' : isAcc ? `3px solid ${accent}` : `1px solid ${cardBorder}`,
        borderBottom: isMin ? `1px solid ${hexToRgba(primary, 0.12)}` : isAcc ? `1px solid ${hexToRgba(accent, 0.35)}` : `1px solid ${cardBorder}`,
        borderLeft: isMin ? 'none' : isAcc ? `1px solid ${hexToRgba(accent, 0.35)}` : `1px solid ${cardBorder}`,
      };
      return (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: isMin ? '28px' : '14px',
            marginTop: '18px',
          }}
        >
          {/* Issuer */}
          <div style={baseCard}>
            <div style={{ fontSize: fs(Math.max(7.5, metaPx - 1.5)), fontWeight: 700, color: accent, marginBottom: '5px', letterSpacing: '0.03em' }}>
              مُصدر الفاتورة / من
            </div>
            <div style={{ fontSize: fs(metaPx + 2.5), fontWeight: 800, color: primary, lineHeight: 1.35 }}>
              {config.companyName}
            </div>
            {(config.address || config.city) && (
              <div style={{ fontSize: fs(Math.max(8, metaPx - 0.5)), color: '#475569', marginTop: '4px', lineHeight: 1.5 }}>
                {[config.address, config.city].filter(Boolean).join('، ')}
              </div>
            )}
            <div style={{ marginTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: fs(Math.max(8, metaPx - 1)), color: '#475569' }}>
              {config.phone && (
                <span>
                  هاتف: <strong dir="ltr" style={{ fontFamily: 'IBM Plex Mono, monospace', color: primary }}>{config.phone}</strong>
                </span>
              )}
              {config.taxNumber && (
                <span>
                  ض.ق: <strong style={{ fontFamily: 'IBM Plex Mono, monospace', color: primary }}>{config.taxNumber}</strong>
                </span>
              )}
              {config.commercialReg && (
                <span>
                  س.ت: <strong style={{ fontFamily: 'IBM Plex Mono, monospace', color: primary }}>{config.commercialReg}</strong>
                </span>
              )}
            </div>
          </div>

          {/* Recipient */}
          <div style={baseCard}>
            <div style={{ fontSize: fs(Math.max(7.5, metaPx - 1.5)), fontWeight: 700, color: accent, marginBottom: '5px', letterSpacing: '0.03em' }}>
              {partyHeading}
            </div>
            <div style={{ fontSize: fs(metaPx + 2.5), fontWeight: 800, color: primary, lineHeight: 1.35 }}>
              {invoice.contactName}
            </div>
            {invoice.contactAddress && (
              <div style={{ fontSize: fs(Math.max(8, metaPx - 0.5)), color: '#475569', marginTop: '4px', lineHeight: 1.5 }}>
                {invoice.contactAddress}
              </div>
            )}
            <div style={{ marginTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: fs(Math.max(8, metaPx - 1)), color: '#475569' }}>
              {invoice.contactPhone && (
                <span>
                  هاتف: <strong dir="ltr" style={{ fontFamily: 'IBM Plex Mono, monospace', color: primary }}>{invoice.contactPhone}</strong>
                </span>
              )}
              {invoice.contactTaxNumber && (
                <span>
                  ض.ق: <strong style={{ fontFamily: 'IBM Plex Mono, monospace', color: primary }}>{invoice.contactTaxNumber}</strong>
                </span>
              )}
              {!invoice.contactPhone && !invoice.contactTaxNumber && !invoice.contactAddress && (
                <span style={{ color: '#94A3B8' }}>عميل مسجل بدون تفاصيل إضافية</span>
              )}
            </div>
          </div>
        </div>
      );
    };

    // ---- Professional Customizable Line Items Table (7 Styles × 6 Header Modes × Row Extras) ----
    const renderItemsTable = () => {
      const tStyle = design.tableStyle || 'striped';
      const hStyle = design.tableHeaderStyle || 'dark';
      const rowPadY = extras.rowPadY;
      const rowFontWeightNum = extras.rowFontWeight === 'semibold' ? 700 : extras.rowFontWeight === 'medium' ? 500 : 400;
      const rowTitleWeightNum = extras.rowFontWeight === 'semibold' ? 800 : 700;
      const rowDivStyle = extras.rowDividerStyle;
      const rowDivWidth = rowDivStyle === 'none' ? 0 : extras.rowBorderWidth;
      const showRowNum = design.showRowNumberCol ?? true;
      const showDividers = (design.showRowDividers ?? true) && rowDivStyle !== 'none' && rowDivWidth > 0;
      const showSummaryBar = design.showItemsSummaryBar ?? false;
      const numAlign = design.tableNumberAlign === 'center' ? 'center' : 'left';

      const radiusPx =
        design.tableBorderRadius === 'none'
          ? 0
          : design.tableBorderRadius === 'sm'
            ? 4
            : design.tableBorderRadius === 'lg'
              ? 14
              : 8;

      const baseToneColor =
        design.tableBorderTone === 'accent'
          ? accent
          : design.tableBorderTone === 'primary'
            ? primary
            : '#CBD5E1';

      const subtleTone =
        design.tableBorderTone === 'accent'
          ? hexToRgba(accent, 0.28)
          : design.tableBorderTone === 'primary'
            ? hexToRgba(primary, 0.22)
            : '#E2E8F0';

      const strongTone =
        design.tableBorderTone === 'accent'
          ? hexToRgba(accent, 0.52)
          : design.tableBorderTone === 'primary'
            ? hexToRgba(primary, 0.42)
            : '#94A3B8';

      const isGrid = tStyle === 'grid';
      const isStriped = tStyle === 'striped';
      const isElevated = tStyle === 'elevated';
      const isMinimal = tStyle === 'minimal';
      const isLedger = tStyle === 'ledger';
      const isDouble = tStyle === 'classic-double';
      const isCards = tStyle === 'cards';

      // Header colors & decoration
      const headerBg =
        hStyle === 'primary'
          ? accent
          : hStyle === 'gradient'
            ? `linear-gradient(120deg, ${primary} 0%, ${accent} 100%)`
            : hStyle === 'soft'
              ? hexToRgba(accent, 0.12)
              : hStyle === 'outlined' || hStyle === 'underline'
                ? '#FFFFFF'
                : primary;

      const headerColor =
        hStyle === 'soft' || hStyle === 'outlined' || hStyle === 'underline' ? primary : '#FFFFFF';

      const headerBorderBottom = isDouble
        ? `3px double ${hStyle === 'soft' || hStyle === 'outlined' || hStyle === 'underline' ? accent : primary}`
        : hStyle === 'underline'
          ? `2.5px solid ${accent}`
          : hStyle === 'outlined'
            ? `1.5px solid ${baseToneColor}`
            : hStyle === 'soft'
              ? `2px solid ${accent}`
              : `2px solid ${hexToRgba(accent, 0.55)}`;

      const headerBorderTop = isDouble
        ? `3px double ${accent}`
        : hStyle === 'outlined'
          ? `1.5px solid ${baseToneColor}`
          : 'none';

      const thVerticalBorder =
        isGrid || isLedger
          ? `1px solid ${
              hStyle === 'soft' || hStyle === 'outlined' || hStyle === 'underline'
                ? subtleTone
                : hexToRgba('#FFFFFF', 0.2)
            }`
          : 'none';

      const totalQty = invoice.items.reduce((acc, it) => acc + (Number(it.quantity) || 0), 0);
      const totalLineDiscount = invoice.items.reduce((acc, it) => acc + (Number(it.discount) || 0), 0);

      // Variant: Floating Card Rows
      if (isCards) {
        return (
          <div style={{ marginTop: '20px' }}>
            {/* Card Header Bar */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: [
                  showRowNum ? '38px' : '',
                  '1fr',
                  design.showUnitCol ? '66px' : '',
                  '60px',
                  '92px',
                  design.showDiscountCol ? '74px' : '',
                  '104px',
                ]
                  .filter(Boolean)
                  .join(' '),
                alignItems: 'center',
                padding: `${Math.max(8, rowPadY - 1)}px 12px`,
                background: headerBg,
                color: headerColor,
                fontSize: fs(tblHeaderPx),
                fontWeight: 700,
                borderRadius: `${radiusPx}px`,
                borderTop: hStyle === 'outlined' ? `1.5px solid ${baseToneColor}` : 'none',
                borderRight: hStyle === 'outlined' ? `1.5px solid ${baseToneColor}` : 'none',
                borderBottom: headerBorderBottom,
                borderLeft: hStyle === 'outlined' ? `1.5px solid ${baseToneColor}` : 'none',
                marginBottom: '8px',
                gap: '4px',
              }}
            >
              {showRowNum && <span style={{ textAlign: 'center' }}>#</span>}
              <span style={{ textAlign: 'right' }}>الوصف / الصنف</span>
              {design.showUnitCol && <span style={{ textAlign: 'center' }}>الوحدة</span>}
              <span style={{ textAlign: 'center' }}>الكمية</span>
              <span style={{ textAlign: numAlign }}>سعر الوحدة</span>
              {design.showDiscountCol && <span style={{ textAlign: numAlign }}>الخصم</span>}
              <span style={{ textAlign: numAlign }}>الإجمالي</span>
            </div>

            {/* Individual Floating Row Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(4, Math.min(12, Math.round(rowPadY * 0.6)))}px` }}>
              {invoice.items.map((item, idx) => {
                const cardBg =
                  extras.rowZebra === 'none'
                    ? '#FFFFFF'
                    : extras.rowZebra === 'subtle'
                      ? (idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF')
                      : (idx % 2 === 1 ? meta.surfaceTint : '#FFFFFF');
                return (
                <div
                  key={`${item.productId}-${idx}`}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: [
                      showRowNum ? '38px' : '',
                      '1fr',
                      design.showUnitCol ? '66px' : '',
                      '60px',
                      '92px',
                      design.showDiscountCol ? '74px' : '',
                      '104px',
                    ]
                      .filter(Boolean)
                      .join(' '),
                    alignItems: 'center',
                    padding: `${rowPadY}px 12px`,
                    backgroundColor: cardBg,
                    borderRadius: `${radiusPx}px`,
                    borderTop: `${rowDivWidth || 1}px ${rowDivStyle === 'none' ? 'solid' : rowDivStyle} ${subtleTone}`,
                    borderRight: `3px solid ${idx % 2 === 0 ? accent : primary}`,
                    borderBottom: `${rowDivWidth || 1}px ${rowDivStyle === 'none' ? 'solid' : rowDivStyle} ${subtleTone}`,
                    borderLeft: `${rowDivWidth || 1}px ${rowDivStyle === 'none' ? 'solid' : rowDivStyle} ${subtleTone}`,
                    fontSize: fs(tblBodyPx),
                    fontWeight: rowFontWeightNum,
                    gap: '4px',
                  }}
                >
                  {showRowNum && (
                    <span style={{ textAlign: 'center', fontFamily: 'IBM Plex Mono, monospace', fontWeight: 700, fontSize: fs(Math.max(8, tblBodyPx - 1.5)), color: accent }}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  )}
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: rowTitleWeightNum, color: '#0F172A', lineHeight: 1.4 }}>{item.name}</div>
                    {design.showSkuCol && item.sku && (
                      <div style={{ fontSize: fs(Math.max(7.5, tblBodyPx - 2)), color: '#64748B', fontFamily: 'IBM Plex Mono, monospace', marginTop: '2px' }}>
                        SKU: {item.sku}
                      </div>
                    )}
                  </div>
                  {design.showUnitCol && <span style={{ textAlign: 'center', color: '#475569' }}>{item.unit}</span>}
                  <span style={{ textAlign: 'center', fontFamily: 'IBM Plex Mono, monospace', fontWeight: 700, color: '#0F172A' }}>{formatNumber(item.quantity)}</span>
                  <span style={{ textAlign: numAlign, fontFamily: 'IBM Plex Mono, monospace', color: '#334155' }}>{formatNumber(item.unitPrice, 2)}</span>
                  {design.showDiscountCol && (
                    <span style={{ textAlign: numAlign, fontFamily: 'IBM Plex Mono, monospace', color: item.discount > 0 ? '#BE123C' : '#94A3B8' }}>
                      {item.discount > 0 ? `- ${formatNumber(item.discount, 2)}` : '0.00'}
                    </span>
                  )}
                  <span style={{ textAlign: numAlign, fontFamily: 'IBM Plex Mono, monospace', fontWeight: 800, color: primary }}>{formatNumber(item.total, 2)}</span>
                </div>
                );
              })}
            </div>

            {showSummaryBar && (
              <div
                style={{
                  marginTop: '8px',
                  padding: '8px 14px',
                  borderRadius: `${radiusPx}px`,
                  backgroundColor: meta.surfaceTint,
                  ...boxBorders(subtleTone, 1),
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: fs(Math.max(8.5, tblBodyPx - 1)),
                  color: primary,
                  fontWeight: 700,
                }}
              >
                <span>عدد البنود: <strong style={{ fontFamily: 'IBM Plex Mono, monospace' }}>{invoice.items.length}</strong></span>
                <span>إجمالي الكميات: <strong style={{ fontFamily: 'IBM Plex Mono, monospace' }}>{formatNumber(totalQty)}</strong></span>
                {totalLineDiscount > 0 && (
                  <span style={{ color: '#BE123C' }}>خصومات البنود: <strong style={{ fontFamily: 'IBM Plex Mono, monospace' }}>- {formatCurrency(totalLineDiscount, config.currency)}</strong></span>
                )}
              </div>
            )}
          </div>
        );
      }

      // Standard Tabular Variants (striped, grid, minimal, elevated, ledger, classic-double)
      const wrapperRadius = isMinimal || isDouble ? 0 : radiusPx;
      const wrapperOuterBorder = isGrid || isElevated || isLedger;

      return (
        <div
          style={{
            marginTop: '20px',
            borderRadius: `${wrapperRadius}px`,
            overflow: 'hidden',
            backgroundColor: '#FFFFFF',
            borderTop: wrapperOuterBorder ? `1px solid ${strongTone}` : 'none',
            borderRight: wrapperOuterBorder ? `1px solid ${strongTone}` : 'none',
            borderBottom: isDouble
              ? `3px double ${primary}`
              : wrapperOuterBorder
                ? `1px solid ${strongTone}`
                : `2px solid ${primary}`,
            borderLeft: wrapperOuterBorder ? `1px solid ${strongTone}` : 'none',
            boxShadow: isElevated ? '0 4px 14px rgba(15, 23, 42, 0.06)' : 'none',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs(tblBodyPx) }}>
            <thead>
              <tr
                style={{
                  background: headerBg,
                  color: headerColor,
                  borderTop: headerBorderTop,
                  borderBottom: headerBorderBottom,
                  fontSize: fs(tblHeaderPx),
                }}
              >
                {showRowNum && (
                  <th style={{ padding: `${rowPadY}px 10px`, textAlign: 'center', width: '38px', fontWeight: 700, borderLeft: thVerticalBorder }}>
                    #
                  </th>
                )}
                <th style={{ padding: `${rowPadY}px 12px`, textAlign: 'right', fontWeight: 700, borderLeft: thVerticalBorder }}>
                  الوصف / الصنف
                </th>
                {design.showUnitCol && (
                  <th style={{ padding: `${rowPadY}px 8px`, textAlign: 'center', width: '68px', fontWeight: 700, borderLeft: thVerticalBorder }}>
                    الوحدة
                  </th>
                )}
                <th style={{ padding: `${rowPadY}px 8px`, textAlign: 'center', width: '62px', fontWeight: 700, borderLeft: thVerticalBorder }}>
                  الكمية
                </th>
                <th style={{ padding: `${rowPadY}px 10px`, textAlign: numAlign, width: '94px', fontWeight: 700, borderLeft: thVerticalBorder }}>
                  سعر الوحدة
                </th>
                {design.showDiscountCol && (
                  <th style={{ padding: `${rowPadY}px 10px`, textAlign: numAlign, width: '76px', fontWeight: 700, borderLeft: thVerticalBorder }}>
                    الخصم
                  </th>
                )}
                <th style={{ padding: `${rowPadY}px 12px`, textAlign: numAlign, width: '108px', fontWeight: 700 }}>
                  الإجمالي
                </th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, idx) => {
                const isLast = idx === invoice.items.length - 1;
                const rowBg =
                  extras.rowZebra === 'none'
                    ? '#FFFFFF'
                    : extras.rowZebra === 'subtle'
                      ? (idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF')
                      : (isStriped || isDouble || isLedger || isElevated || isGrid || isMinimal) && idx % 2 === 1
                        ? meta.surfaceTint
                        : '#FFFFFF';
                const tdBorderLeft =
                  isGrid || isLedger ? `${rowDivWidth || 1}px ${rowDivStyle === 'none' ? 'solid' : rowDivStyle} ${subtleTone}` : 'none';
                return (
                  <tr
                    key={`${item.productId}-${idx}`}
                    style={{
                      backgroundColor: rowBg,
                      fontWeight: rowFontWeightNum,
                      borderBottom:
                        isLast || !showDividers
                          ? 'none'
                          : isMinimal
                            ? `${rowDivWidth}px ${rowDivStyle} ${hexToRgba(primary, 0.14)}`
                            : `${rowDivWidth}px ${rowDivStyle} ${subtleTone}`,
                    }}
                  >
                    {showRowNum && (
                      <td style={{ padding: `${rowPadY}px 10px`, textAlign: 'center', borderLeft: tdBorderLeft }}>
                        <span
                          style={{
                            display: 'inline-block',
                            minWidth: '20px',
                            padding: '1px 4px',
                            borderRadius: '4px',
                            backgroundColor: isStriped && idx % 2 === 1 ? '#FFFFFF' : meta.surfaceTint,
                            color: '#475569',
                            fontSize: fs(Math.max(8, tblBodyPx - 1.5)),
                            fontFamily: 'IBM Plex Mono, monospace',
                            fontWeight: 600,
                          }}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                      </td>
                    )}
                    <td style={{ padding: `${rowPadY}px 12px`, textAlign: 'right', borderLeft: tdBorderLeft }}>
                      <div style={{ fontWeight: rowTitleWeightNum, color: '#0F172A', lineHeight: 1.4 }}>{item.name}</div>
                      {design.showSkuCol && item.sku && (
                        <div style={{ fontSize: fs(Math.max(7.5, tblBodyPx - 2)), color: '#64748B', fontFamily: 'IBM Plex Mono, monospace', marginTop: '2px' }}>
                          SKU: {item.sku}
                        </div>
                      )}
                    </td>
                    {design.showUnitCol && (
                      <td style={{ padding: `${rowPadY}px 8px`, textAlign: 'center', color: '#475569', borderLeft: tdBorderLeft }}>
                        {item.unit}
                      </td>
                    )}
                    <td style={{ padding: `${rowPadY}px 8px`, textAlign: 'center', fontFamily: 'IBM Plex Mono, monospace', fontWeight: 700, color: '#0F172A', borderLeft: tdBorderLeft }}>
                      {formatNumber(item.quantity)}
                    </td>
                    <td style={{ padding: `${rowPadY}px 10px`, textAlign: numAlign, fontFamily: 'IBM Plex Mono, monospace', color: '#334155', borderLeft: tdBorderLeft }}>
                      {formatNumber(item.unitPrice, 2)}
                    </td>
                    {design.showDiscountCol && (
                      <td style={{ padding: `${rowPadY}px 10px`, textAlign: numAlign, fontFamily: 'IBM Plex Mono, monospace', color: item.discount > 0 ? '#BE123C' : '#94A3B8', borderLeft: tdBorderLeft }}>
                        {item.discount > 0 ? `- ${formatNumber(item.discount, 2)}` : '0.00'}
                      </td>
                    )}
                    <td style={{ padding: `${rowPadY}px 12px`, textAlign: numAlign, fontFamily: 'IBM Plex Mono, monospace', fontWeight: 700, color: primary }}>
                      {formatNumber(item.total, 2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {showSummaryBar && (
            <div
              style={{
                padding: '9px 14px',
                backgroundColor: meta.surfaceTint,
                borderTop: `1.5px solid ${subtleTone}`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: fs(Math.max(8.5, tblBodyPx - 1)),
                color: primary,
                fontWeight: 700,
              }}
            >
              <span>عدد البنود: <strong style={{ fontFamily: 'IBM Plex Mono, monospace' }}>{invoice.items.length}</strong></span>
              <span>إجمالي الكميات: <strong style={{ fontFamily: 'IBM Plex Mono, monospace' }}>{formatNumber(totalQty)}</strong></span>
              {totalLineDiscount > 0 && (
                <span style={{ color: '#BE123C' }}>
                  خصومات البنود: <strong style={{ fontFamily: 'IBM Plex Mono, monospace' }}>- {formatCurrency(totalLineDiscount, config.currency)}</strong>
                </span>
              )}
            </div>
          )}
        </div>
      );
    };

    // ---- Executive Totals + QR Verification + Notes ----
    const renderTotalsAndNotes = () => {
      const grandBg = ['royal-gold', 'obsidian-editorial', 'emerald-split', 'crimson-prestige', 'forest-heritage', 'bronze-atelier', 'pearl-executive'].includes(tpl) ? primary : accent;
      return (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '20px', marginTop: '20px' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
              {design.showQrCode && qrDataUrl && (
                <div
                  style={{
                    padding: '8px',
                    borderRadius: '8px',
                    backgroundColor: '#FFFFFF',
                    ...boxBorders(hexToRgba(accent, 0.45), 1),
                    flexShrink: 0,
                    textAlign: 'center',
                  }}
                >
                  <img src={qrDataUrl} alt="رمز تحقق الفاتورة" style={{ width: '80px', height: '80px', display: 'block' }} />
                  <div style={{ fontSize: '8.5px', color: primary, marginTop: '4px', fontWeight: 700, letterSpacing: '0.02em' }}>
                    رمز التحقق QR
                  </div>
                </div>
              )}

              <div style={{ flex: 1, fontSize: fs(footerPx + 0.5), color: '#475569', lineHeight: 1.65 }}>
                {invoice.notes && (
                  <div
                    style={{
                      marginBottom: '8px',
                      padding: '10px 12px',
                      borderRadius: '6px',
                      backgroundColor: meta.surfaceTint,
                      borderRight: `3px solid ${accent}`,
                      borderTop: `1px solid ${hexToRgba(primary, 0.08)}`,
                      borderBottom: `1px solid ${hexToRgba(primary, 0.08)}`,
                      borderLeft: `1px solid ${hexToRgba(primary, 0.08)}`,
                    }}
                  >
                    <div style={{ fontWeight: 700, color: primary, marginBottom: '2px', fontSize: fs(footerPx) }}>ملاحظات الفاتورة</div>
                    <div>{invoice.notes}</div>
                  </div>
                )}
                {(invoice.terms || config.defaultTerms) && (
                  <div style={{ padding: '2px 2px 0' }}>
                    <div style={{ fontWeight: 700, color: primary, marginBottom: '2px', fontSize: fs(footerPx) }}>الشروط والأحكام</div>
                    <div>{invoice.terms || config.defaultTerms}</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Summary Card */}
          <div
            style={{
              width: '286px',
              flexShrink: 0,
              borderRadius: tpl === 'obsidian-editorial' ? '0' : '10px',
              overflow: 'hidden',
              ...boxBorders(hexToRgba(primary, 0.18), 1),
              backgroundColor: '#FFFFFF',
              fontSize: fs(totalsPx),
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 14px', borderBottom: '1px solid #F1F5F9' }}>
              <span style={{ color: '#475569' }}>المجموع قبل الضريبة</span>
              <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontWeight: 600, color: '#0F172A' }}>
                {formatCurrency(invoice.subtotal, config.currency)}
              </span>
            </div>
            {invoice.discountAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 14px', borderBottom: '1px solid #F1F5F9' }}>
                <span style={{ color: '#475569' }}>خصم إضافي</span>
                <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontWeight: 600, color: '#BE123C' }}>
                  - {formatCurrency(invoice.discountAmount, config.currency)}
                </span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 14px', borderBottom: '1px solid #F1F5F9' }}>
              <span style={{ color: '#475569' }}>ضريبة القيمة المضافة ({formatNumber(invoice.taxRate)}%)</span>
              <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontWeight: 600, color: '#0F172A' }}>
                {formatCurrency(invoice.taxAmount, config.currency)}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '13px 14px',
                backgroundColor: grandBg,
                borderTop: `2px solid ${accent}`,
                color: '#FFFFFF',
              }}
            >
              <div>
                <div style={{ fontSize: fs(Math.max(8.5, totalsPx - 1.5)), opacity: 0.9, fontWeight: 700 }}>الإجمالي المستحق</div>
                <div style={{ fontSize: fs(Math.max(7.5, totalsPx - 3.5)), opacity: 0.7, fontFamily: 'IBM Plex Mono, monospace', letterSpacing: '0.06em' }}>GRAND TOTAL</div>
              </div>
              <div style={{ fontFamily: 'IBM Plex Mono, monospace', fontWeight: 800, fontSize: fs(totalsPx + 2.5), textAlign: 'left' }}>
                {formatCurrency(invoice.totalAmount, config.currency)}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 14px', borderBottom: '1px solid #E2E8F0', backgroundColor: meta.surfaceTint }}>
              <span style={{ color: '#0F766E', fontWeight: 700, fontSize: fs(Math.max(9, totalsPx - 1)) }}>المدفوع</span>
              <span style={{ fontFamily: 'IBM Plex Mono, monospace', color: '#0F766E', fontWeight: 700, fontSize: fs(Math.max(9, totalsPx - 1)) }}>
                {formatCurrency(invoice.paidAmount, config.currency)}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 14px', backgroundColor: meta.surfaceTint }}>
              <span style={{ color: invoice.remainingAmount > 0 ? '#BE123C' : '#475569', fontWeight: 700, fontSize: fs(Math.max(9, totalsPx - 1)) }}>المتبقي</span>
              <span style={{ fontFamily: 'IBM Plex Mono, monospace', color: invoice.remainingAmount > 0 ? '#BE123C' : '#475569', fontWeight: 700, fontSize: fs(Math.max(9, totalsPx - 1)) }}>
                {formatCurrency(invoice.remainingAmount, config.currency)}
              </span>
            </div>
          </div>
        </div>
      );
    };

    // ---- Authentication (Signature + Official Stamp + Receipt) & Footer ----
    const renderFooter = () => (
      <div style={{ marginTop: 'auto', paddingTop: '28px' }}>
        {(design.showSignature || design.showStamp) && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr auto 1fr',
              alignItems: 'center',
              gap: '16px',
              padding: '16px 18px',
              borderRadius: tpl === 'obsidian-editorial' ? '0' : '10px',
              backgroundColor: tpl === 'obsidian-editorial' ? 'transparent' : hexToRgba(meta.surfaceTint, 0.7),
              borderTop: `1px solid ${hexToRgba(primary, 0.14)}`,
              borderRight: tpl === 'obsidian-editorial' ? 'none' : `1px solid ${hexToRgba(primary, 0.1)}`,
              borderBottom: `1px solid ${hexToRgba(primary, 0.14)}`,
              borderLeft: tpl === 'obsidian-editorial' ? 'none' : `1px solid ${hexToRgba(primary, 0.1)}`,
            }}
          >
            {design.showSignature ? (
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: fs(footerPx), fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  توقيع المسؤول المعتمد
                </div>
                <div
                  style={{
                    height: '62px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderBottom: `1.5px solid ${accent}`,
                    marginBottom: '6px',
                  }}
                >
                  {branding.signatureDataUrl ? (
                    <img
                      src={branding.signatureDataUrl}
                      alt="توقيع الشركة"
                      referrerPolicy="no-referrer"
                      style={{ maxHeight: '56px', maxWidth: '155px', objectFit: 'contain' }}
                    />
                  ) : (
                    <span style={{ fontSize: fs(footerPx), color: '#94A3B8' }}>توقيع غير مضاف</span>
                  )}
                </div>
                <div style={{ fontSize: fs(footerPx + 1), fontWeight: 800, color: primary }}>
                  {config.signerName || config.companyName}
                </div>
                <div style={{ fontSize: fs(Math.max(8, footerPx - 0.5)), color: '#64748B' }}>
                  {config.signerTitle || 'المدير العام'}
                </div>
              </div>
            ) : (
              <div />
            )}

            {design.showStamp ? (
              <div style={{ textAlign: 'center', padding: '0 10px' }}>
                <div style={{ fontSize: fs(Math.max(8, footerPx - 0.5)), fontWeight: 700, color: '#64748B', marginBottom: '2px' }}>
                  الختم الرسمي
                </div>
                <CompanyStamp
                  config={{ ...config, stampColor: config.stampColor || primary }}
                  branding={branding}
                  size={106}
                />
              </div>
            ) : (
              <div />
            )}

            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: fs(footerPx), fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                إقرار استلام العميل
              </div>
              <div style={{ height: '62px', borderBottom: '1px dashed #94A3B8', marginBottom: '6px' }} />
              <div style={{ fontSize: fs(footerPx + 0.5), fontWeight: 700, color: '#475569' }}>الاسم والتوقيع</div>
              <div style={{ fontSize: fs(Math.max(8, footerPx - 0.5)), color: '#94A3B8' }}>التاريخ: ____ / ____ / ______</div>
            </div>
          </div>
        )}

        {design.footerBankInfo && (
          <div
            style={{
              marginTop: '14px',
              padding: '9px 14px',
              borderRadius: '7px',
              backgroundColor: '#FFFFFF',
              borderTop: `1px solid ${hexToRgba(accent, 0.35)}`,
              borderRight: `4px solid ${accent}`,
              borderBottom: `1px solid ${hexToRgba(accent, 0.35)}`,
              borderLeft: `1px solid ${hexToRgba(accent, 0.35)}`,
              fontSize: fs(footerPx + 0.5),
              color: '#334155',
              lineHeight: 1.6,
            }}
          >
            <strong style={{ color: primary, marginLeft: '6px' }}>بيانات التحويل البنكي (IBAN):</strong>
            <span style={{ fontFamily: 'IBM Plex Mono, monospace' }}>{design.footerBankInfo}</span>
          </div>
        )}

        <div
          style={{
            marginTop: '14px',
            paddingTop: '10px',
            borderTop: `2px solid ${tpl === 'sand-signature' || tpl === 'royal-gold' ? accent : primary}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ fontSize: fs(footerPx + 0.5), fontWeight: 700, color: primary }}>
            {design.footerNote || 'شكراً لثقتكم وتعاملكم معنا'}
          </div>
          <div style={{ fontSize: fs(Math.max(8, footerPx - 0.5)), color: '#64748B', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            {config.phone && <span dir="ltr" style={{ fontFamily: 'IBM Plex Mono, monospace' }}>{config.phone}</span>}
            {config.email && <span dir="ltr" style={{ fontFamily: 'IBM Plex Mono, monospace' }}>{config.email}</span>}
            {design.footerWebsite && <span dir="ltr" style={{ fontFamily: 'IBM Plex Mono, monospace', color: accent, fontWeight: 700 }}>{design.footerWebsite}</span>}
            <span style={{ fontFamily: 'IBM Plex Mono, monospace', color: primary, fontWeight: 700 }}>{invoice.invoiceNumber}</span>
          </div>
        </div>
      </div>
    );

    // ---- Universal Custom Header Layouts (override template header when selected) ----
    const renderCustomHeader = () => {
      const contactLine = [
        config.city,
        config.phone,
        showHeaderTaxInfo && config.taxNumber ? `ض.ق: ${config.taxNumber}` : '',
        showHeaderTaxInfo && config.commercialReg ? `س.ت: ${config.commercialReg}` : '',
      ].filter(Boolean).join(' · ');

      const bgOverride = extras.headerBgMode;
      const customSurfaceIsDark = bgOverride === 'dark' || bgOverride === 'gradient' || (bgOverride === 'template' && headerLayout === 'banner');
      const resolveBannerBackground = (fallback: string) =>
        bgOverride === 'white'
          ? '#FFFFFF'
          : bgOverride === 'tinted'
            ? meta.surfaceTint
            : bgOverride === 'dark'
              ? primary
              : bgOverride === 'gradient'
                ? `linear-gradient(125deg, ${primary} 0%, ${accent} 100%)`
                : fallback;
      const logoFlexDir: React.CSSProperties['flexDirection'] =
        extras.logoPosition === 'left' ? 'row-reverse' : 'row';

      if (headerLayout === 'banner') {
        return (
          <div style={{ margin: '-40px -44px 0 -44px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ height: '6px', background: `linear-gradient(90deg, ${accent} 0%, ${meta.secondary} 50%, ${accent} 100%)` }} />
            <div
              style={{
                background: resolveBannerBackground(`linear-gradient(130deg, ${primary} 0%, ${hexToRgba(primary, 0.92)} 65%, ${accent} 145%)`),
                color: customSurfaceIsDark ? '#FFFFFF' : primary,
                padding: `${headerPadY}px 44px`,
                display: 'flex',
                flexDirection: extras.logoPosition === 'center' ? 'column' : logoFlexDir,
                justifyContent: extras.logoPosition === 'center' ? 'center' : 'space-between',
                alignItems: 'center',
                textAlign: extras.logoPosition === 'center' ? 'center' : 'start',
                gap: '20px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: extras.logoPosition === 'center' ? 'column' : 'row', alignItems: 'center', gap: '16px' }}>
                {renderLogo('#FFFFFF', accent, 6)}
                <div>
                  {showHeaderTagline && config.tagline && (
                    <div style={{ fontSize: fs(Math.max(8, companyNamePx * 0.43)), color: customSurfaceIsDark ? meta.secondary : accent, fontWeight: 700, marginBottom: '3px' }}>
                      {config.tagline}
                    </div>
                  )}
                  <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 800, color: customSurfaceIsDark ? '#FFFFFF' : primary, lineHeight: 1.2 }}>
                    {config.companyName}
                  </h1>
                  {showHeaderContact && contactLine && (
                    <div style={{ fontSize: fs(Math.max(8, metaPx - 1)), color: customSurfaceIsDark ? '#CBD5E1' : '#64748B', marginTop: '5px' }}>{contactLine}</div>
                  )}
                </div>
              </div>
              <div
                style={{
                  textAlign: extras.logoPosition === 'center' ? 'center' : 'left',
                  padding: '12px 20px',
                  borderRight: `3px solid ${accent}`,
                  backgroundColor: customSurfaceIsDark ? 'rgba(255,255,255,0.08)' : hexToRgba(primary, 0.05),
                  borderRadius: '8px',
                  flexShrink: 0,
                }}
              >
                <div style={{ fontSize: fs(Math.max(8, docTitlePx * 0.48)), fontWeight: 700, color: customSurfaceIsDark ? meta.secondary : accent, fontFamily: 'IBM Plex Mono, monospace', letterSpacing: '0.1em' }}>
                  {docSubTitle}
                </div>
                <div style={{ fontSize: fs(docTitlePx), fontWeight: 800, color: customSurfaceIsDark ? '#FFFFFF' : primary, marginTop: '1px' }}>{docTitle}</div>
                <div style={{ fontSize: fs(Math.max(11, docTitlePx * 0.78)), fontWeight: 700, fontFamily: 'IBM Plex Mono, monospace', direction: 'ltr', color: customSurfaceIsDark ? '#FFFFFF' : primary, marginTop: '3px' }}>
                  {invoice.invoiceNumber}
                </div>
              </div>
            </div>
            <div style={{ borderBottom: headerDividerBottom(accent, 3) }} />
          </div>
        );
      }

      if (headerLayout === 'split') {
        return (
          <div
            style={{
              margin: '-40px -44px 0 -44px',
              display: 'grid',
              gridTemplateColumns: '1.35fr 0.95fr',
              borderBottom: headerDividerBottom(accent, 4),
              backgroundColor: bgOverride === 'tinted' ? meta.surfaceTint : '#FFFFFF',
            }}
          >
            <div style={{ padding: `${headerPadY}px 44px`, display: 'flex', alignItems: 'center', gap: '16px' }}>
              {renderLogo(meta.surfaceTint, hexToRgba(accent, 0.45), 6)}
              <div>
                <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 800, color: primary, lineHeight: 1.2 }}>
                  {config.companyName}
                </h1>
                {showHeaderTagline && config.tagline && (
                  <div style={{ fontSize: fs(Math.max(8.5, companyNamePx * 0.48)), color: accent, fontWeight: 600, marginTop: '3px' }}>
                    {config.tagline}
                  </div>
                )}
                {showHeaderContact && contactLine && (
                  <div style={{ fontSize: fs(Math.max(8, metaPx - 1)), color: '#64748B', marginTop: '5px' }}>{contactLine}</div>
                )}
              </div>
            </div>
            <div
              style={{
                background: `linear-gradient(135deg, ${primary} 0%, ${accent} 100%)`,
                color: '#FFFFFF',
                padding: `${headerPadY}px 36px`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'flex-end',
                textAlign: 'left',
              }}
            >
              <div style={{ fontSize: fs(Math.max(8, docTitlePx * 0.48)), fontFamily: 'IBM Plex Mono, monospace', letterSpacing: '0.12em', opacity: 0.85, fontWeight: 700 }}>
                {docSubTitle}
              </div>
              <div style={{ fontSize: fs(docTitlePx), fontWeight: 800, marginTop: '2px' }}>{docTitle}</div>
              <div style={{ fontSize: fs(Math.max(11, docTitlePx * 0.78)), fontWeight: 700, fontFamily: 'IBM Plex Mono, monospace', direction: 'ltr', marginTop: '4px' }}>
                {invoice.invoiceNumber}
              </div>
            </div>
          </div>
        );
      }

      if (headerLayout === 'centered') {
        return (
          <div
            style={{
              margin: '-40px -44px 0 -44px',
              background: resolveBannerBackground(meta.surfaceTint),
              padding: `${headerPadY}px 44px ${Math.max(16, headerPadY - 6)}px`,
              borderBottom: headerDividerBottom(accent, 2.5),
              textAlign: 'center',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
              {renderLogo('#FFFFFF', accent, 7)}
            </div>
            <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 800, color: primary, lineHeight: 1.2 }}>
              {config.companyName}
            </h1>
            {showHeaderTagline && config.tagline && (
              <div style={{ fontSize: fs(Math.max(8.5, companyNamePx * 0.48)), color: '#64748B', marginTop: '4px' }}>
                {config.tagline}
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', margin: '12px auto 10px' }}>
              <span style={{ height: '1px', width: '90px', backgroundColor: hexToRgba(accent, 0.5) }} />
              <span style={{ width: '8px', height: '8px', transform: 'rotate(45deg)', backgroundColor: accent, display: 'inline-block' }} />
              <span style={{ height: '1px', width: '90px', backgroundColor: hexToRgba(accent, 0.5) }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '14px', fontSize: fs(docTitlePx * 0.8), color: primary, fontWeight: 800, flexWrap: 'wrap' }}>
              <span>{docTitle}</span>
              <span style={{ color: accent }}>◆</span>
              <span style={{ fontFamily: 'IBM Plex Mono, monospace', direction: 'ltr' }}>{invoice.invoiceNumber}</span>
              {showHeaderContact && showHeaderTaxInfo && config.taxNumber && (
                <>
                  <span style={{ color: accent }}>◆</span>
                  <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: fs(Math.max(8.5, metaPx - 0.5)) }}>ض.ق: {config.taxNumber}</span>
                </>
              )}
            </div>
          </div>
        );
      }

      if (headerLayout === 'minimal') {
        return (
          <div style={{ paddingBottom: `${Math.max(14, headerPadY - 8)}px`, borderBottom: headerDividerBottom(primary, 3) }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                {renderLogo('#FFFFFF', '#D4D4D8', 5)}
                <div>
                  <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 800, color: primary, lineHeight: 1.2 }}>
                    {config.companyName}
                  </h1>
                  {showHeaderTagline && config.tagline && (
                    <div style={{ fontSize: fs(Math.max(8.5, companyNamePx * 0.45)), color: '#52525B', marginTop: '3px' }}>
                      {config.tagline}
                    </div>
                  )}
                  {showHeaderContact && contactLine && (
                    <div style={{ fontSize: fs(Math.max(8, metaPx - 1)), color: '#71717A', marginTop: '3px' }}>{contactLine}</div>
                  )}
                </div>
              </div>
              <div style={{ textAlign: 'left', flexShrink: 0 }}>
                <div style={{ fontSize: fs(Math.max(8, docTitlePx * 0.45)), color: accent, fontFamily: 'IBM Plex Mono, monospace', fontWeight: 700, letterSpacing: '0.12em' }}>
                  {docSubTitle}
                </div>
                <div style={{ fontSize: fs(docTitlePx), fontWeight: 800, color: primary, lineHeight: 1.15 }}>{docTitle}</div>
                <div style={{ fontSize: fs(Math.max(11, docTitlePx * 0.72)), fontWeight: 700, fontFamily: 'IBM Plex Mono, monospace', direction: 'ltr', color: primary, marginTop: '4px' }}>
                  NO. {invoice.invoiceNumber}
                </div>
              </div>
            </div>
          </div>
        );
      }

      // headerLayout === 'card'
      return (
        <div
          style={{
            padding: `${Math.max(16, headerPadY - 6)}px 24px`,
            borderRadius: '14px',
            background: resolveBannerBackground(meta.surfaceTint),
            backgroundImage: bgOverride === 'template' ? `radial-gradient(${hexToRgba(accent, 0.14)} 1px, transparent 1px)` : undefined,
            backgroundSize: '14px 14px',
            ...boxBorders(hexToRgba(accent, 0.28), 1),
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            {renderLogo('#FFFFFF', '#E2E8F0', 5)}
            <div>
              <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 800, color: primary, lineHeight: 1.2 }}>
                {config.companyName}
              </h1>
              {showHeaderTagline && config.tagline && (
                <div style={{ fontSize: fs(Math.max(8.5, companyNamePx * 0.46)), color: '#475569', marginTop: '3px' }}>
                  {config.tagline}
                </div>
              )}
              {showHeaderContact && contactLine && (
                <div style={{ fontSize: fs(Math.max(8, metaPx - 1)), color: accent, fontWeight: 700, marginTop: '4px' }}>
                  {contactLine}
                </div>
              )}
            </div>
          </div>
          <div
            style={{
              textAlign: 'left',
              backgroundColor: primary,
              color: '#FFFFFF',
              padding: '13px 20px',
              borderRadius: '10px',
              borderRight: `4px solid ${accent}`,
              flexShrink: 0,
            }}
          >
            <div style={{ fontSize: fs(Math.max(8, docTitlePx * 0.46)), color: meta.secondary, fontFamily: 'IBM Plex Mono, monospace', letterSpacing: '0.1em', fontWeight: 700 }}>
              {docSubTitle}
            </div>
            <div style={{ fontSize: fs(docTitlePx), fontWeight: 800, marginTop: '1px' }}>{docTitle}</div>
            <div style={{ fontSize: fs(Math.max(11, docTitlePx * 0.78)), fontWeight: 800, fontFamily: 'IBM Plex Mono, monospace', direction: 'ltr', marginTop: '3px' }}>
              {invoice.invoiceNumber}
            </div>
          </div>
        </div>
      );
    };

    // ---- 12 Distinct Signature Template Headers (all respect user sizing, logo, header & visibility controls!) ----
    const renderHeader = () => {
      if (headerLayout !== 'template') return renderCustomHeader();

      // Apply optional headerBgMode wrapper style when user overrides background on a template
      const bgMode = extras.headerBgMode;
      const forceDarkText = bgMode === 'white' || bgMode === 'tinted';
      const forceLightText = bgMode === 'dark' || bgMode === 'gradient';
      const headerCustomBg =
        bgMode === 'white'
          ? '#FFFFFF'
          : bgMode === 'tinted'
            ? meta.surfaceTint
            : bgMode === 'dark'
              ? primary
              : bgMode === 'gradient'
                ? `linear-gradient(125deg, ${primary} 0%, ${accent} 100%)`
                : null;
      const divBottom = (fallbackColor: string, fallbackW = 2) => headerDividerBottom(fallbackColor, fallbackW);
      const logoFlexDir: React.CSSProperties['flexDirection'] =
        extras.logoPosition === 'left' ? 'row-reverse' : 'row';

      // When user explicitly picks a non-template headerBgMode or center logoPosition, render a crisp adaptive header
      if (headerCustomBg || extras.logoPosition === 'center' || extras.logoPosition === 'left') {
        const isDark = forceLightText || (bgMode === 'template' && ['royal-gold', 'cobalt-corporate', 'crimson-prestige', 'teal-horizon', 'forest-heritage'].includes(tpl));
        const textMain = forceDarkText ? primary : isDark ? '#FFFFFF' : primary;
        const textSub = forceDarkText ? '#64748B' : isDark ? 'rgba(255,255,255,0.78)' : '#64748B';
        const badgeBg = isDark && !forceDarkText ? 'rgba(255,255,255,0.1)' : hexToRgba(primary, 0.05);
        const contactLine = [
          config.city,
          config.phone,
          showHeaderTaxInfo && config.taxNumber ? `ض.ق: ${config.taxNumber}` : '',
          showHeaderTaxInfo && config.commercialReg ? `س.ت: ${config.commercialReg}` : '',
        ].filter(Boolean).join(' · ');

        return (
          <div style={{ margin: '-40px -44px 0 -44px', overflow: 'hidden' }}>
            <div style={{ height: '5px', background: `linear-gradient(90deg, ${accent} 0%, ${meta.secondary} 50%, ${accent} 100%)` }} />
            <div
              style={{
                background: headerCustomBg || (isDark ? `linear-gradient(130deg, ${primary} 0%, ${accent} 145%)` : meta.surfaceTint),
                color: textMain,
                padding: `${headerPadY}px 44px`,
                borderBottom: divBottom(accent, 3),
                display: 'flex',
                flexDirection: extras.logoPosition === 'center' ? 'column' : logoFlexDir,
                justifyContent: extras.logoPosition === 'center' ? 'center' : 'space-between',
                alignItems: 'center',
                textAlign: extras.logoPosition === 'center' ? 'center' : 'start',
                gap: '18px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: extras.logoPosition === 'center' ? 'column' : 'row', alignItems: 'center', gap: '15px' }}>
                {renderLogo('#FFFFFF', accent, 6)}
                <div>
                  {showHeaderTagline && config.tagline && (
                    <div style={{ fontSize: fs(Math.max(8, companyNamePx * 0.43)), color: isDark && !forceDarkText ? meta.secondary : accent, fontWeight: 700, marginBottom: '2px' }}>
                      {config.tagline}
                    </div>
                  )}
                  <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 800, color: textMain, lineHeight: 1.2 }}>
                    {config.companyName}
                  </h1>
                  {showHeaderContact && contactLine && (
                    <div style={{ fontSize: fs(Math.max(8, metaPx - 1)), color: textSub, marginTop: '4px' }}>
                      {contactLine}
                    </div>
                  )}
                </div>
              </div>
              <div
                style={{
                  textAlign: extras.logoPosition === 'center' ? 'center' : 'left',
                  padding: '11px 18px',
                  borderRight: `3px solid ${accent}`,
                  backgroundColor: badgeBg,
                  borderRadius: '8px',
                  flexShrink: 0,
                }}
              >
                <div style={{ fontSize: fs(Math.max(8, docTitlePx * 0.46)), fontWeight: 700, color: isDark && !forceDarkText ? meta.secondary : accent, fontFamily: 'IBM Plex Mono, monospace', letterSpacing: '0.1em' }}>
                  {docSubTitle}
                </div>
                <div style={{ fontSize: fs(docTitlePx), fontWeight: 800, color: textMain }}>{docTitle}</div>
                <div style={{ fontSize: fs(Math.max(11, docTitlePx * 0.78)), fontWeight: 700, fontFamily: 'IBM Plex Mono, monospace', direction: 'ltr', color: textMain, marginTop: '2px' }}>
                  {invoice.invoiceNumber}
                </div>
              </div>
            </div>
          </div>
        );
      }

      // 1. ROYAL GOLD
      if (tpl === 'royal-gold') {
        return (
          <div style={{ margin: '-40px -44px 0 -44px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ height: '8px', background: `linear-gradient(90deg, ${accent} 0%, #F0D9A3 50%, ${accent} 100%)` }} />
            <div
              style={{
                background: `linear-gradient(135deg, ${primary} 0%, #16233D 100%)`,
                color: '#FFFFFF',
                padding: `${headerPadY}px 44px`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '24px',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <svg aria-hidden="true" viewBox="0 0 320 140" style={{ position: 'absolute', left: 0, top: 0, width: '320px', height: '140px', opacity: 0.14, pointerEvents: 'none' }}>
                <polygon points="0,0 190,0 60,140 0,140" fill={accent} />
                <line x1="210" y1="0" x2="80" y2="140" stroke="#F0D9A3" strokeWidth="2" />
                <line x1="230" y1="0" x2="100" y2="140" stroke={accent} strokeWidth="1" />
              </svg>

              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', position: 'relative', zIndex: 1 }}>
                {renderLogo('#FFFFFF', accent, 6)}
                <div>
                  {showHeaderTagline && (
                    <div style={{ fontSize: fs(Math.max(8, companyNamePx * 0.41)), color: '#E6C98F', fontWeight: 700, letterSpacing: '0.12em', fontFamily: 'IBM Plex Mono, monospace', marginBottom: '3px' }}>
                      {config.tagline || 'OFFICIAL COMMERCIAL DOCUMENT'}
                    </div>
                  )}
                  <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}>
                    {config.companyName}
                  </h1>
                  {showHeaderContact && (config.city || config.phone) && (
                    <div style={{ fontSize: fs(Math.max(8, metaPx - 1)), color: '#CBD5E1', marginTop: '6px' }}>
                      {[config.city, config.phone].filter(Boolean).join(' · ')}
                    </div>
                  )}
                </div>
              </div>

              <div
                style={{
                  textAlign: 'left',
                  padding: '12px 20px',
                  borderRight: `3px solid ${accent}`,
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  borderRadius: '6px',
                  position: 'relative',
                  zIndex: 1,
                  flexShrink: 0,
                }}
              >
                <div style={{ fontSize: fs(Math.max(8, docTitlePx * 0.5)), fontWeight: 700, color: '#E6C98F', letterSpacing: '0.1em', fontFamily: 'IBM Plex Mono, monospace' }}>
                  {docSubTitle}
                </div>
                <div style={{ fontSize: fs(docTitlePx), fontWeight: 800, color: '#FFFFFF', marginTop: '1px' }}>{docTitle}</div>
                <div style={{ fontSize: fs(Math.max(11, docTitlePx * 0.82)), fontWeight: 700, fontFamily: 'IBM Plex Mono, monospace', color: '#F0D9A3', direction: 'ltr', marginTop: '4px' }}>
                  {invoice.invoiceNumber}
                </div>
              </div>
            </div>
            <div style={{ height: '3px', background: `linear-gradient(90deg, ${accent} 0%, #F0D9A3 50%, ${accent} 100%)` }} />
          </div>
        );
      }

      // 2. EMERALD SPLIT
      if (tpl === 'emerald-split') {
        return (
          <div
            style={{
              margin: '-40px -44px 0 -44px',
              display: 'grid',
              gridTemplateColumns: '1.35fr 0.95fr',
              borderBottom: `4px solid ${accent}`,
              overflow: 'hidden',
              backgroundColor: '#FFFFFF',
            }}
          >
            <div style={{ padding: `${headerPadY}px 44px`, display: 'flex', alignItems: 'center', gap: '16px' }}>
              {renderLogo(meta.surfaceTint, hexToRgba(accent, 0.45), 6)}
              <div>
                <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 800, color: primary, lineHeight: 1.25 }}>
                  {config.companyName}
                </h1>
                {showHeaderTagline && config.tagline && (
                  <div style={{ fontSize: fs(Math.max(8.5, companyNamePx * 0.48)), color: accent, fontWeight: 600, marginTop: '2px' }}>{config.tagline}</div>
                )}
                {showHeaderContact && (config.address || config.city || config.phone) && (
                  <div style={{ fontSize: fs(Math.max(8, metaPx - 1)), color: '#64748B', marginTop: '5px' }}>
                    {[config.address, config.city, config.phone].filter(Boolean).join(' · ')}
                  </div>
                )}
              </div>
            </div>
            <div
              style={{
                background: `linear-gradient(135deg, ${primary} 0%, ${accent} 100%)`,
                color: '#FFFFFF',
                padding: `${headerPadY}px 36px`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'flex-end',
                textAlign: 'left',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <svg aria-hidden="true" viewBox="0 0 180 120" style={{ position: 'absolute', left: -10, bottom: -10, width: '160px', height: '110px', opacity: 0.14 }}>
                <circle cx="50" cy="70" r="60" fill="#FFFFFF" />
                <circle cx="110" cy="110" r="40" fill="#FFFFFF" />
              </svg>
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ fontSize: fs(Math.max(8, docTitlePx * 0.48)), fontFamily: 'IBM Plex Mono, monospace', letterSpacing: '0.12em', color: '#D1FAE5', fontWeight: 700 }}>
                  {docSubTitle}
                </div>
                <div style={{ fontSize: fs(docTitlePx), fontWeight: 800, marginTop: '2px' }}>{docTitle}</div>
                <div style={{ fontSize: fs(Math.max(11, docTitlePx * 0.8)), fontWeight: 700, fontFamily: 'IBM Plex Mono, monospace', direction: 'ltr', color: '#FFFFFF', marginTop: '4px' }}>
                  {invoice.invoiceNumber}
                </div>
              </div>
            </div>
          </div>
        );
      }

      // 3. OBSIDIAN EDITORIAL
      if (tpl === 'obsidian-editorial') {
        return (
          <div style={{ paddingBottom: `${Math.max(14, headerPadY - 8)}px`, borderBottom: `3px solid ${primary}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: fs(Math.max(7.5, metaPx - 2)), color: '#64748B', fontFamily: 'IBM Plex Mono, monospace', letterSpacing: '0.14em', paddingBottom: '12px', borderBottom: `1px solid ${hexToRgba(primary, 0.18)}` }}>
              <span>{docSubTitle} — {invoice.invoiceNumber}</span>
              <span>ISSUE DATE: {invoice.issueDate}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '20px', paddingTop: `${Math.max(12, headerPadY - 10)}px` }}>
              <div>
                <div style={{ fontSize: fs(Math.max(docTitlePx, 24)), fontWeight: 800, color: primary, lineHeight: 1.05, letterSpacing: '-0.02em' }}>
                  {docTitle}
                </div>
                <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ display: 'inline-block', width: '36px', height: '3px', backgroundColor: accent }} />
                  <span style={{ fontSize: fs(Math.max(11, docTitlePx * 0.7)), fontWeight: 700, fontFamily: 'IBM Plex Mono, monospace', color: primary, direction: 'ltr' }}>
                    NO. {invoice.invoiceNumber}
                  </span>
                </div>
              </div>
              <div style={{ textAlign: 'left', display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div>
                  <div style={{ fontSize: fs(companyNamePx), fontWeight: 800, color: primary }}>{config.companyName}</div>
                  {showHeaderTagline && config.tagline && (
                    <div style={{ fontSize: fs(Math.max(8, companyNamePx * 0.48)), color: '#52525B', marginTop: '2px' }}>{config.tagline}</div>
                  )}
                  {showHeaderContact && (config.city || config.taxNumber) && (
                    <div style={{ fontSize: fs(Math.max(8, metaPx - 1.5)), color: '#71717A', marginTop: '3px' }}>
                      {[config.city, config.taxNumber ? `VAT ${config.taxNumber}` : ''].filter(Boolean).join(' · ')}
                    </div>
                  )}
                </div>
                {renderLogo('#FFFFFF', '#D4D4D8', 5)}
              </div>
            </div>
          </div>
        );
      }

      // 4. COBALT CORPORATE
      if (tpl === 'cobalt-corporate') {
        return (
          <div style={{ margin: '-40px -44px 0 -44px' }}>
            <div
              style={{
                background: `linear-gradient(120deg, ${primary} 0%, ${accent} 100%)`,
                color: '#FFFFFF',
                padding: `${headerPadY}px 44px`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <svg aria-hidden="true" viewBox="0 0 280 120" style={{ position: 'absolute', left: 0, top: 0, width: '280px', height: '120px', opacity: 0.12, pointerEvents: 'none' }}>
                <rect x="20" y="10" width="90" height="90" rx="14" transform="rotate(20 65 55)" fill="#FFFFFF" />
                <rect x="120" y="40" width="70" height="70" rx="10" transform="rotate(35 155 75)" fill="#93C5FD" />
              </svg>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px', position: 'relative', zIndex: 1 }}>
                {renderLogo('#FFFFFF', 'rgba(255,255,255,0.4)', 5)}
                <div>
                  <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 800, color: '#FFFFFF' }}>{config.companyName}</h1>
                  {showHeaderTagline && config.tagline && (
                    <div style={{ fontSize: fs(Math.max(8.5, companyNamePx * 0.48)), color: '#DBEAFE', marginTop: '2px' }}>{config.tagline}</div>
                  )}
                </div>
              </div>
              <div
                style={{
                  textAlign: 'left',
                  backgroundColor: 'rgba(255,255,255,0.14)',
                  ...boxBorders('rgba(255,255,255,0.32)', 1),
                  padding: '10px 18px',
                  borderRadius: '10px',
                  position: 'relative',
                  zIndex: 1,
                  flexShrink: 0,
                }}
              >
                <div style={{ fontSize: fs(Math.max(8, docTitlePx * 0.48)), color: '#DBEAFE', fontWeight: 700, fontFamily: 'IBM Plex Mono, monospace', letterSpacing: '0.1em' }}>
                  {docSubTitle}
                </div>
                <div style={{ fontSize: fs(docTitlePx), fontWeight: 800, color: '#FFFFFF' }}>{docTitle}</div>
                <div style={{ fontSize: fs(Math.max(11, docTitlePx * 0.82)), fontWeight: 700, fontFamily: 'IBM Plex Mono, monospace', direction: 'ltr', color: '#FFFFFF', marginTop: '2px' }}>
                  {invoice.invoiceNumber}
                </div>
              </div>
            </div>
            {showHeaderContact && (
              <div
                style={{
                  padding: '9px 44px',
                  backgroundColor: meta.surfaceTint,
                  borderBottom: `2px solid ${hexToRgba(accent, 0.25)}`,
                  fontSize: fs(Math.max(8, metaPx - 1)),
                  color: '#334155',
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <span>{[config.address, config.city].filter(Boolean).join('، ') || 'المقر الرئيسي للشركة'}</span>
                <span style={{ fontFamily: 'IBM Plex Mono, monospace' }}>
                  {[config.taxNumber ? `VAT: ${config.taxNumber}` : '', config.commercialReg ? `CR: ${config.commercialReg}` : ''].filter(Boolean).join('  |  ')}
                </span>
              </div>
            )}
          </div>
        );
      }

      // 5. SAND SIGNATURE
      if (tpl === 'sand-signature') {
        return (
          <div
            style={{
              margin: '-40px -44px 0 -44px',
              backgroundColor: meta.surfaceTint,
              padding: `${headerPadY}px 44px ${Math.max(16, headerPadY - 6)}px`,
              borderBottom: `2px solid ${accent}`,
              textAlign: 'center',
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '10px' }}>
              {renderLogo('#FFFFFF', accent, 7)}
            </div>
            <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 700, color: primary, lineHeight: 1.2 }}>
              {config.companyName}
            </h1>
            {showHeaderTagline && config.tagline && (
              <div style={{ fontSize: fs(Math.max(8.5, companyNamePx * 0.45)), color: '#78716C', marginTop: '3px' }}>{config.tagline}</div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', margin: '12px auto 10px' }}>
              <span style={{ height: '1px', width: '90px', backgroundColor: hexToRgba(accent, 0.5) }} />
              <span style={{ width: '8px', height: '8px', transform: 'rotate(45deg)', backgroundColor: accent, display: 'inline-block' }} />
              <span style={{ height: '1px', width: '90px', backgroundColor: hexToRgba(accent, 0.5) }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '16px', fontSize: fs(docTitlePx * 0.8), color: primary, fontWeight: 700, flexWrap: 'wrap' }}>
              <span>{docTitle}</span>
              <span style={{ color: accent }}>◆</span>
              <span style={{ fontFamily: 'IBM Plex Mono, monospace', direction: 'ltr' }}>{invoice.invoiceNumber}</span>
              {showHeaderContact && config.taxNumber && (
                <>
                  <span style={{ color: accent }}>◆</span>
                  <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: fs(Math.max(8, metaPx - 0.5)) }}>ض.ق: {config.taxNumber}</span>
                </>
              )}
            </div>
          </div>
        );
      }

      // 7. CRIMSON PRESTIGE
      if (tpl === 'crimson-prestige') {
        return (
          <div style={{ margin: '-40px -44px 0 -44px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ height: '6px', background: `linear-gradient(90deg, ${accent} 0%, ${meta.secondary} 50%, ${accent} 100%)` }} />
            <div
              style={{
                background: `linear-gradient(135deg, ${primary} 0%, #6D0F2B 100%)`,
                color: '#FFFFFF',
                padding: `${headerPadY}px 44px`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '24px',
                borderBottom: divBottom(accent, 3),
                position: 'relative',
              }}
            >
              <svg aria-hidden="true" viewBox="0 0 260 120" style={{ position: 'absolute', left: 0, top: 0, width: '260px', height: '120px', opacity: 0.14, pointerEvents: 'none' }}>
                <circle cx="40" cy="60" r="80" fill="none" stroke={meta.secondary} strokeWidth="2" />
                <circle cx="40" cy="60" r="56" fill="none" stroke={accent} strokeWidth="1" />
                <polygon points="0,0 130,0 0,120" fill={accent} opacity="0.28" />
              </svg>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', position: 'relative', zIndex: 1 }}>
                {renderLogo('#FFFFFF', meta.secondary, 6)}
                <div>
                  {showHeaderTagline && config.tagline && (
                    <div style={{ fontSize: fs(Math.max(8, companyNamePx * 0.43)), color: meta.secondary, fontWeight: 700, marginBottom: '3px' }}>
                      {config.tagline}
                    </div>
                  )}
                  <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}>
                    {config.companyName}
                  </h1>
                  {showHeaderContact && (config.city || config.phone || (showHeaderTaxInfo && config.taxNumber)) && (
                    <div style={{ fontSize: fs(Math.max(8, metaPx - 1)), color: '#FDE8EA', marginTop: '5px' }}>
                      {[config.city, config.phone, showHeaderTaxInfo && config.taxNumber ? `ض.ق: ${config.taxNumber}` : ''].filter(Boolean).join(' · ')}
                    </div>
                  )}
                </div>
              </div>
              <div style={{ textAlign: 'left', padding: '12px 20px', borderTop: `1px solid ${hexToRgba(meta.secondary, 0.5)}`, borderBottom: `1px solid ${hexToRgba(meta.secondary, 0.5)}`, borderLeft: `1px solid ${hexToRgba(meta.secondary, 0.5)}`, borderRight: `4px solid ${accent}`, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: '6px', flexShrink: 0, position: 'relative', zIndex: 1 }}>
                <div style={{ fontSize: fs(Math.max(8, docTitlePx * 0.46)), fontFamily: 'IBM Plex Mono, monospace', color: meta.secondary, letterSpacing: '0.12em', fontWeight: 700 }}>
                  {docSubTitle}
                </div>
                <div style={{ fontSize: fs(docTitlePx), fontWeight: 800, color: '#FFFFFF', marginTop: '2px' }}>{docTitle}</div>
                <div style={{ fontSize: fs(Math.max(11, docTitlePx * 0.8)), fontFamily: 'IBM Plex Mono, monospace', direction: 'ltr', color: meta.secondary, fontWeight: 700, marginTop: '3px' }}>
                  {invoice.invoiceNumber}
                </div>
              </div>
            </div>
          </div>
        );
      }

      // 8. TEAL HORIZON
      if (tpl === 'teal-horizon') {
        return (
          <div style={{ margin: '-40px -44px 0 -44px', overflow: 'hidden', backgroundColor: '#FFFFFF', borderBottom: divBottom(accent, 3) }}>
            <div
              style={{
                background: `linear-gradient(120deg, ${primary} 0%, ${accent} 100%)`,
                padding: `${headerPadY}px 44px`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '22px',
                position: 'relative',
              }}
            >
              <svg aria-hidden="true" viewBox="0 0 360 120" style={{ position: 'absolute', left: 0, bottom: 0, width: '360px', height: '120px', opacity: 0.14, pointerEvents: 'none' }}>
                <path d="M0,120 L160,0 L360,0 L210,120 Z" fill="#FFFFFF" />
              </svg>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px', position: 'relative', zIndex: 1 }}>
                {renderLogo('#FFFFFF', 'rgba(255,255,255,0.55)', 6)}
                <div>
                  <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}>
                    {config.companyName}
                  </h1>
                  {showHeaderTagline && config.tagline && (
                    <div style={{ fontSize: fs(Math.max(8.5, companyNamePx * 0.46)), color: '#CCFBF1', marginTop: '3px' }}>
                      {config.tagline}
                    </div>
                  )}
                  {showHeaderContact && (config.city || config.phone) && (
                    <div style={{ fontSize: fs(Math.max(8, metaPx - 1)), color: 'rgba(255,255,255,0.85)', marginTop: '4px' }}>
                      {[config.city, config.phone].filter(Boolean).join(' · ')}
                    </div>
                  )}
                </div>
              </div>
              <div style={{ textAlign: 'left', backgroundColor: '#FFFFFF', color: primary, padding: '12px 20px', borderRadius: '10px', flexShrink: 0, boxShadow: '0 6px 18px rgba(15, 61, 70, 0.2)', position: 'relative', zIndex: 1 }}>
                <div style={{ fontSize: fs(Math.max(8, docTitlePx * 0.45)), color: accent, fontFamily: 'IBM Plex Mono, monospace', fontWeight: 700, letterSpacing: '0.1em' }}>
                  {docSubTitle}
                </div>
                <div style={{ fontSize: fs(docTitlePx), fontWeight: 800, color: primary }}>{docTitle}</div>
                <div style={{ fontSize: fs(Math.max(11, docTitlePx * 0.78)), fontFamily: 'IBM Plex Mono, monospace', direction: 'ltr', color: accent, fontWeight: 700, marginTop: '2px' }}>
                  {invoice.invoiceNumber}
                </div>
              </div>
            </div>
          </div>
        );
      }

      // 9. BRONZE ATELIER
      if (tpl === 'bronze-atelier') {
        return (
          <div style={{ padding: `${Math.max(14, headerPadY - 6)}px 22px`, backgroundColor: meta.surfaceTint, borderBottom: divBottom(accent, 2), position: 'relative' }}>
            <span aria-hidden="true" style={{ position: 'absolute', top: 0, right: 0, width: '26px', height: '26px', borderTop: `3px solid ${accent}`, borderRight: `3px solid ${accent}` }} />
            <span aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, width: '26px', height: '26px', borderTop: `3px solid ${accent}`, borderLeft: `3px solid ${accent}` }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                {renderLogo('#FFFFFF', accent, 6)}
                <div>
                  <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 700, color: primary, lineHeight: 1.2 }}>
                    {config.companyName}
                  </h1>
                  {showHeaderTagline && config.tagline && (
                    <div style={{ fontSize: fs(Math.max(8.5, companyNamePx * 0.45)), color: accent, marginTop: '3px' }}>
                      {config.tagline}
                    </div>
                  )}
                  {showHeaderContact && (config.city || config.phone || (showHeaderTaxInfo && config.taxNumber)) && (
                    <div style={{ fontSize: fs(Math.max(8, metaPx - 1)), color: '#6B5B4E', marginTop: '4px' }}>
                      {[config.city, config.phone, showHeaderTaxInfo && config.taxNumber ? `ض.ق: ${config.taxNumber}` : ''].filter(Boolean).join(' · ')}
                    </div>
                  )}
                </div>
              </div>
              <div style={{ textAlign: 'left', flexShrink: 0, borderRight: `1px solid ${hexToRgba(accent, 0.45)}`, paddingRight: '18px' }}>
                <div style={{ fontSize: fs(Math.max(8, docTitlePx * 0.46)), color: accent, fontFamily: 'IBM Plex Mono, monospace', fontWeight: 700, letterSpacing: '0.14em' }}>
                  {docSubTitle}
                </div>
                <div style={{ fontSize: fs(docTitlePx), fontWeight: 800, color: primary, marginTop: '2px' }}>{docTitle}</div>
                <div style={{ fontSize: fs(Math.max(11, docTitlePx * 0.78)), fontFamily: 'IBM Plex Mono, monospace', direction: 'ltr', color: primary, fontWeight: 700, marginTop: '3px' }}>
                  {invoice.invoiceNumber}
                </div>
              </div>
            </div>
          </div>
        );
      }

      // 10. INDIGO MINIMAL
      if (tpl === 'indigo-minimal') {
        return (
          <div style={{ paddingBottom: `${Math.max(14, headerPadY - 6)}px`, borderBottom: divBottom(primary, 2), display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', borderRight: `4px solid ${accent}`, paddingRight: '14px' }}>
              {renderLogo('#FFFFFF', hexToRgba(accent, 0.35), 5)}
              <div>
                <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 800, color: primary, lineHeight: 1.2 }}>
                  {config.companyName}
                </h1>
                {showHeaderTagline && config.tagline && (
                  <div style={{ fontSize: fs(Math.max(8.5, companyNamePx * 0.44)), color: '#64748B', marginTop: '3px' }}>
                    {config.tagline}
                  </div>
                )}
                {showHeaderContact && (config.city || config.phone || (showHeaderTaxInfo && config.taxNumber)) && (
                  <div style={{ fontSize: fs(Math.max(8, metaPx - 1)), color: accent, fontWeight: 600, marginTop: '4px' }}>
                    {[config.city, config.phone, showHeaderTaxInfo && config.taxNumber ? `VAT ${config.taxNumber}` : ''].filter(Boolean).join(' · ')}
                  </div>
                )}
              </div>
            </div>
            <div style={{ textAlign: 'left', flexShrink: 0 }}>
              <div style={{ fontSize: fs(Math.max(8, docTitlePx * 0.45)), color: accent, fontWeight: 700, fontFamily: 'IBM Plex Mono, monospace', letterSpacing: '0.16em' }}>
                {docSubTitle}
              </div>
              <div style={{ fontSize: fs(Math.max(18, docTitlePx + 2)), fontWeight: 800, color: primary, lineHeight: 1.1, marginTop: '2px' }}>
                {docTitle}
              </div>
              <div style={{ fontSize: fs(Math.max(13, docTitlePx * 0.9)), fontFamily: 'IBM Plex Mono, monospace', direction: 'ltr', color: accent, fontWeight: 800, marginTop: '4px' }}>
                #{invoice.invoiceNumber}
              </div>
            </div>
          </div>
        );
      }

      // 11. FOREST HERITAGE
      if (tpl === 'forest-heritage') {
        return (
          <div style={{ margin: '-40px -44px 0 -44px', overflow: 'hidden' }}>
            <div style={{ backgroundColor: primary, padding: `${headerPadY}px 44px`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '20px', borderBottom: divBottom(accent, 4) }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                {renderLogo('#FFFFFF', accent, 6)}
                <div>
                  <div style={{ fontSize: fs(Math.max(7.5, companyNamePx * 0.38)), color: meta.secondary, fontFamily: 'IBM Plex Mono, monospace', letterSpacing: '0.14em', fontWeight: 700, marginBottom: '2px' }}>
                    OFFICIAL LETTERHEAD
                  </div>
                  <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}>
                    {config.companyName}
                  </h1>
                  {showHeaderTagline && config.tagline && (
                    <div style={{ fontSize: fs(Math.max(8, companyNamePx * 0.44)), color: '#D1DFD8', marginTop: '3px' }}>
                      {config.tagline}
                    </div>
                  )}
                </div>
              </div>
              <div style={{ textAlign: 'left', flexShrink: 0, color: '#FFFFFF' }}>
                <div style={{ fontSize: fs(docTitlePx), fontWeight: 800 }}>{docTitle}</div>
                <div style={{ height: '2px', width: '100%', backgroundColor: accent, margin: '4px 0' }} />
                <div style={{ fontSize: fs(Math.max(11, docTitlePx * 0.78)), fontFamily: 'IBM Plex Mono, monospace', direction: 'ltr', color: meta.secondary, fontWeight: 700 }}>
                  {invoice.invoiceNumber}
                </div>
              </div>
            </div>
            {showHeaderContact && (config.address || config.city || config.phone || (showHeaderTaxInfo && config.taxNumber)) && (
              <div style={{ padding: '8px 44px', backgroundColor: meta.surfaceTint, borderBottom: `1px solid ${hexToRgba(accent, 0.35)}`, display: 'flex', justifyContent: 'space-between', fontSize: fs(Math.max(8, metaPx - 1)), color: primary, gap: '12px' }}>
                <span>{[config.address, config.city, config.phone].filter(Boolean).join(' · ')}</span>
                {showHeaderTaxInfo && (
                  <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontWeight: 600 }}>
                    {[config.taxNumber ? `VAT: ${config.taxNumber}` : '', config.commercialReg ? `CR: ${config.commercialReg}` : ''].filter(Boolean).join(' | ')}
                  </span>
                )}
              </div>
            )}
          </div>
        );
      }

      // 12. PEARL EXECUTIVE
      if (tpl === 'pearl-executive') {
        return (
          <div style={{ margin: '-40px -44px 0 -44px', backgroundColor: meta.surfaceTint, padding: `${headerPadY}px 44px`, borderBottom: divBottom(primary, 2), display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              {renderLogo('#FFFFFF', '#CBD5E1', 6)}
              <div>
                <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 800, color: primary, lineHeight: 1.2 }}>
                  {config.companyName}
                </h1>
                {showHeaderTagline && config.tagline && (
                  <div style={{ fontSize: fs(Math.max(8.5, companyNamePx * 0.45)), color: '#64748B', marginTop: '3px' }}>
                    {config.tagline}
                  </div>
                )}
                {showHeaderContact && (config.city || config.phone || (showHeaderTaxInfo && config.taxNumber)) && (
                  <div style={{ fontSize: fs(Math.max(8, metaPx - 1)), color: '#475569', marginTop: '4px' }}>
                    {[config.city, config.phone, showHeaderTaxInfo && config.taxNumber ? `ض.ق: ${config.taxNumber}` : ''].filter(Boolean).join(' · ')}
                  </div>
                )}
              </div>
            </div>
            <div style={{ textAlign: 'left', flexShrink: 0, padding: '10px 18px', backgroundColor: '#FFFFFF', borderRadius: '8px', ...boxBorders('#CBD5E1', 1) }}>
              <div style={{ fontSize: fs(Math.max(8, docTitlePx * 0.44)), fontFamily: 'IBM Plex Mono, monospace', color: accent, fontWeight: 700, letterSpacing: '0.1em' }}>
                {docSubTitle}
              </div>
              <div style={{ fontSize: fs(docTitlePx), fontWeight: 800, color: primary }}>{docTitle}</div>
              <div style={{ fontSize: fs(Math.max(11, docTitlePx * 0.78)), fontFamily: 'IBM Plex Mono, monospace', direction: 'ltr', color: primary, fontWeight: 700, marginTop: '2px' }}>
                {invoice.invoiceNumber}
              </div>
            </div>
          </div>
        );
      }

      // 6. SLATE TECH (fallback)
      return (
        <div
          style={{
            padding: `${Math.max(16, headerPadY - 6)}px 24px`,
            borderRadius: '14px',
            backgroundColor: meta.surfaceTint,
            backgroundImage: `radial-gradient(${hexToRgba(accent, 0.14)} 1px, transparent 1px)`,
            backgroundSize: '14px 14px',
            ...boxBorders(hexToRgba(accent, 0.25), 1),
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {renderLogo('#FFFFFF', '#E2E8F0', 5)}
            <div>
              <h1 style={{ margin: 0, fontSize: fs(companyNamePx), fontWeight: 800, color: primary, lineHeight: 1.2 }}>
                {config.companyName}
              </h1>
              {showHeaderTagline && (
                <div style={{ fontSize: fs(Math.max(8.5, companyNamePx * 0.5)), color: '#475569', marginTop: '3px' }}>
                  {config.tagline || [config.city, config.phone].filter(Boolean).join(' · ')}
                </div>
              )}
              {showHeaderContact && showHeaderTaxInfo && config.taxNumber && (
                <div style={{ fontSize: fs(Math.max(8, metaPx - 1.5)), color: accent, fontWeight: 700, fontFamily: 'IBM Plex Mono, monospace', marginTop: '3px' }}>
                  TAX ID: {config.taxNumber}
                </div>
              )}
            </div>
          </div>
          <div
            style={{
              textAlign: 'left',
              backgroundColor: primary,
              color: '#FFFFFF',
              padding: '13px 20px',
              borderRadius: '10px',
              borderRight: `4px solid ${accent}`,
              flexShrink: 0,
            }}
          >
            <div style={{ fontSize: fs(Math.max(8, docTitlePx * 0.48)), color: '#A5B4FC', fontFamily: 'IBM Plex Mono, monospace', letterSpacing: '0.12em', fontWeight: 700 }}>
              {docSubTitle}
            </div>
            <div style={{ fontSize: fs(docTitlePx), fontWeight: 800, marginTop: '1px' }}>{docTitle}</div>
            <div style={{ fontSize: fs(Math.max(11, docTitlePx * 0.85)), fontWeight: 800, fontFamily: 'IBM Plex Mono, monospace', direction: 'ltr', marginTop: '3px', color: '#FFFFFF' }}>
              {invoice.invoiceNumber}
            </div>
          </div>
        </div>
      );
    };

    const outerBorderColor =
      ['royal-gold', 'sand-signature', 'crimson-prestige', 'bronze-atelier', 'forest-heritage'].includes(tpl)
        ? hexToRgba(accent, 0.45)
        : '#CBD5E1';

    return (
      <div
        id={isPreview ? undefined : 'jaguar-print-area'}
        ref={ref}
        dir="rtl"
        style={{
          width: '794px',
          minWidth: '794px',
          minHeight: '1060px',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#FFFFFF',
          color: '#0F172A',
          fontFamily,
          padding: '40px 44px 32px',
          boxSizing: 'border-box',
          ...boxBorders(outerBorderColor, 1),
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {(tpl === 'emerald-split' || tpl === 'teal-horizon' || tpl === 'indigo-minimal') && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              width: '5px',
              background: `linear-gradient(180deg, ${primary} 0%, ${accent} 100%)`,
              pointerEvents: 'none',
            }}
          />
        )}

        {['royal-gold', 'sand-signature', 'crimson-prestige', 'forest-heritage'].includes(tpl) && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: '10px',
              ...boxBorders(hexToRgba(accent, 0.24), 1),
              pointerEvents: 'none',
            }}
          />
        )}

        {design.showWatermark && (
          <img
            src={logoSrc}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '340px',
              height: '340px',
              objectFit: 'contain',
              opacity: extras.watermarkOpacity / 100,
              pointerEvents: 'none',
            }}
          />
        )}

        <div style={{ position: 'relative', zIndex: 1, flex: 1, display: 'flex', flexDirection: 'column' }}>
          {renderHeader()}
          {renderMetaStrip(tpl === 'obsidian-editorial' || tpl === 'indigo-minimal' ? 'outline' : tpl === 'royal-gold' || tpl === 'crimson-prestige' ? 'dark-accent' : 'tint')}
          {renderPartiesGrid(
            tpl === 'obsidian-editorial' || tpl === 'indigo-minimal' || tpl === 'pearl-executive'
              ? 'minimal'
              : ['cobalt-corporate', 'slate-tech', 'teal-horizon', 'bronze-atelier'].includes(tpl)
                ? 'accented'
                : 'boxed'
          )}
          {renderItemsTable()}
          {renderTotalsAndNotes()}
          {renderFooter()}
        </div>
      </div>
    );
  }
);

InvoiceDocumentRenderer.displayName = 'InvoiceDocumentRenderer';

// ---- Live Scaled Preview Wrapper (Real Mini A4 Rendering) ----
interface ScaledInvoicePreviewProps {
  invoice: Invoice;
  config: CompanyConfig;
  branding: CompanyBranding;
  design: InvoiceDesignSettings;
  className?: string;
}

export function ScaledInvoicePreview({
  invoice,
  config,
  branding,
  design,
  className = '',
}: ScaledInvoicePreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.32);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(Math.min(1, w / 794));
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const scaledHeight = Math.round(1060 * scale);

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden bg-white select-none pointer-events-none ${className}`}
      style={{ height: `${scaledHeight}px` }}
    >
      <div
        style={{
          width: '794px',
          transform: `scale(${scale})`,
          transformOrigin: 'top right',
          position: 'absolute',
          top: 0,
          right: 0,
        }}
      >
        <InvoiceDocumentRenderer
          invoice={invoice}
          config={config}
          branding={branding}
          design={design}
          isPreview
        />
      </div>
    </div>
  );
}
