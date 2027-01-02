"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Bell, AlertTriangle, CheckCircle2, Info, CheckCheck } from "lucide-react";
import { useBookstore } from "@/components/providers/BookstoreProvider";
import { formatDateTime } from "@/lib/utils";

export function NotificationBell() {
  const {
    currentUser,
    isAuthenticated,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useBookstore();
  const [open, setOpen] = useState(false);

  const myNotifications = useMemo(() => {
    if (!isAuthenticated) return [];
    return notifications.filter(
      (n) =>
        n.targetRoles.includes(currentUser.role) &&
        (!n.targetUserId || n.targetUserId === currentUser.id)
    );
  }, [notifications, isAuthenticated, currentUser.role, currentUser.id]);

  const unreadCount = useMemo(
    () => myNotifications.filter((n) => !n.read).length,
    [myNotifications]
  );

  if (!isAuthenticated) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`Thông báo nghiệp vụ (${unreadCount} chưa đọc)`}
        className="relative inline-flex items-center justify-center rounded-full p-1.5 text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7]"
      >
        <Bell className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="tabular-nums absolute -right-1 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C9342C] px-1 text-[10px] font-semibold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Trung tâm thông báo"
          className="absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl border border-[#E5E5EA] bg-white shadow-xl z-50 overflow-hidden"
        >
          <div className="flex items-center justify-between border-b border-[#E5E5EA] px-4 py-3">
            <span className="text-xs font-semibold text-[#1D1D1F]">
              Thông báo & ngoại lệ ({unreadCount})
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0066CC] hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Đánh dấu đã đọc
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#F2F2F7]">
            {myNotifications.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#6E6E73]">
                Chưa có thông báo mới nào.
              </p>
            ) : (
              myNotifications.slice(0, 12).map((n) => (
                <Link
                  key={n.id}
                  href={n.href}
                  onClick={() => {
                    markNotificationRead(n.id);
                    setOpen(false);
                  }}
                  className={`flex items-start gap-3 px-4 py-3 text-xs transition-colors hover:bg-[#F5F5F7] ${
                    n.read ? "bg-white" : "bg-[#F8FBFF]"
                  }`}
                >
                  {n.severity === "danger" || n.severity === "warning" ? (
                    <AlertTriangle
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        n.severity === "danger" ? "text-[#C9342C]" : "text-[#B45309]"
                      }`}
                      aria-hidden="true"
                    />
                  ) : n.severity === "success" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1F7A4C]" aria-hidden="true" />
                  ) : (
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0066CC]" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className={`truncate font-semibold ${n.read ? "text-[#424245]" : "text-[#1D1D1F]"}`}>
                        {n.title}
                      </p>
                      {!n.read && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0066CC]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-0.5 leading-snug text-[#6E6E73]">{n.message}</p>
                    <p className="mt-1 text-[10px] text-[#8E8E93]">{formatDateTime(n.createdAt)}</p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
