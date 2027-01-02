"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BookOpen,
  ShoppingBag,
  User,
  LogOut,
  ChevronDown,
  Menu,
  X,
} from "lucide-react";
import { useBookstore } from "@/components/providers/BookstoreProvider";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { ROLE_LABELS } from "@/lib/domain";
import { cn } from "@/lib/utils";

function SiteHeaderInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { currentUser, isAuthenticated, cart, setCartOpen, signOut } = useBookstore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const totalItems = cart.reduce((sum, i) => sum + i.quantity, 0);
  const currentView = searchParams.get("view") ?? "";

  const navLinks: { href: string; label: string; isActive: boolean }[] = !isAuthenticated
    ? [{ href: "/", label: "Cửa hàng", isActive: pathname === "/" }]
    : currentUser.role === "admin"
    ? [
        { href: "/admin", label: "Tổng quan", isActive: pathname === "/admin" && !currentView },
        { href: "/admin/catalog", label: "Sách & Danh mục", isActive: pathname.startsWith("/admin/catalog") },
        { href: "/admin?view=users", label: "Tài khoản", isActive: pathname === "/admin" && currentView === "users" },
        { href: "/admin?view=promotions", label: "Khuyến mãi", isActive: pathname === "/admin" && currentView === "promotions" },
        { href: "/admin?view=finance", label: "Đối soát COD", isActive: pathname === "/admin" && currentView === "finance" },
        { href: "/admin?view=config", label: "Cấu hình", isActive: pathname === "/admin" && currentView === "config" },
      ]
    : currentUser.role === "staff"
    ? [
        { href: "/staff", label: "Đơn hàng", isActive: pathname === "/staff" && !currentView },
        { href: "/staff?view=inventory", label: "Kho sách", isActive: pathname === "/staff" && currentView === "inventory" },
        { href: "/staff?view=dispatch", label: "Điều phối", isActive: pathname === "/staff" && currentView === "dispatch" },
        { href: "/staff?view=care", label: "CSKH", isActive: pathname === "/staff" && currentView === "care" },
        { href: "/staff?view=shift", label: "Báo cáo ca", isActive: pathname === "/staff" && currentView === "shift" },
      ]
    : currentUser.role === "shipper"
    ? [
        { href: "/shipper", label: "Tuyến giao", isActive: pathname === "/shipper" && currentView !== "cod" },
        { href: "/shipper?view=cod", label: "Quỹ COD", isActive: pathname === "/shipper" && currentView === "cod" },
      ]
    : [
        { href: "/", label: "Cửa hàng", isActive: pathname === "/" },
        { href: "/account", label: "Đơn hàng", isActive: pathname === "/account" && !currentView },
        { href: "/account?view=addresses", label: "Địa chỉ", isActive: pathname === "/account" && currentView === "addresses" },
        { href: "/account?view=wishlist", label: "Yêu thích", isActive: pathname === "/account" && currentView === "wishlist" },
        { href: "/account?view=tickets", label: "Hỗ trợ", isActive: pathname === "/account" && currentView === "tickets" },
        { href: "/account?view=security", label: "Bảo mật", isActive: pathname === "/account" && currentView === "security" },
      ];

  const showCart = !isAuthenticated || currentUser.role === "customer";

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    router.push("/");
  };

  const homeHref = "/";

  return (
    <header className="no-print sticky top-0 z-50 border-b border-[#E5E5EA] bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[54px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex h-full items-center gap-8 min-w-0">
          <Link
            href={homeHref}
            className="flex shrink-0 items-center gap-2 text-[#1D1D1F] transition-opacity hover:opacity-75"
          >
            <BookOpen className="h-4.5 w-4.5 text-[#1D1D1F]" strokeWidth={1.7} aria-hidden="true" />
            <span className="font-serif text-[19px] font-semibold tracking-tight">Mở Trang</span>
          </Link>

          <nav aria-label="Điều hướng chính" className="hidden lg:flex h-full items-center gap-6">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex h-full items-center whitespace-nowrap text-[13px] transition-colors",
                  item.isActive
                    ? "font-medium text-[#1D1D1F]"
                    : "font-normal text-[#6E6E73] hover:text-[#1D1D1F]"
                )}
              >
                {item.label}
                {item.isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#1D1D1F]"
                  />
                )}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <NotificationBell />
          {!isAuthenticated ? (
            <Link
              href={`/auth?redirect=${encodeURIComponent(pathname || "/")}`}
              className="text-[13px] font-medium text-[#1D1D1F] transition-colors hover:text-[#0066CC]"
            >
              Đăng nhập
            </Link>
          ) : (
            <div className="flex items-center gap-3">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-expanded={menuOpen}
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1D1D1F] transition-colors hover:text-[#0066CC]"
                >
                  <span className="max-w-[120px] truncate">{currentUser.fullName}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#6E6E73]" aria-hidden="true" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-3 w-56 rounded-xl border border-[#E5E5EA] bg-white p-1.5 shadow-lg"
                  >
                    <div className="px-3 py-2">
                      <p className="truncate text-xs font-semibold text-[#1D1D1F]">
                        {currentUser.fullName}
                      </p>
                      <p className="truncate text-[11px] text-[#6E6E73]">
                        {currentUser.email} · {ROLE_LABELS[currentUser.role]}
                      </p>
                    </div>

                    {currentUser.role === "customer" && (
                      <Link
                        href="/account"
                        onClick={() => setMenuOpen(false)}
                        className="mt-1 flex w-full items-center gap-2.5 rounded-lg border-t border-[#F2F2F7] px-3 py-2 text-[13px] text-[#1D1D1F] hover:bg-[#F5F5F7]"
                      >
                        <User className="h-4 w-4 text-[#6E6E73]" aria-hidden="true" />
                        Tài khoản của tôi
                      </Link>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Đăng xuất"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5EA] px-3 py-1 text-[12px] font-medium text-[#C9342C] transition-colors hover:border-[#F6C8C5] hover:bg-[#FDECEC]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Đăng xuất</span>
              </button>
            </div>
          )}

          {showCart && (
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Mở giỏ hàng (${totalItems} sản phẩm)`}
              className="relative inline-flex items-center justify-center p-1.5 text-[#1D1D1F] transition-opacity hover:opacity-70"
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
              {totalItems > 0 && (
                <span className="tabular-nums absolute -right-1 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1D1D1F] px-1 text-[10px] font-semibold text-white">
                  {totalItems}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Mở menu điều hướng"
            className="inline-flex lg:hidden items-center justify-center p-1.5 text-[#1D1D1F]"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav aria-label="Điều hướng di động" className="border-t border-[#E5E5EA] bg-white px-4 py-3 lg:hidden">
          <div className="flex flex-col">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "border-b border-[#F2F2F7] py-2.5 text-sm last:border-b-0",
                  item.isActive ? "font-semibold text-[#1D1D1F]" : "text-[#6E6E73]"
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}

export function SiteHeader() {
  return (
    <Suspense fallback={<div className="h-[54px] border-b border-[#E5E5EA] bg-white" />}>
      <SiteHeaderInner />
    </Suspense>
  );
}
