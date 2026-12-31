import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { formatCurrency, formatDateAr, INVOICE_STATUS_LABELS } from './utils';
import type { CompanyConfig, Invoice } from '../types';

async function prepareAndCapturePng(element: HTMLElement): Promise<{
  dataUrl: string;
  width: number;
  height: number;
}> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  const width = element.scrollWidth || element.offsetWidth || 794;
  const height = element.scrollHeight || element.offsetHeight || 1123;

  const dataUrl = await toPng(element, {
    quality: 1,
    pixelRatio: 2.3,
    backgroundColor: '#FFFFFF',
    cacheBust: true,
    width,
    height,
    style: {
      margin: '0',
      boxShadow: 'none',
      transform: 'none',
    },
  });

  return { dataUrl, width, height };
}

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(parts[1]);
  const arr = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    arr[i] = binary.charCodeAt(i);
  }
  return new Blob([arr], { type: mime });
}

function triggerDownloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function sanitizeFileName(raw: string, ext: string): string {
  const safe = raw.replace(/[^\w\u0600-\u06FF.-]+/g, '_');
  return safe.toLowerCase().endsWith(`.${ext}`) ? safe : `${safe}.${ext}`;
}

export async function exportElementToPngBlob(element: HTMLElement): Promise<Blob> {
  const { dataUrl } = await prepareAndCapturePng(element);
  return dataUrlToBlob(dataUrl);
}

export async function exportElementToPng(element: HTMLElement, filename: string): Promise<void> {
  const blob = await exportElementToPngBlob(element);
  triggerDownloadBlob(blob, sanitizeFileName(filename, 'png'));
}

export async function exportElementToPdfBlob(element: HTMLElement): Promise<Blob> {
  const { dataUrl, width, height } = await prepareAndCapturePng(element);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidthMm = 210;
  const pageHeightMm = 297;
  const marginMm = 4;
  const usableWidthMm = pageWidthMm - marginMm * 2;
  const usableHeightMm = pageHeightMm - marginMm * 2;
  const imgHeightMm = (height * usableWidthMm) / width;

  if (imgHeightMm <= usableHeightMm) {
    pdf.addImage(dataUrl, 'PNG', marginMm, marginMm, usableWidthMm, imgHeightMm, undefined, 'FAST');
  } else {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('فشل تجهيز صورة الفاتورة.'));
      img.src = dataUrl;
    });

    const pagePixelHeight = Math.floor((img.width * usableHeightMm) / usableWidthMm);
    let offsetY = 0;
    let pageIndex = 0;

    while (offsetY < img.height) {
      const sliceHeight = Math.min(pagePixelHeight, img.height - offsetY);
      const sliceCanvas = document.createElement('canvas');
      sliceCanvas.width = img.width;
      sliceCanvas.height = sliceHeight;
      const ctx = sliceCanvas.getContext('2d');
      if (!ctx) break;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
      ctx.drawImage(img, 0, offsetY, img.width, sliceHeight, 0, 0, img.width, sliceHeight);

      const sliceData = sliceCanvas.toDataURL('image/png');
      const sliceHeightMm = (sliceHeight * usableWidthMm) / img.width;

      if (pageIndex > 0) pdf.addPage();
      pdf.addImage(sliceData, 'PNG', marginMm, marginMm, usableWidthMm, sliceHeightMm, undefined, 'FAST');

      offsetY += sliceHeight;
      pageIndex += 1;
    }
  }

  return pdf.output('blob');
}

export async function exportElementToPdf(element: HTMLElement, filename: string): Promise<void> {
  const blob = await exportElementToPdfBlob(element);
  triggerDownloadBlob(blob, sanitizeFileName(filename, 'pdf'));
}

export function normalizeWhatsAppPhone(raw: string): string {
  const digits = (raw || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  // Common Arab local mobile prefixes (e.g. 05xxxxxxxx -> 9665xxxxxxxx, 01xxxxxxxxx -> 201xxxxxxxxx)
  if (digits.length === 10 && digits.startsWith('05')) return `966${digits.slice(1)}`;
  if (digits.length === 11 && digits.startsWith('01')) return `20${digits.slice(1)}`;
  return digits;
}

export function buildWhatsAppInvoiceMessage(invoice: Invoice, config: CompanyConfig): string {
  const typeLabel = invoice.type === 'sale' ? 'فاتورة مبيعات' : 'فاتورة مشتريات';
  const lines = [
    `*${config.companyName}*`,
    `${typeLabel} رقم: *${invoice.invoiceNumber}*`,
    `العميل/الجهة: ${invoice.contactName}`,
    `التاريخ: ${formatDateAr(invoice.issueDate)}`,
    `الحالة: ${INVOICE_STATUS_LABELS[invoice.status]}`,
    `——————————`,
    `الإجمالي النهائي: *${formatCurrency(invoice.totalAmount, config.currency)}*`,
    `المدفوع: ${formatCurrency(invoice.paidAmount, config.currency)}`,
  ];
  if (invoice.remainingAmount > 0) {
    lines.push(`المتبقي: *${formatCurrency(invoice.remainingAmount, config.currency)}*`);
  }
  lines.push(`——————————`);
  lines.push(config.footerNote || 'شكراً لتعاملكم معنا.');
  return lines.join('\n');
}

export function buildWhatsAppUrl(invoice: Invoice, config: CompanyConfig): string {
  const phone = normalizeWhatsAppPhone(invoice.contactPhone);
  const text = encodeURIComponent(buildWhatsAppInvoiceMessage(invoice, config));
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}

export interface WhatsAppShareResult {
  method: 'native' | 'desktop';
  copiedToClipboard: boolean;
  whatsappUrl: string;
}

/**
 * Directly shares the invoice as a real PDF or high-DPI PNG image to WhatsApp:
 * - On Android / mobile supporting Web Share API Level 2 with files: opens native share sheet directly with the file attached.
 * - On desktop browsers: downloads the file (and copies PNG to clipboard when mode === 'image') and provides the pre-filled WhatsApp chat link.
 */
export async function shareInvoiceToWhatsApp(
  mode: 'pdf' | 'image',
  element: HTMLElement,
  invoice: Invoice,
  config: CompanyConfig
): Promise<WhatsAppShareResult> {
  const message = buildWhatsAppInvoiceMessage(invoice, config);
  const whatsappUrl = buildWhatsAppUrl(invoice, config);
  const baseName = `${invoice.invoiceNumber}-${invoice.contactName}`;

  const blob =
    mode === 'pdf'
      ? await exportElementToPdfBlob(element)
      : await exportElementToPngBlob(element);

  const mime = mode === 'pdf' ? 'application/pdf' : 'image/png';
  const ext = mode === 'pdf' ? 'pdf' : 'png';
  const fileName = sanitizeFileName(baseName, ext);
  const file = new File([blob], fileName, { type: mime });

  // Try native file share first (best experience on Android phones!)
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: `${config.companyName} - ${invoice.invoiceNumber}`,
        text: message,
        files: [file],
      });
      return { method: 'native', copiedToClipboard: false, whatsappUrl };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw err;
      }
      // Fall through to download + wa.me link
    }
  }

  // Fallback for desktop / browsers without file-share support
  let copiedToClipboard = false;
  if (mode === 'image' && typeof navigator !== 'undefined' && navigator.clipboard && typeof ClipboardItem !== 'undefined') {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      copiedToClipboard = true;
    } catch {
      copiedToClipboard = false;
    }
  }

  triggerDownloadBlob(blob, fileName);

  // Open WhatsApp Web via anchor element to respect browser policies
  const anchor = document.createElement('a');
  anchor.href = whatsappUrl;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  return { method: 'desktop', copiedToClipboard, whatsappUrl };
}

export function printInvoiceSheet(): void {
  window.print();
}
