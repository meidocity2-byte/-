import React, { useState } from 'react';
import { ShieldCheck, FileText, Package, TrendingUp, ArrowLeft } from 'lucide-react';
import { JAGUAR_AUTH_HERO_URL, JAGUAR_EMBLEM_URL } from '../lib/utils';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthScreenProps {
  onSignIn: () => Promise<void>;
  error: string;
}

export function AuthScreen({ onSignIn, error }: AuthScreenProps) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      await onSignIn();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#F6F7F9] grid lg:grid-cols-12 items-stretch">
      {/* Right Column (Sign In Card) */}
      <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-white border-e border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-lg border border-slate-200 bg-white overflow-hidden shrink-0 flex items-center justify-center">
            <img
              src={JAGUAR_EMBLEM_URL}
              alt="شعار JAGUAR"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain p-1"
            />
          </div>
          <div>
            <span className="font-display text-xl font-extrabold tracking-tight text-[#0F172A] block leading-none">
              JAGUAR
            </span>
            <span className="text-xs text-slate-500 mt-1 block">
              نظام إدارة الشركات والأعمال
            </span>
          </div>
        </div>

        <div className="my-12 max-w-md w-full mx-auto lg:mx-0">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] leading-tight mb-4">
            إدارة مالية ومخزنية متكاملة في مكان واحد
          </h1>
          <p className="text-[15px] text-slate-600 leading-relaxed mb-8">
            أصدر فواتير PDF عربية احترافية بشعار شركتك والختم والتوقيع الرسمي، وتابع المبيعات والمشتريات والمخازن والأرباح لحظة بلحظة مع حفظ سحابي آمن.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 pb-8 border-b border-slate-200">
            <div className="flex items-start gap-2.5">
              <FileText className="w-4 h-4 text-[#A87C44] shrink-0 mt-1" />
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">فواتير PDF عربية</p>
                <p className="text-xs text-slate-500 mt-0.5">مع الشعار والختم والتوقيع</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Package className="w-4 h-4 text-[#A87C44] shrink-0 mt-1" />
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">مخازن وجرد فوري</p>
                <p className="text-xs text-slate-500 mt-0.5">تنبيهات نقص المخزون</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <TrendingUp className="w-4 h-4 text-[#A87C44] shrink-0 mt-1" />
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">أرباح ومصروفات</p>
                <p className="text-xs text-slate-500 mt-0.5">لوحة إحصائيات واضحة</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#A87C44] shrink-0 mt-1" />
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">حفظ واسترجاع آمن</p>
                <p className="text-xs text-slate-500 mt-0.5">مزامنة سحابية ونسخ JSON</p>
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-[#BE123C]">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleClick}
            disabled={loading}
            className="w-full h-12 px-6 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium text-sm flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <span>جاري تسجيل الدخول...</span>
            ) : (
              <>
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#FFFFFF"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#E2E8F0"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#CBD5E1"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#F8FAFC"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>الدخول الآمن عبر حساب Google</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </>
            )}
          </button>

          <div className="mt-3">
            <PWAInstallButton variant="auth" />
          </div>

          <p className="text-xs text-slate-500 mt-4 leading-relaxed">
            بيانات شركتك معزولة بالكامل وخاصة بحسابك فقط، ولا يمكن لأي مستخدم آخر الاطلاع عليها.
          </p>
        </div>

        <div className="text-xs text-slate-400">
          JAGUAR Business Suite · تصميم متوافق مع الحاسوب وهواتف Android و iPhone
        </div>
      </div>

      {/* Left Column (Executive Architectural Visual) */}
      <div className="hidden lg:block lg:col-span-7 relative overflow-hidden bg-[#0F172A]">
        <img
          src={JAGUAR_AUTH_HERO_URL}
          alt="مقر شركة حديث يعكس نظام JAGUAR لإدارة الأعمال"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/25 to-transparent" />
        <div className="absolute bottom-12 start-12 end-12 text-white">
          <p className="text-sm text-[#E5C597] font-medium mb-2">
            وضوح مالي · دقة تشغيلية · تقارير جاهزة للطباعة
          </p>
          <h2 className="font-display text-3xl font-bold leading-snug max-w-xl">
            كل ما تحتاجه شركتك من المبيعات والمخازن وحتى الفاتورة المختومة بصيغة PDF.
          </h2>
        </div>
      </div>
    </div>
  );
}
