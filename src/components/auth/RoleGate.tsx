"use client";

import React from "react";
import Link from "next/link";
import { Lock, ShieldAlert, ArrowLeft } from "lucide-react";
import { useBookstore } from "@/components/providers/BookstoreProvider";
import { ROLE_LABELS } from "@/lib/domain";
import type { UserRole } from "@/types/bookstore";

export function getHomePathForRole(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "staff":
      return "/staff";
    case "shipper":
      return "/shipper";
    default:
      return "/";
  }
}

export function RoleGate({
  allowedRoles,
  currentPath,
  children,
}: {
  allowedRoles: UserRole[];
  currentPath: string;
  children: React.ReactNode;
}) {
  const { isAuthenticated, authLoading, currentUser } = useBookstore();

  if (authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-[#6E6E73]">
        Đang kiểm tra quyền truy cập...
      </div>
    );
  }

  // Not logged in: never render any protected role data or UI
  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-3xl border border-[#E5E5EA] bg-white p-10 shadow-sm">
          <Lock className="mx-auto h-10 w-10 text-[#1D1D1F]" strokeWidth={1.5} aria-hidden="true" />
          <h1 className="mt-4 text-xl font-semibold text-[#1D1D1F]">
            Yêu cầu đăng nhập
          </h1>
          <p className="mt-2 text-sm text-[#6E6E73]">
            Khu vực này chỉ dành cho{" "}
            <strong className="text-[#1D1D1F]">
              {allowedRoles.map((r) => ROLE_LABELS[r]).join(", ")}
            </strong>
            . Vui lòng đăng nhập bằng tài khoản được phân quyền.
          </p>
          <Link
            href={`/auth?redirect=${encodeURIComponent(currentPath)}`}
            className="mt-6 inline-flex rounded-full bg-[#1D1D1F] px-6 py-2.5 text-sm font-medium text-white hover:opacity-90"
          >
            Đăng nhập ngay
          </Link>
        </div>
      </div>
    );
  }

  // Logged in with wrong role: strict 403 block
  if (!allowedRoles.includes(currentUser.role)) {
    const homePath = getHomePathForRole(currentUser.role);
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-3xl border border-[#F6C8C5] bg-white p-10 shadow-sm">
          <ShieldAlert
            className="mx-auto h-10 w-10 text-[#C9342C]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <h1 className="mt-4 text-xl font-semibold text-[#1D1D1F]">
            403 — Không có quyền truy cập
          </h1>
          <p className="mt-2 text-sm text-[#6E6E73]">
            Tài khoản hiện tại của bạn có vai trò{" "}
            <strong className="text-[#1D1D1F]">{ROLE_LABELS[currentUser.role]}</strong>, không được phép truy cập khu vực dành cho{" "}
            <strong className="text-[#1D1D1F]">
              {allowedRoles.map((r) => ROLE_LABELS[r]).join(", ")}
            </strong>
            .
          </p>
          <Link
            href={homePath}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#1D1D1F] px-6 py-2.5 text-sm font-medium text-white hover:opacity-90"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Quay về khu vực của bạn
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
