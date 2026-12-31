import type { InvoiceStatus, PaymentMethod } from '../types';

export const JAGUAR_EMBLEM_URL = '/src/assets/images/jaguar_emblem_1798676311419.jpg';
export const JAGUAR_AUTH_HERO_URL = '/src/assets/images/jaguar_auth_hero_1798676312809.jpg';

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateSafeId(prefix = 'id'): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '');
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${cleanPrefix}-${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;
  }
  return `${cleanPrefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function formatCurrency(amount: number, currency = 'ر.س'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
  return `${formatted} ${currency}`;
}

export function formatNumber(value: number, maxDecimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: maxDecimals,
  }).format(safe);
}

export function formatDateAr(iso: string): string {
  if (!iso) return '—';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function clampString(value: string, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

export function toNonNegativeNumber(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100) / 100;
}

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  paid: 'مدفوعة',
  partial: 'مدفوعة جزئياً',
  unpaid: 'غير مدفوعة',
  draft: 'مسودة',
  cancelled: 'ملغاة',
};

export const INVOICE_STATUS_COLORS: Record<InvoiceStatus, string> = {
  paid: 'text-[#0F766E]',
  partial: 'text-[#B45309]',
  unpaid: 'text-[#BE123C]',
  draft: 'text-slate-500',
  cancelled: 'text-slate-400 line-through',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'نقداً',
  bank: 'تحويل بنكي',
  card: 'بطاقة',
  credit: 'آجل',
};

export const EXPENSE_CATEGORIES = [
  'رواتب وأجور',
  'إيجار ومرافق',
  'تسويق وإعلان',
  'شحن وتوصيل',
  'صيانة وتشغيل',
  'ضرائب ورسوم',
  'مستلزمات مكتبية',
  'مشتريات بضاعة',
  'مصروفات أخرى',
];

export const INCOME_CATEGORIES = [
  'مبيعات فواتير',
  'خدمات واستشارات',
  'تحصيل مديونيات',
  'إيرادات تشغيلية',
  'عوائد أخرى',
];

export const CURRENCIES = [
  { code: 'ر.س', label: 'ريال سعودي (ر.س)' },
  { code: 'ج.س', label: 'جنيه سوداني (ج.س)' },
  { code: 'ج.م', label: 'جنيه مصري (ج.م)' },
  { code: 'د.إ', label: 'درهم إماراتي (د.إ)' },
  { code: 'د.ك', label: 'دينار كويتي (د.ك)' },
  { code: 'د.أ', label: 'دينار أردني (د.أ)' },
  { code: 'ر.ق', label: 'ريال قطري (ر.ق)' },
  { code: 'د.ع', label: 'دينار عراقي (د.ع)' },
  { code: 'د.م', label: 'درهم مغربي (د.م)' },
  { code: 'USD', label: 'دولار أمريكي (USD)' },
  { code: 'EUR', label: 'يورو (EUR)' },
];

export async function compressImageFile(
  file: File,
  maxWidth = 420,
  maxHeight = 420,
  mimeType: 'image/png' | 'image/jpeg' = 'image/png',
  quality = 0.88
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذّر قراءة ملف الصورة.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('صيغة الصورة غير صالحة.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذّر معالجة الصورة.'));
          return;
        }
        if (mimeType === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        let result = canvas.toDataURL(mimeType, quality);
        if (result.length > 200000) {
          result = canvas.toDataURL('image/jpeg', 0.72);
        }
        if (result.length > 210000) {
          const smallCanvas = document.createElement('canvas');
          smallCanvas.width = Math.round(w * 0.65);
          smallCanvas.height = Math.round(h * 0.65);
          const sctx = smallCanvas.getContext('2d');
          if (sctx) {
            sctx.fillStyle = '#FFFFFF';
            sctx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
            sctx.drawImage(img, 0, 0, smallCanvas.width, smallCanvas.height);
            result = smallCanvas.toDataURL('image/jpeg', 0.65);
          }
        }
        resolve(result);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function exportCsvWithBom(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvBody = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\r\n');
  const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
