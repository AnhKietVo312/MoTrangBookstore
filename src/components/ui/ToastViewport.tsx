"use client";

import React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { useBookstore } from "@/components/providers/BookstoreProvider";

export function ToastViewport() {
  const { toasts, dismissToast } = useBookstore();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="no-print fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-[#E5E5EA] bg-white/95 px-4 py-3 text-sm text-[#1D1D1F] shadow-lg backdrop-blur-md"
        >
          {t.type === "success" && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1F7A4C]" aria-hidden="true" />}
          {t.type === "error" && <AlertCircle className="h-4 w-4 shrink-0 text-[#C9342C]" aria-hidden="true" />}
          {t.type === "info" && <Info className="h-4 w-4 shrink-0 text-[#0066CC]" aria-hidden="true" />}
          <span className="flex-1 leading-snug">{t.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Đóng thông báo"
            className="rounded-full p-1 text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
