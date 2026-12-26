"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  ShoppingBag,
  User,
  ShieldCheck,
  Briefcase,
  Truck,
  ChevronDown,
  Menu,
  X,
} from "lucide-react";
import { useBookstore } from "@/components/providers/BookstoreProvider";
import { ROLE_LABELS } from "@/lib/domain";
import type { UserRole } from "@/types/bookstore";
import { cn } from "@/lib/utils";

const ROLE_LINKS: { role: UserRole; href: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { role: "customer", href: "/account", icon: User },
  { role: "staff", href: "/staff", icon: Briefcase },
  { role: "shipper", href: "/shipper", icon: Truck },
  { role: "admin", href: "/admin", icon: ShieldCheck },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, cart, setCartOpen, switchRole, isSupabaseReady } = useBookstore();
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const totalItems = cart.reduce((sum, i) => sum + i.quantity, 0);

  const navLinks = [
    { href: "/", label: "Cửa hàng" },
    { href: "/account", label: "Tài khoản" },
    { href: "/staff", label: "Nhân viên" },
    { href: "/shipper", label: "Shipper" },
    { href: "/admin", label: "Quản trị" },
  ];

  const handleRoleSwitch = (role: UserRole, href: string) => {
    switchRole(role);
    setRoleMenuOpen(false);
    setMobileMenuOpen(false);
    router.push(href);
  };

  return (
    <header className="no-print sticky top-0 z-50 border-b border-[#E5E5EA]/80 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[52px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-[#1D1D1F] transition-opacity hover:opacity-80"
          >
            <BookOpen className="h-5 w-5 text-[#1D1D1F]" strokeWidth={1.8} aria-hidden="true" />
            <span className="font-serif text-lg font-semibold tracking-tight">Mở Trang</span>
          </Link>

          <nav aria-label="Điều hướng chính" className="hidden md:flex items-center gap-1">
            {navLinks.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors",
                    active
                      ? "bg-[#F5F5F7] text-[#1D1D1F]"
                      : "text-[#6E6E73] hover:text-[#1D1D1F]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={cn(
              "hidden lg:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium",
              isSupabaseReady
                ? "border-[#C5E6D3] bg-[#E9F5EE] text-[#1F7A4C]"
                : "border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]"
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                isSupabaseReady ? "bg-[#1F7A4C]" : "bg-[#B45309]"
              )}
              aria-hidden="true"
            />
            {isSupabaseReady ? "Supabase Live" : "Chế độ Demo"}
          </span>

          {/* Role Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setRoleMenuOpen((v) => !v)}
              aria-expanded={roleMenuOpen}
              aria-label="Chuyển đổi vai trò kiểm thử"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-1.5 text-[12px] font-medium text-[#1D1D1F] transition-colors hover:bg-[#EAEAEF]"
            >
              <span className="max-w-[110px] truncate">{ROLE_LABELS[currentUser.role]}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#6E6E73]" aria-hidden="true" />
            </button>

            {roleMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#E5E5EA] bg-white p-1.5 shadow-xl"
              >
                <div className="px-3 py-1.5 text-[11px] font-medium text-[#6E6E73]">
                  Chuyển nhanh vai trò RBAC
                </div>
                {ROLE_LINKS.map(({ role, href, icon: Icon }) => {
                  const selected = currentUser.role === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      role="menuitem"
                      onClick={() => handleRoleSwitch(role, href)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] transition-colors",
                        selected
                          ? "bg-[#EBF3FC] font-medium text-[#0055AD]"
                          : "text-[#1D1D1F] hover:bg-[#F5F5F7]"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="flex-1">{ROLE_LABELS[role]}</span>
                      {selected && <span className="text-[11px]">Đang dùng</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Mở giỏ hàng (${totalItems} sản phẩm)`}
            className="relative inline-flex items-center justify-center rounded-full p-2 text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7]"
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
            {totalItems > 0 && (
              <span className="tabular-nums absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1D1D1F] px-1 text-[10px] font-semibold text-white">
                {totalItems}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Mở menu điều hướng"
            className="inline-flex md:hidden items-center justify-center rounded-full p-2 text-[#1D1D1F] hover:bg-[#F5F5F7]"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav aria-label="Điều hướng di động" className="border-t border-[#E5E5EA] bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "rounded-xl px-3 py-2 text-sm font-medium",
                    active ? "bg-[#F5F5F7] text-[#1D1D1F]" : "text-[#6E6E73]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
