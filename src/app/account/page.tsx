"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Package,
  MapPin,
  Heart,
  MessageSquare,
  Shield,
  Printer,
  RotateCcw,
  RefreshCw,
  Award,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useBookstore } from "@/components/providers/BookstoreProvider";
import { RoleGate } from "@/components/auth/RoleGate";
import { BookCoverImage } from "@/components/ui/BookCoverImage";
import { MEMBERSHIP_LABELS, ORDER_STATUS_LABELS } from "@/lib/domain";
import { StatusBadge, getOrderTone } from "@/components/ui/StatusBadge";
import { formatDateTime, formatVND } from "@/lib/utils";
import type { Order } from "@/types/bookstore";

const TRACK_STEPS = [
  { key: "pending", label: "Đã đặt" },
  { key: "confirmed", label: "Xác nhận" },
  { key: "packing", label: "Đóng gói" },
  { key: "shipping", label: "Đang giao" },
  { key: "delivered", label: "Hoàn tất" },
];

function getStepIndex(status: string): number {
  if (status === "cod_verified") return 1;
  if (status === "assigned") return 2;
  if (status === "delivered") return 4;
  if (status === "shipping") return 3;
  if (status === "packing") return 2;
  if (status === "confirmed") return 1;
  return 0;
}

export default function AccountPage() {
  return (
    <RoleGate allowedRoles={["customer"]} currentPath="/account">
      <Suspense fallback={<div className="p-10 text-center text-sm text-[#6E6E73]">Đang tải...</div>}>
        <CustomerAccountContent />
      </Suspense>
    </RoleGate>
  );
}

function CustomerAccountContent() {
  const {
    currentUser,
    isAuthenticated,
    orders,
    books,
    addresses,
    wishlist,
    tickets,
    returns,
    reorder,
    requestReturn,
    addAddress,
    removeAddress,
    toggleWishlist,
    addToCart,
    createTicket,
    pushToast,
  } = useBookstore();

  const searchParams = useSearchParams();
  const [tab, setTab] = useState<"orders" | "addresses" | "wishlist" | "tickets" | "security">("orders");

  useEffect(() => {
    const view = searchParams.get("view");
    if (view === "addresses" || view === "wishlist" || view === "tickets" || view === "security") {
      setTab(view);
    } else {
      setTab("orders");
    }
  }, [searchParams]);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [returnOrder, setReturnOrder] = useState<Order | null>(null);
  const [returnReason, setReturnReason] = useState("");

  const [addrLabel, setAddrLabel] = useState("Nhà riêng");
  const [addrName, setAddrName] = useState(currentUser.fullName);
  const [addrPhone, setAddrPhone] = useState(currentUser.phone);
  const [addrStreet, setAddrStreet] = useState("");
  const [addrDistrict, setAddrDistrict] = useState("Quận 1");
  const [addrCity, setAddrCity] = useState("TP. Hồ Chí Minh");

  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketMsg, setTicketMsg] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const myAddresses = useMemo(
    () => addresses.filter((a) => a.userId === currentUser.id),
    [addresses, currentUser.id]
  );

  const myOrders = useMemo(
    () => orders.filter((o) => o.customerId === currentUser.id),
    [orders, currentUser.id]
  );

  const wishedBooks = useMemo(
    () => books.filter((b) => wishlist.includes(b.id)),
    [books, wishlist]
  );

  const nextTierGoal = currentUser.totalSpent >= 10000000 ? 10000000 : currentUser.totalSpent >= 5000000 ? 10000000 : 5000000;
  const tierProgress = Math.min(100, Math.round((currentUser.totalSpent / nextTierGoal) * 100));

  const handleReturnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnOrder || returnReason.trim().length < 10) {
      pushToast("Vui lòng nhập lý do tối thiểu 10 ký tự.", "error");
      return;
    }
    requestReturn(returnOrder.id, returnReason.trim(), returnOrder.totalAmount);
    setReturnOrder(null);
    setReturnReason("");
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrStreet.trim()) return;
    addAddress({
      label: addrLabel,
      recipientName: addrName,
      phone: addrPhone,
      street: addrStreet,
      district: addrDistrict,
      city: addrCity,
      isDefault: false,
    });
    setAddrStreet("");
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      pushToast("Mật khẩu mới cần tối thiểu 8 ký tự.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      pushToast("Mật khẩu xác nhận không khớp.", "error");
      return;
    }
    setNewPassword("");
    setConfirmPassword("");
    pushToast("Đã cập nhật mật khẩu bảo mật thành công.");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Membership Banner with transparent editorial illustration */}
      <div className="flex flex-col gap-6 rounded-2xl bg-[#F5F5F7] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-[#0066CC]" aria-hidden="true" />
            <span className="text-xs font-medium text-[#0066CC]">
              Hạng thành viên: {MEMBERSHIP_LABELS[currentUser.membership]}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#1D1D1F]">
            Xin chào, {currentUser.fullName}
          </h1>
          <p className="mt-1 text-sm text-[#6E6E73]">
            {currentUser.email} · {currentUser.phone}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6">
          <img
            src="/images/illus-customer.png"
            alt="Chồng sách và tách cà phê đọc sách"
            className="hidden md:block h-28 w-auto object-contain drop-shadow-sm"
          />
          <div className="w-full sm:w-64 rounded-xl bg-white p-4 border border-[#E5E5EA]">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#6E6E73]">Điểm tích lũy</span>
            <span className="tabular-nums font-semibold text-[#1D1D1F]">
              {currentUser.loyaltyPoints.toLocaleString("vi-VN")} điểm
            </span>
          </div>
          <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#F5F5F7]">
            <div className="h-full rounded-full bg-[#0066CC]" style={{ width: `${tierProgress}%` }} />
          </div>
          <p className="mt-2 text-[11px] text-[#6E6E73]">
            Chi tiêu tích lũy: <span className="tabular-nums font-medium text-[#1D1D1F]">{formatVND(currentUser.totalSpent)}</span>
          </p>
          </div>
        </div>
      </div>

      {/* Section Heading controlled from top Header navigation */}
      <div className="mt-8 border-b border-[#E5E5EA] pb-4">
        <h2 className="text-xl font-semibold tracking-tight text-[#1D1D1F]">
          {tab === "orders"
            ? "Đơn hàng của tôi"
            : tab === "addresses"
            ? "Sổ địa chỉ nhận hàng"
            : tab === "wishlist"
            ? "Danh sách yêu thích"
            : tab === "tickets"
            ? "Hỗ trợ & khiếu nại"
            : "Mật khẩu & bảo mật"}
        </h2>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {tab === "orders" && (
          <div className="space-y-5">
            {myOrders.map((order) => {
              const stepIdx = getStepIndex(order.status);
              const existingReturn = returns.find((r) => r.orderId === order.id);
              return (
                <article key={order.id} className="border-b border-[#E5E5EA] pb-6 last:border-b-0">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E5EA] pb-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="tabular-nums text-base font-semibold text-[#1D1D1F]">
                          {order.orderCode}
                        </span>
                        <StatusBadge tone={getOrderTone(order.status)}>
                          {ORDER_STATUS_LABELS[order.status]}
                        </StatusBadge>
                      </div>
                      <p className="mt-1 text-xs text-[#6E6E73]">
                        Đặt lúc {formatDateTime(order.createdAt)} · Mã vận đơn:{" "}
                        <span className="font-medium text-[#1D1D1F]">{order.trackingCode}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="tabular-nums text-base font-semibold text-[#1D1D1F]">
                        {formatVND(order.totalAmount)}
                      </p>
                      <p className="text-xs text-[#6E6E73]">
                        {order.paymentMethod === "cod" ? "Thanh toán khi nhận hàng" : "Chuyển khoản QR"}
                      </p>
                    </div>
                  </div>

                  {/* Prominent Exception / Return Banner for Customers */}
                  {(order.status === "delivery_failed" ||
                    order.status === "returning" ||
                    order.status === "returned" ||
                    order.status === "cancelled") && (
                    <div className="mt-4 rounded-xl border border-[#F6C8C5] bg-[#FDECEC] px-4 py-3 text-xs text-[#C9342C]">
                      <p className="font-semibold">
                        {order.status === "delivery_failed"
                          ? "Chưa thể giao đơn hàng này"
                          : order.status === "returning"
                          ? "Đơn hàng đang được chuyển hoàn về kho"
                          : order.status === "returned"
                          ? "Đơn hàng đã hoàn về kho thành công"
                          : "Đơn hàng đã bị hủy"}
                      </p>
                      {order.failReason && (
                        <p className="mt-1">
                          Lý do từ đơn vị giao hàng: <strong>{order.failReason}</strong>
                        </p>
                      )}
                      <Link
                        href="/account?view=tickets"
                        className="mt-1.5 inline-block font-semibold underline"
                      >
                        Liên hệ hỗ trợ xử lý ngay
                      </Link>
                    </div>
                  )}

                  {/* Real-time Tracking Timeline */}
                  {order.status !== "cancelled" &&
                    order.status !== "delivery_failed" &&
                    order.status !== "returning" &&
                    order.status !== "returned" && (
                    <div className="my-5 grid grid-cols-5 gap-2">
                      {TRACK_STEPS.map((st, idx) => {
                        const done = idx <= stepIdx;
                        if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-3xl border border-[#E5E5EA] bg-white p-10 shadow-sm">
          <Shield className="mx-auto h-10 w-10 text-[#0066CC]" strokeWidth={1.5} aria-hidden="true" />
          <h1 className="mt-4 text-xl font-semibold text-[#1D1D1F]">
            Vui lòng đăng nhập
          </h1>
          <p className="mt-2 text-sm text-[#6E6E73]">
            Đăng nhập để xem đơn hàng, quản lý sổ địa chỉ, điểm thành viên và gửi yêu cầu đổi trả.
          </p>
          <Link
            href="/auth?redirect=%2Faccount"
            className="mt-6 inline-flex rounded-full bg-[#1D1D1F] px-6 py-2.5 text-sm font-medium text-white hover:opacity-90"
          >
            Đăng nhập / Đăng ký
          </Link>
        </div>
      </div>
    );
  }

  return (
                          <div key={st.key} className="flex flex-col items-center text-center">
                            <div
                              className={`h-2 w-full rounded-full ${
                                done ? "bg-[#0066CC]" : "bg-[#E5E5EA]"
                              }`}
                            />
                            <span
                              className={`mt-2 text-[11px] font-medium ${
                                done ? "text-[#1D1D1F]" : "text-[#6E6E73]"
                              }`}
                            >
                              {st.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <ul className="divide-y divide-[#F2F2F7]">
                    {order.items.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-3.5 py-2.5">
                        <BookCoverImage
                          src={item.coverUrl}
                          alt={item.bookTitle}
                          className="h-12 w-9 rounded border border-[#E5E5EA]"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="truncate text-sm font-medium text-[#1D1D1F]">
                            {item.bookTitle}
                          </p>
                          <p className="text-xs text-[#6E6E73]">SL: {item.quantity}</p>
                        </div>
                        <span className="tabular-nums text-sm font-medium text-[#1D1D1F]">
                          {formatVND(item.lineTotal)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[#E5E5EA] pt-4">
                    <button
                      type="button"
                      onClick={() => setInvoiceOrder(order)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5EA] px-4 py-2 text-xs font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
                    >
                      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                      Hóa đơn
                    </button>
                    <button
                      type="button"
                      onClick={() => reorder(order)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5EA] px-4 py-2 text-xs font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Mua lại nhanh
                    </button>
                    {order.status === "delivered" && !existingReturn && (
                      <button
                        type="button"
                        onClick={() => setReturnOrder(order)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF5E7] px-4 py-2 text-xs font-medium text-[#B45309] hover:opacity-90"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Yêu cầu đổi trả
                      </button>
                    )}
                    {existingReturn && (
                      <StatusBadge tone="warning">
                        Đổi trả: {existingReturn.status}
                      </StatusBadge>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {tab === "addresses" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              {myAddresses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#D2D2D7] bg-[#FBFBFD] p-8 text-center">
                  <MapPin className="mx-auto h-7 w-7 text-[#8E8E93]" aria-hidden="true" />
                  <p className="mt-2 text-sm font-medium text-[#1D1D1F]">Chưa có địa chỉ nào</p>
                  <p className="mt-1 text-xs text-[#6E6E73]">
                    Thêm địa chỉ ở biểu mẫu bên cạnh để tự động điền khi thanh toán.
                  </p>
                </div>
              ) : (
                myAddresses.map((addr) => (
                <div key={addr.id} className="rounded-2xl border border-[#E5E5EA] bg-white p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#1D1D1F]">{addr.label}</span>
                      {addr.isDefault && <StatusBadge tone="accent">Mặc định</StatusBadge>}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAddress(addr.id)}
                      aria-label="Xóa địa chỉ"
                      className="rounded-full p-1.5 text-[#6E6E73] hover:bg-[#FDECEC] hover:text-[#C9342C]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-2 text-sm text-[#1D1D1F]">
                    {addr.recipientName} · {addr.phone}
                  </p>
                  <p className="mt-0.5 text-xs text-[#6E6E73]">
                    {addr.street}, {addr.district}, {addr.city}
                  </p>
                </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleAddAddress}
              className="rounded-2xl border border-[#E5E5EA] bg-[#FBFBFD] p-5 space-y-3 h-fit"
            >
              <h3 className="text-sm font-semibold text-[#1D1D1F]">Thêm địa chỉ mới</h3>
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Nhãn (Nhà riêng / Công ty)"
                  className="rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm outline-none focus:border-[#0066CC]"
                />
                <input
                  value={addrName}
                  onChange={(e) => setAddrName(e.target.value)}
                  placeholder="Người nhận"
                  className="rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm outline-none focus:border-[#0066CC]"
                />
              </div>
              <input
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                placeholder="Số điện thoại"
                className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm outline-none focus:border-[#0066CC]"
              />
              <input
                required
                value={addrStreet}
                onChange={(e) => setAddrStreet(e.target.value)}
                placeholder="Số nhà, tên đường"
                className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm outline-none focus:border-[#0066CC]"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={addrDistrict}
                  onChange={(e) => setAddrDistrict(e.target.value)}
                  placeholder="Quận / Huyện"
                  className="rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm outline-none focus:border-[#0066CC]"
                />
                <input
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="Tỉnh / Thành phố"
                  className="rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm outline-none focus:border-[#0066CC]"
                />
              </div>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1D1D1F] py-2.5 text-sm font-medium text-white hover:opacity-90"
              >
                <Plus className="h-4 w-4" />
                Lưu địa chỉ
              </button>
            </form>
          </div>
        )}

        {tab === "wishlist" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {wishedBooks.length === 0 ? (
              <p className="col-span-full py-12 text-center text-sm text-[#6E6E73]">
                Bạn chưa lưu cuốn sách nào vào danh sách yêu thích.
              </p>
            ) : (
              wishedBooks.map((b) => (
                <div key={b.id} className="flex gap-4 rounded-2xl border border-[#E5E5EA] p-4">
                  <BookCoverImage src={b.coverUrl} alt={b.title} className="h-24 w-16 rounded-lg" />
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <p className="text-sm font-semibold text-[#1D1D1F]">{b.title}</p>
                      <p className="text-xs text-[#6E6E73]">{formatVND(b.price)}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => addToCart(b.id, 1)}
                        className="rounded-full bg-[#1D1D1F] px-3 py-1.5 text-xs font-medium text-white"
                      >
                        Thêm giỏ
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(b.id)}
                        className="rounded-full border border-[#E5E5EA] px-3 py-1.5 text-xs text-[#6E6E73]"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "tickets" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              {tickets.map((t) => (
                <div key={t.id} className="rounded-2xl border border-[#E5E5EA] p-5">
                  <div className="flex items-center justify-between">
                    <span className="tabular-nums text-xs font-semibold text-[#0066CC]">
                      {t.ticketCode}
                    </span>
                    <StatusBadge tone={t.status === "resolved" ? "success" : "warning"}>
                      {t.status === "resolved" ? "Đã xử lý" : "Đang mở"}
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#1D1D1F]">{t.subject}</p>
                  <div className="mt-3 space-y-2 border-t border-[#F2F2F7] pt-3">
                    {t.messages.map((m) => (
                      <p key={m.id} className="text-xs text-[#424245]">
                        <span className="font-semibold text-[#1D1D1F]">{m.senderName}:</span> {m.body}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (ticketSubject.trim().length < 4 || ticketMsg.trim().length < 6) return;
                createTicket(ticketSubject.trim(), ticketMsg.trim());
                setTicketSubject("");
                setTicketMsg("");
              }}
              className="rounded-2xl border border-[#E5E5EA] bg-[#FBFBFD] p-5 space-y-3 h-fit"
            >
              <h3 className="text-sm font-semibold text-[#1D1D1F]">Gửi yêu cầu hỗ trợ mới</h3>
              <input
                required
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="Tiêu đề yêu cầu"
                className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0066CC]"
              />
              <textarea
                required
                rows={3}
                value={ticketMsg}
                onChange={(e) => setTicketMsg(e.target.value)}
                placeholder="Mô tả chi tiết vấn đề đơn hàng hoặc câu hỏi..."
                className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0066CC]"
              />
              <button
                type="submit"
                className="w-full rounded-full bg-[#0066CC] py-2.5 text-sm font-medium text-white hover:bg-[#0055AD]"
              >
                Gửi ticket
              </button>
            </form>
          </div>
        )}

        {tab === "security" && (
          <form
            onSubmit={handlePasswordChange}
            className="max-w-md rounded-3xl border border-[#E5E5EA] bg-[#FBFBFD] p-6 space-y-4"
          >
            <h3 className="text-base font-semibold text-[#1D1D1F]">Đổi mật khẩu tài khoản</h3>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#1D1D1F]">Mật khẩu mới</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Tối thiểu 8 ký tự"
                className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0066CC]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#1D1D1F]">Xác nhận mật khẩu</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0066CC]"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-[#1D1D1F] px-6 py-2.5 text-sm font-medium text-white hover:opacity-90"
            >
              Cập nhật mật khẩu
            </button>
          </form>
        )}
      </div>

      {/* Printable Invoice Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#1D1D1F]/40" onClick={() => setInvoiceOrder(null)} />
          <div className="relative z-10 w-full max-w-lg rounded-3xl bg-white p-8 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-serif text-xl font-semibold">Mở Trang</p>
                <p className="text-xs text-[#6E6E73]">Hóa đơn điện tử · {invoiceOrder.orderCode}</p>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="no-print rounded-full p-1.5 hover:bg-[#F5F5F7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5 space-y-1 text-xs text-[#424245]">
              <p><strong>Khách hàng:</strong> {invoiceOrder.customerName}</p>
              <p><strong>Điện thoại:</strong> {invoiceOrder.customerPhone}</p>
              <p><strong>Địa chỉ:</strong> {invoiceOrder.shippingAddress}</p>
            </div>
            <table className="mt-5 w-full text-xs">
              <thead className="border-b border-[#E5E5EA] text-left text-[#6E6E73]">
                <tr>
                  <th className="py-2">Sản phẩm</th>
                  <th className="py-2 text-center">SL</th>
                  <th className="py-2 text-right">Thành tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F2F7]">
                {invoiceOrder.items.map((it, i) => (
                  <tr key={i}>
                    <td className="py-2">{it.bookTitle}</td>
                    <td className="py-2 text-center tabular-nums">{it.quantity}</td>
                    <td className="py-2 text-right tabular-nums">{formatVND(it.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 space-y-1 border-t border-[#E5E5EA] pt-3 text-xs">
              <div className="flex justify-between"><span>Tạm tính</span><span className="tabular-nums">{formatVND(invoiceOrder.subtotal)}</span></div>
              <div className="flex justify-between"><span>Giảm giá</span><span className="tabular-nums">-{formatVND(invoiceOrder.discountAmount)}</span></div>
              <div className="flex justify-between"><span>Thuế VAT</span><span className="tabular-nums">{formatVND(invoiceOrder.taxAmount)}</span></div>
              <div className="flex justify-between"><span>Phí vận chuyển</span><span className="tabular-nums">{formatVND(invoiceOrder.shippingFee)}</span></div>
              <div className="flex justify-between pt-2 text-sm font-semibold"><span>Tổng thanh toán</span><span className="tabular-nums">{formatVND(invoiceOrder.totalAmount)}</span></div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1D1D1F] py-2.5 text-sm font-medium text-white"
            >
              <Printer className="h-4 w-4" />
              In / Tải hóa đơn PDF
            </button>
          </div>
        </div>
      )}

      {/* Return Request Modal */}
      {returnOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#1D1D1F]/40" onClick={() => setReturnOrder(null)} />
          <form
            onSubmit={handleReturnSubmit}
            className="relative z-10 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <h3 className="text-base font-semibold text-[#1D1D1F]">
              Yêu cầu đổi trả đơn {returnOrder.orderCode}
            </h3>
            <p className="text-xs text-[#6E6E73]">
              Số tiền hoàn dự kiến:{" "}
              <strong className="tabular-nums text-[#1D1D1F]">{formatVND(returnOrder.totalAmount)}</strong>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[
                "Sách bị cấn góc / rách khi vận chuyển",
                "Giao nhầm tựa sách so với đơn đặt",
                "Sách bị lỗi in ấn hoặc thiếu trang",
                "Đổi ý, không còn nhu cầu sử dụng",
              ].map((tpl) => (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => setReturnReason(tpl)}
                  className="rounded-full border border-[#E5E5EA] bg-[#FBFBFD] px-3 py-1 text-[11px] text-[#424245] hover:border-[#0066CC] hover:text-[#0066CC]"
                >
                  {tpl}
                </button>
              ))}
            </div>
            <textarea
              required
              rows={3}
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              placeholder="Mô tả tình trạng sách hoặc lý do hoàn trả..."
              className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] p-3 text-sm outline-none focus:border-[#0066CC] focus:bg-white"
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setReturnOrder(null)}
                className="rounded-full border border-[#E5E5EA] px-4 py-2 text-xs font-medium"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#0066CC] px-5 py-2 text-xs font-medium text-white"
              >
                Gửi yêu cầu
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
