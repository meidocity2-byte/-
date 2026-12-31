import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      dir="rtl"
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-5 start-4 z-[60] flex items-center gap-2 rounded-lg bg-amber-600 text-white px-3.5 py-2 text-xs font-semibold shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>وضع عدم الاتصال — يتم استخدام النسخة المحفوظة مؤقتاً</span>
    </div>
  );
}
