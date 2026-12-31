import React, { useState } from 'react';
import { Download, MoreVertical, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'compact' | 'auth';
}

export function PWAInstallButton({ variant = 'sidebar' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  // Keep mobile top bar uncluttered when native prompt / iOS shortcut isn't relevant
  if (variant === 'compact' && !isInstallable && !isIOS && !isAndroid) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleClick}
          aria-label="تثبيت التطبيق على الجوال"
          className="h-10 px-2.5 rounded-lg border border-amber-300/80 bg-amber-50 hover:bg-amber-100 text-[#8A622E] text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
        >
          <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
          تثبيت
        </button>
      ) : variant === 'auth' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full h-11 px-4 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#0F172A] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Smartphone className="w-4 h-4 text-[#A87C44] shrink-0" />
          <span>{isInstallable ? 'تثبيت تطبيق JAGUAR على جهازك' : 'كيف تثبّت التطبيق على الجوال'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full h-9 px-3 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-slate-200 hover:text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-[#E5C597] shrink-0" />
          <span>{isInstallable ? 'تثبيت التطبيق' : 'تثبيت على الجوال'}</span>
        </button>
      )}

      {showGuide && (
        <div
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-label="تثبيت تطبيق JAGUAR"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 text-right space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="JAGUAR"
                  className="w-12 h-12 rounded-xl border border-slate-200 object-contain bg-white shrink-0"
                />
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0F172A] leading-tight">
                    تثبيت تطبيق JAGUAR
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    يفتح بملء الشاشة بشعار JAGUAR كأي تطبيق مستقل
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="إغلاق نافذة التثبيت"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {(isIOS || !isAndroid) && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="text-sm font-bold text-[#0F172A]">
                    آيفون / آيباد (Safari)
                  </div>
                  <ol className="text-xs text-slate-600 space-y-1.5 leading-relaxed list-decimal list-inside">
                    <li>
                      اضغط زر <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A]">المشاركة <Share className="w-3.5 h-3.5" /></span> في شريط Safari.
                    </li>
                    <li>
                      مرّر للأسفل واختر <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A]">إضافة إلى الشاشة الرئيسية <PlusSquare className="w-3.5 h-3.5" /></span>.
                    </li>
                    <li>
                      اضغط <span className="font-semibold text-[#0F172A]">إضافة</span> في أعلى الشاشة.
                    </li>
                  </ol>
                </div>
              )}

              {(isAndroid || !isIOS) && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="text-sm font-bold text-[#0F172A]">
                    أندرويد (Chrome)
                  </div>
                  <ol className="text-xs text-slate-600 space-y-1.5 leading-relaxed list-decimal list-inside">
                    <li>
                      اضغط قائمة <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A]">المزيد <MoreVertical className="w-3.5 h-3.5" /></span> أعلى المتصفح.
                    </li>
                    <li>
                      اختر <span className="font-semibold text-[#0F172A]">تثبيت التطبيق</span> أو <span className="font-semibold text-[#0F172A]">الإضافة إلى الشاشة الرئيسية</span>.
                    </li>
                    <li>
                      أكّد التثبيت بالضغط على <span className="font-semibold text-[#0F172A]">تثبيت</span>.
                    </li>
                  </ol>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full h-11 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              حسناً
            </button>
          </div>
        </div>
      )}
    </>
  );
}
