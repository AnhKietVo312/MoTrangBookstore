"use client";

import React, { useMemo, useState } from "react";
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
} from "lucide-react";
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
import { REVENUE_CHART_DATA } from "@/data/seed";
import { ROLE_LABELS } from "@/lib/domain";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { csvEscape, formatDateTime, formatVND } from "@/lib/utils";
import type { UserRole } from "@/types/bookstore";

export default function AdminPage() {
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

  const [tab, setTab] = useState<"analytics" | "users" | "promotions" | "finance" | "config">("analytics");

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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
            Quản trị hệ thống (Admin)
          </h1>
          <p className="mt-1 text-sm text-[#6E6E73]">
            Phân quyền RBAC, báo cáo doanh thu, đối soát COD, khuyến mãi và cấu hình cửa hàng.
          </p>
        </div>

        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#E5E5EA] bg-white px-4 py-2 text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Khôi phục dữ liệu mẫu
        </button>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex gap-2 overflow-x-auto border-b border-[#E5E5EA] pb-px">
        {[
          { key: "analytics", label: "Báo cáo & Thống kê", icon: BarChart3 },
          { key: "users", label: "Người dùng & RBAC", icon: Users },
          { key: "promotions", label: "Khuyến mãi & Ngân sách", icon: Tag },
          { key: "finance", label: `Đối soát COD & Hoàn tiền (${pendingLargeReturns.length})`, icon: Landmark },
          { key: "config", label: "Cấu hình hệ thống", icon: Settings },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key as typeof tab)}
            className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
              tab === key
                ? "border-[#1D1D1F] text-[#1D1D1F]"
                : "border-transparent text-[#6E6E73] hover:text-[#1D1D1F]"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {/* Analytics */}
        {tab === "analytics" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-3xl border border-[#E5E5EA] bg-[#FBFBFD] p-5">
                <p className="text-xs text-[#6E6E73]">Doanh thu đơn hiện hành</p>
                <p className="tabular-nums mt-2 text-2xl font-semibold text-[#1D1D1F]">
                  {formatVND(totalRevenue)}
                </p>
              </div>
              <div className="rounded-3xl border border-[#E5E5EA] bg-[#FBFBFD] p-5">
                <p className="text-xs text-[#6E6E73]">Lợi nhuận tháng 12</p>
                <p className="tabular-nums mt-2 text-2xl font-semibold text-[#1F7A4C]">
                  {formatVND(11840000)}
                </p>
              </div>
              <div className="rounded-3xl border border-[#E5E5EA] bg-[#FBFBFD] p-5">
                <p className="text-xs text-[#6E6E73]">Tỷ lệ hủy / hoàn</p>
                <p className="tabular-nums mt-2 text-2xl font-semibold text-[#1D1D1F]">
                  {cancelRate}%
                </p>
              </div>
              <div className="rounded-3xl border border-[#E5E5EA] bg-[#FBFBFD] p-5">
                <p className="text-xs text-[#6E6E73]">Sách tồn kho chậm luân chuyển</p>
                <p className="tabular-nums mt-2 text-2xl font-semibold text-[#B45309]">
                  {slowMovingBooks.length} đầu sách
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-[#E5E5EA] bg-white p-6">
              <h2 className="text-base font-semibold text-[#1D1D1F]">Doanh thu & Lợi nhuận 6 tháng gần nhất</h2>
              <div className="mt-5 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={REVENUE_CHART_DATA}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0066CC" stopOpacity={0.18} />
                        <stop offset="95%" stopColor="#0066CC" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E5EA" />
                    <XAxis dataKey="month" stroke="#6E6E73" fontSize={12} />
                    <YAxis stroke="#6E6E73" fontSize={12} tickFormatter={(v) => `${v / 1000000}M`} />
                    <Tooltip formatter={(val) => formatVND(Number(val))} />
                    <Area type="monotone" dataKey="revenue" name="Doanh thu" stroke="#0066CC" fill="url(#revGrad)" strokeWidth={2} />
                    <Area type="monotone" dataKey="profit" name="Lợi nhuận" stroke="#1F7A4C" fill="transparent" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-[#E5E5EA] bg-white p-6">
                <h3 className="text-sm font-semibold text-[#1D1D1F]">Top sách bán chạy</h3>
                <ul className="mt-4 space-y-3">
                  {topBooks.map((b) => (
                    <li key={b.id} className="flex items-center justify-between text-sm">
                      <span className="truncate font-medium text-[#1D1D1F]">{b.title}</span>
                      <span className="tabular-nums text-xs text-[#6E6E73]">Đã bán {b.soldCount}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-3xl border border-[#E5E5EA] bg-white p-6">
                <h3 className="text-sm font-semibold text-[#1D1D1F]">Tồn kho chậm luân chuyển</h3>
                <ul className="mt-4 space-y-3">
                  {slowMovingBooks.map((b) => (
                    <li key={b.id} className="flex items-center justify-between text-sm">
                      <span className="truncate font-medium text-[#1D1D1F]">{b.title}</span>
                      <StatusBadge tone="warning">Tồn {b.stock} · Bán {b.soldCount}</StatusBadge>
                    </li>
                  ))}
                </ul>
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
