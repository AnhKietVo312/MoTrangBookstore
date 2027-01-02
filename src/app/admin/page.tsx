"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BarChart3,
  Users,
  Tag,
  Landmark,
  Settings,
  Lock,
  Unlock,
  DatabaseBackup,
  Download,
  RefreshCw,
  ArrowUpRight,
} from "lucide-react";
import { BookCoverImage } from "@/components/ui/BookCoverImage";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useBookstore } from "@/components/providers/BookstoreProvider";
import { RoleGate } from "@/components/auth/RoleGate";
import { REVENUE_CHART_DATA } from "@/data/seed";
import { ROLE_LABELS } from "@/lib/domain";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { csvEscape, formatDateTime, formatVND } from "@/lib/utils";
import type { UserRole } from "@/types/bookstore";

export default function AdminPage() {
  return (
    <RoleGate allowedRoles={["admin"]} currentPath="/admin">
      <Suspense fallback={<div className="p-10 text-center text-sm text-[#6E6E73]">Đang tải...</div>}>
        <AdminDashboard />
      </Suspense>
    </RoleGate>
  );
}

function AdminDashboard() {
  const {
    users,
    books,
    orders,
    promotions,
    codRemittances,
    returns,
    config,
    loginHistory,
    auditLogs,
    createUser,
    toggleUserStatus,
    changeUserRole,
    createPromotion,
    togglePromotion,
    confirmCodRemittance,
    decideReturn,
    updateConfig,
    triggerBackup,
    resetDemoData,
    pushToast,
  } = useBookstore();

  const searchParams = useSearchParams();
  const [tab, setTab] = useState<"analytics" | "users" | "promotions" | "finance" | "config">("analytics");

  useEffect(() => {
    const view = searchParams.get("view");
    if (view === "users" || view === "promotions" || view === "finance" || view === "config") {
      setTab(view);
    } else {
      setTab("analytics");
    }
  }, [searchParams]);

  // New User Form
  const [uName, setUName] = useState("");
  const [uEmail, setUEmail] = useState("");
  const [uPhone, setUPhone] = useState("0905111222");
  const [uRole, setURole] = useState<UserRole>("staff");

  // New Promotion Form
  const [pCode, setPCode] = useState("");
  const [pTitle, setPTitle] = useState("");
  const [pValue, setPValue] = useState(10);
  const [pBudget, setPBudget] = useState(10000000);

  const totalRevenue = useMemo(
    () => orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.totalAmount, 0),
    [orders]
  );

  const cancelRate = useMemo(() => {
    if (orders.length === 0) return 0;
    return Number(
      ((orders.filter((o) => o.status === "cancelled" || o.status === "returned").length / orders.length) * 100).toFixed(1)
    );
  }, [orders]);

  const slowMovingBooks = useMemo(() => books.filter((b) => b.isSlowMoving), [books]);
  const topBooks = useMemo(() => [...books].sort((a, b) => b.soldCount - a.soldCount).slice(0, 4), [books]);
  const pendingLargeReturns = useMemo(() => returns.filter((r) => r.status === "requested"), [returns]);

  const handleExportAuditCsv = () => {
    const header = ["Thời gian", "Người thực hiện", "Vai trò", "Hành động", "Chi tiết"].map(csvEscape).join(",");
    const rows = auditLogs.map((l) =>
      [l.createdAt, l.actorName, l.actorRole, l.action, l.details].map(csvEscape).join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mo-trang-audit-logs.csv";
    a.click();
    URL.revokeObjectURL(url);
    pushToast("Đã xuất file CSV nhật ký hệ thống");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 rounded-2xl bg-[#F5F5F7] p-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
            {tab === "analytics"
              ? "Tổng quan kinh doanh"
              : tab === "users"
              ? "Tài khoản & phân quyền"
              : tab === "promotions"
              ? "Khuyến mãi & ngân sách"
              : tab === "finance"
              ? "Đối soát COD & hoàn tiền"
              : "Cấu hình cửa hàng"}
          </h1>
          <p className="mt-1 text-sm text-[#6E6E73]">
            {tab === "analytics"
              ? "Theo dõi doanh thu, lợi nhuận, tỷ lệ hủy hoàn và tốc độ luân chuyển tồn kho."
              : tab === "users"
              ? "Quản lý tài khoản nhân viên, shipper, khách hàng và nhật ký thao tác."
              : tab === "promotions"
              ? "Phát hành mã giảm giá và kiểm soát giới hạn ngân sách khuyến mãi."
              : tab === "finance"
              ? "Xác nhận tiền COD thu hộ từ shipper và duyệt yêu cầu hoàn tiền lớn."
              : "Điều chỉnh thuế VAT, phí vận chuyển, thời hạn đổi trả và sao lưu."}
          </p>
        </div>
        <img
          src="/images/illus-admin.png"
          alt="Minh họa báo cáo phân tích và quản trị hiệu sách"
          className="hidden sm:block h-28 w-auto shrink-0 object-contain drop-shadow-sm"
        />
      </div>

      {/* Header driven by active top-bar navigation view */}
      <div className="mt-2">
        {/* Analytics — Editorial Hierarchy (no identical SaaS boxes) */}
        {tab === "analytics" && (
          <div className="space-y-10">
            {/* Single unified hairline KPI bar */}
            <div className="grid grid-cols-1 divide-y divide-[#E5E5EA] border-y border-[#E5E5EA] sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
              <div className="py-5 sm:pr-6">
                <p className="text-xs font-medium text-[#6E6E73]">Doanh thu đơn hiện hành</p>
                <p className="tabular-nums mt-2 text-[26px] font-semibold tracking-tight text-[#1D1D1F]">
                  {formatVND(totalRevenue)}
                </p>
                <p className="mt-1 text-xs text-[#1F7A4C]">+23,5% so với tháng trước</p>
              </div>
              <div className="py-5 sm:px-6">
                <p className="text-xs font-medium text-[#6E6E73]">Lợi nhuận tháng 12</p>
                <p className="tabular-nums mt-2 text-[26px] font-semibold tracking-tight text-[#1F7A4C]">
                  {formatVND(11840000)}
                </p>
                <p className="mt-1 text-xs text-[#6E6E73]">Biên lợi nhuận gộp 41,0%</p>
              </div>
              <div className="py-5 sm:pr-6 lg:px-6">
                <p className="text-xs font-medium text-[#6E6E73]">Tỷ lệ hủy / hoàn</p>
                <p className="tabular-nums mt-2 text-[26px] font-semibold tracking-tight text-[#1D1D1F]">
                  {cancelRate}%
                </p>
                <p className="mt-1 text-xs text-[#6E6E73]">Mục tiêu dưới 2,5%</p>
              </div>
              <div className="py-5 sm:pl-6">
                <p className="text-xs font-medium text-[#6E6E73]">Sách chậm luân chuyển</p>
                <p className="tabular-nums mt-2 text-[26px] font-semibold tracking-tight text-[#B45309]">
                  {slowMovingBooks.length} đầu sách
                </p>
                <Link
                  href="/admin/catalog"
                  className="mt-1 inline-flex items-center gap-0.5 text-xs font-medium text-[#0066CC] hover:underline"
                >
                  Xem danh sách
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Clean borderless chart with explicit legend */}
            <section>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight text-[#1D1D1F]">
                    Doanh thu & lợi nhuận 6 tháng gần nhất
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6E6E73]">
                    Đơn vị: triệu đồng (T7 – T12)
                  </p>
                </div>
                <div className="flex items-center gap-5 text-xs font-medium text-[#1D1D1F]">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#0066CC]" aria-hidden="true" />
                    Doanh thu
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#1F7A4C]" aria-hidden="true" />
                    Lợi nhuận
                  </span>
                </div>
              </div>

              <div className="mt-6 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={REVENUE_CHART_DATA} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0066CC" stopOpacity={0.14} />
                        <stop offset="95%" stopColor="#0066CC" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="#EFEFF4" />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} stroke="#6E6E73" fontSize={12} />
                    <YAxis axisLine={false} tickLine={false} stroke="#6E6E73" fontSize={12} tickFormatter={(v) => `${v / 1000000}M`} />
                    <Tooltip formatter={(val) => formatVND(Number(val))} />
                    <Area type="monotone" dataKey="revenue" name="Doanh thu" stroke="#0066CC" fill="url(#revGrad)" strokeWidth={2.25} />
                    <Area type="monotone" dataKey="profit" name="Lợi nhuận" stroke="#1F7A4C" fill="transparent" strokeWidth={2.25} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Asymmetric 7/5 Editorial Rankings */}
            <div className="grid grid-cols-1 gap-10 border-t border-[#E5E5EA] pt-8 lg:grid-cols-12">
              {/* Top Sellers with real covers, rank numbers & velocity bars */}
              <div className="lg:col-span-7">
                <div className="mb-5 flex items-baseline justify-between">
                  <h3 className="text-base font-semibold text-[#1D1D1F]">Top sách bán chạy</h3>
                  <span className="text-xs text-[#6E6E73]">Xếp theo số lượng đã bán</span>
                </div>
                <ul className="divide-y divide-[#F2F2F7]">
                  {topBooks.map((b, idx) => {
                    const maxSold = Math.max(1, topBooks[0]?.soldCount ?? 1);
                    const pct = Math.round((b.soldCount / maxSold) * 100);
                    return (
                      <li key={b.id} className="flex items-center gap-4 py-4">
                        <span
                          className={`tabular-nums w-7 shrink-0 text-base font-semibold ${
                            idx === 0 ? "text-[#0066CC]" : "text-[#8E8E93]"
                          }`}
                        >
                          0{idx + 1}
                        </span>
                        <BookCoverImage
                          src={b.coverUrl}
                          alt={b.title}
                          className="h-14 w-10 shrink-0 rounded border border-[#E5E5EA] shadow-sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="truncate text-sm font-semibold text-[#1D1D1F]">{b.title}</p>
                            <span className="tabular-nums shrink-0 text-sm font-semibold text-[#1D1D1F]">
                              {b.soldCount} cuốn
                            </span>
                          </div>
                          <p className="text-xs text-[#6E6E73]">{b.authorName}</p>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#F2F2F7]">
                            <div
                              className={`h-full rounded-full ${
                                idx === 0 ? "bg-[#0066CC]" : "bg-[#1D1D1F]/70"
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Slow-moving inventory with sell-through indicator & direct action */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl bg-[#FBFBFD] border border-[#E5E5EA] p-6">
                  <div className="mb-5 flex items-baseline justify-between">
                    <h3 className="text-base font-semibold text-[#1D1D1F]">Tồn kho chậm luân chuyển</h3>
                    <span className="text-xs font-medium text-[#B45309]">Cần xử lý</span>
                  </div>
                  <ul className="space-y-5">
                    {slowMovingBooks.map((b) => {
                      const total = Math.max(1, b.stock + b.soldCount);
                      const sellThrough = Math.round((b.soldCount / total) * 100);
                      return (
                        <li key={b.id} className="flex gap-3.5">
                          <BookCoverImage
                            src={b.coverUrl}
                            alt={b.title}
                            className="h-16 w-11 shrink-0 rounded border border-[#E5E5EA]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[#1D1D1F]">{b.title}</p>
                            <div className="mt-1 flex items-center justify-between text-xs text-[#6E6E73]">
                              <span>Tồn <strong className="tabular-nums text-[#1D1D1F]">{b.stock}</strong></span>
                              <span>Tốc độ tiêu thụ <strong className="tabular-nums text-[#B45309]">{sellThrough}%</strong></span>
                            </div>
                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#EFEFF4]">
                              <div
                                className="h-full rounded-full bg-[#B45309]"
                                style={{ width: `${sellThrough}%` }}
                              />
                            </div>
                            <Link
                              href="/admin/catalog"
                              className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#0066CC] hover:underline"
                            >
                              Điều chỉnh giá / xả tồn
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </Link>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Users & RBAC */}
        {tab === "users" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2 overflow-x-auto rounded-3xl border border-[#E5E5EA] bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E5E5EA] bg-[#FBFBFD] text-xs font-medium text-[#6E6E73]">
                    <tr>
                      <th className="px-5 py-3">Tài khoản</th>
                      <th className="px-5 py-3">Vai trò RBAC</th>
                      <th className="px-5 py-3">Trạng thái</th>
                      <th className="px-5 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F2F7]">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-[#1D1D1F]">{u.fullName}</p>
                          <p className="text-xs text-[#6E6E73]">{u.email}</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <select
                            value={u.role}
                            onChange={(e) => changeUserRole(u.id, e.target.value as UserRole)}
                            aria-label={`Đổi vai trò của ${u.fullName}`}
                            className="rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-1 text-xs"
                          >
                            <option value="admin">{ROLE_LABELS.admin}</option>
                            <option value="staff">{ROLE_LABELS.staff}</option>
                            <option value="shipper">{ROLE_LABELS.shipper}</option>
                            <option value="customer">{ROLE_LABELS.customer}</option>
                          </select>
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge tone={u.status === "active" ? "success" : "danger"}>
                            {u.status === "active" ? "Hoạt động" : "Đã khóa"}
                          </StatusBadge>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => toggleUserStatus(u.id)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#E5E5EA] px-3 py-1.5 text-xs font-medium hover:bg-[#F5F5F7]"
                          >
                            {u.status === "active" ? (
                              <>
                                <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Khóa
                              </>
                            ) : (
                              <>
                                <Unlock className="h-3.5 w-3.5" aria-hidden="true" /> Mở khóa
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!uName.trim() || !uEmail.includes("@")) return;
                  createUser({ fullName: uName.trim(), email: uEmail.trim(), phone: uPhone, role: uRole });
                  setUName("");
                  setUEmail("");
                }}
                className="rounded-3xl border border-[#E5E5EA] bg-[#FBFBFD] p-5 space-y-3 h-fit"
              >
                <h2 className="text-sm font-semibold">Tạo tài khoản Nhân viên / Shipper</h2>
                <input
                  required
                  value={uName}
                  onChange={(e) => setUName(e.target.value)}
                  placeholder="Họ và tên"
                  className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm"
                />
                <input
                  required
                  type="email"
                  value={uEmail}
                  onChange={(e) => setUEmail(e.target.value)}
                  placeholder="Email nội bộ"
                  className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm"
                />
                <input
                  value={uPhone}
                  onChange={(e) => setUPhone(e.target.value)}
                  placeholder="Số điện thoại"
                  className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm"
                />
                <select
                  value={uRole}
                  onChange={(e) => setURole(e.target.value as UserRole)}
                  className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm"
                >
                  <option value="staff">Nhân viên</option>
                  <option value="shipper">Shipper</option>
                  <option value="admin">Quản lý (Admin)</option>
                </select>
                <button
                  type="submit"
                  className="w-full rounded-full bg-[#1D1D1F] py-2.5 text-sm font-medium text-white"
                >
                  Tạo tài khoản
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-[#E5E5EA] bg-white p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Nhật ký thao tác (Audit Log)</h3>
                  <button
                    type="button"
                    onClick={handleExportAuditCsv}
                    className="inline-flex items-center gap-1 rounded-full bg-[#F5F5F7] px-3 py-1.5 text-xs font-medium hover:bg-[#EAEAEF]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" /> Xuất CSV
                  </button>
                </div>
                <ul className="mt-4 space-y-2.5 max-h-64 overflow-y-auto">
                  {auditLogs.map((log) => (
                    <li key={log.id} className="rounded-xl bg-[#F5F5F7] p-3 text-xs">
                      <p className="font-medium text-[#1D1D1F]">{log.action}</p>
                      <p className="mt-0.5 text-[#6E6E73]">
                        {log.actorName} ({log.actorRole}) · {log.details}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-3xl border border-[#E5E5EA] bg-white p-6">
                <h3 className="text-sm font-semibold">Lịch sử đăng nhập gần đây</h3>
                <ul className="mt-4 space-y-2.5">
                  {loginHistory.slice(0, 6).map((lh) => (
                    <li key={lh.id} className="flex items-center justify-between rounded-xl bg-[#F5F5F7] p-3 text-xs">
                      <div>
                        <p className="font-medium text-[#1D1D1F]">{lh.email}</p>
                        <p className="text-[#6E6E73]">{lh.ipAddress} · {lh.device}</p>
                      </div>
                      <span className="text-[#6E6E73]">{formatDateTime(lh.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Promotions & Budget Cap */}
        {tab === "promotions" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-4">
              {promotions.map((p) => {
                const usedPct = p.budgetCap > 0 ? Math.min(100, Math.round((p.budgetUsed / p.budgetCap) * 100)) : 0;
                return (
                  <div key={p.id} className="rounded-3xl border border-[#E5E5EA] bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="rounded-full bg-[#1D1D1F] px-3 py-1 text-xs font-semibold text-white">
                          {p.code}
                        </span>
                        <span className="ml-2 text-sm font-semibold text-[#1D1D1F]">{p.title}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => togglePromotion(p.id)}
                        className="rounded-full border border-[#E5E5EA] px-3 py-1 text-xs font-medium"
                      >
                        {p.active ? "Đang bật" : "Đang tắt"}
                      </button>
                    </div>
                    <div className="mt-4">
                      <div className="flex justify-between text-xs text-[#6E6E73]">
                        <span>Ngân sách đã dùng: {formatVND(p.budgetUsed)}</span>
                        <span>Giới hạn: {formatVND(p.budgetCap)} ({usedPct}%)</span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#F5F5F7]">
                        <div
                          className={`h-full rounded-full ${usedPct > 85 ? "bg-[#C9342C]" : "bg-[#0066CC]"}`}
                          style={{ width: `${usedPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!pCode.trim() || !pTitle.trim()) return;
                createPromotion({
                  code: pCode.trim().toUpperCase(),
                  title: pTitle.trim(),
                  discountType: "percent",
                  discountValue: pValue,
                  minOrderValue: 200000,
                  maxDiscount: 100000,
                  budgetCap: pBudget,
                  usageLimit: 500,
                });
                setPCode("");
                setPTitle("");
              }}
              className="rounded-3xl border border-[#E5E5EA] bg-[#FBFBFD] p-5 space-y-3 h-fit"
            >
              <h2 className="text-sm font-semibold">Tạo mã giảm giá mới</h2>
              <input
                required
                value={pCode}
                onChange={(e) => setPCode(e.target.value.toUpperCase())}
                placeholder="VD: TET2027"
                className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm"
              />
              <input
                required
                value={pTitle}
                onChange={(e) => setPTitle(e.target.value)}
                placeholder="Tên chương trình"
                className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  value={pValue}
                  onChange={(e) => setPValue(Number(e.target.value))}
                  placeholder="% giảm"
                  className="rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  value={pBudget}
                  onChange={(e) => setPBudget(Number(e.target.value))}
                  placeholder="Ngân sách"
                  className="rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-[#0066CC] py-2.5 text-sm font-medium text-white"
              >
                Phát hành mã
              </button>
            </form>
          </div>
        )}

        {/* Finance & COD Reconciliation */}
        {tab === "finance" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-[#E5E5EA] bg-white p-6 space-y-4">
              <h2 className="text-base font-semibold">Đối soát tiền COD từ Shipper</h2>
              {codRemittances.map((c) => (
                <div key={c.id} className="rounded-2xl border border-[#E5E5EA] bg-[#FBFBFD] p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{c.shipperName}</span>
                    <span className="tabular-nums font-semibold text-sm text-[#1D1D1F]">
                      {formatVND(c.amount)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#6E6E73]">{c.note}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <StatusBadge tone={c.status === "confirmed" ? "success" : c.status === "disputed" ? "danger" : "warning"}>
                      {c.status}
                    </StatusBadge>
                    {c.status === "pending" && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => confirmCodRemittance(c.id, "confirmed")}
                          className="rounded-full bg-[#1F7A4C] px-3 py-1.5 text-xs font-medium text-white"
                        >
                          Khớp quỹ
                        </button>
                        <button
                          type="button"
                          onClick={() => confirmCodRemittance(c.id, "disputed")}
                          className="rounded-full bg-[#FDECEC] px-3 py-1.5 text-xs font-medium text-[#C9342C]"
                        >
                          Báo chênh lệch
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-3xl border border-[#E5E5EA] bg-white p-6 space-y-4">
              <h2 className="text-base font-semibold">Duyệt hoàn tiền lớn (≥ {formatVND(config.adminRefundApprovalThreshold)})</h2>
              {returns.map((r) => (
                <div key={r.id} className="rounded-2xl border border-[#E5E5EA] bg-[#FBFBFD] p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{r.orderCode} · {r.customerName}</span>
                    <span className="tabular-nums font-semibold text-sm text-[#C9342C]">
                      {formatVND(r.refundAmount)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#6E6E73]">{r.reason}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <StatusBadge tone={r.status === "refunded" ? "success" : "warning"}>
                      {r.status}
                    </StatusBadge>
                    {r.status === "requested" && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => decideReturn(r.id, "refunded", "Admin duyệt hoàn tiền lớn")}
                          className="rounded-full bg-[#1F7A4C] px-3 py-1.5 text-xs font-medium text-white"
                        >
                          Duyệt hoàn tiền
                        </button>
                        <button
                          type="button"
                          onClick={() => decideReturn(r.id, "rejected", "Chưa đủ bằng chứng lỗi vận chuyển")}
                          className="rounded-full border border-[#E5E5EA] px-3 py-1.5 text-xs"
                        >
                          Từ chối
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* System Config */}
        {tab === "config" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-[#E5E5EA] bg-white p-6 space-y-4">
              <h2 className="text-base font-semibold">Chính sách thuế, vận chuyển & đổi trả</h2>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-[#6E6E73]">Thuế VAT (%)</span>
                  <input
                    type="number"
                    value={config.vatPercent}
                    onChange={(e) => updateConfig({ vatPercent: Number(e.target.value) })}
                    className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#6E6E73]">Ngưỡng Freeship (₫)</span>
                  <input
                    type="number"
                    value={config.freeShippingThreshold}
                    onChange={(e) => updateConfig({ freeShippingThreshold: Number(e.target.value) })}
                    className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#6E6E73]">Phí tiêu chuẩn (₫)</span>
                  <input
                    type="number"
                    value={config.standardShippingFee}
                    onChange={(e) => updateConfig({ standardShippingFee: Number(e.target.value) })}
                    className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#6E6E73]">Ngày đổi trả</span>
                  <input
                    type="number"
                    value={config.returnWindowDays}
                    onChange={(e) => updateConfig({ returnWindowDays: Number(e.target.value) })}
                    className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2 text-sm"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-3xl border border-[#E5E5EA] bg-white p-6 space-y-4">
              <h2 className="text-base font-semibold">SEO, Thông báo & Sao lưu dữ liệu</h2>
              <label className="block space-y-1 text-xs">
                <span className="text-[#6E6E73]">Tiêu đề SEO</span>
                <input
                  value={config.seoTitle}
                  onChange={(e) => updateConfig({ seoTitle: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2 text-sm"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[#6E6E73]">Mẫu thông báo email đơn hàng</span>
                <textarea
                  rows={2}
                  value={config.notificationEmailTemplate}
                  onChange={(e) => updateConfig({ notificationEmailTemplate: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2 text-xs"
                />
              </label>
              <div className="flex items-center justify-between rounded-2xl bg-[#F5F5F7] p-4">
                <div className="text-xs">
                  <p className="font-semibold text-[#1D1D1F]">Sao lưu gần nhất</p>
                  <p className="text-[#6E6E73]">{formatDateTime(config.lastBackupAt)}</p>
                </div>
                <button
                  type="button"
                  onClick={triggerBackup}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1D1D1F] px-4 py-2 text-xs font-medium text-white"
                >
                  <DatabaseBackup className="h-3.5 w-3.5" aria-hidden="true" />
                  Sao lưu ngay
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
