import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error';
  text: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 start-4 end-4 lg:start-auto lg:end-6 lg:max-w-sm z-50"
    >
      <div
        className={`flex items-start gap-3 p-4 rounded-xl border bg-white shadow-lg transition-all ${
          isSuccess
            ? 'border-teal-200 text-[#0F172A]'
            : 'border-rose-200 text-[#0F172A]'
        }`}
      >
        <div className={isSuccess ? 'text-[#0F766E] shrink-0 mt-0.5' : 'text-[#BE123C] shrink-0 mt-0.5'}>
          {isSuccess ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
        </div>
        <p className="text-sm font-medium leading-relaxed flex-1">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="إغلاق التنبيه"
          className="text-slate-400 hover:text-slate-700 p-1 -m-1 shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
