"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ClipboardCheck,
  Boxes,
  Truck,
  MessageSquare,
  FileBarChart2,
  Printer,
  AlertTriangle,
  Plus,
  X,
  Search,
  Globe,
} from "lucide-react";
import { useBookstore } from "@/components/providers/BookstoreProvider";
import { RoleGate } from "@/components/auth/RoleGate";
import { BookCoverImage } from "@/components/ui/BookCoverImage";
import { ORDER_STATUS_LABELS } from "@/lib/domain";
import { StatusBadge, getOrderTone } from "@/components/ui/StatusBadge";
import { formatDateTime, formatVND } from "@/lib/utils";
import type { Order } from "@/types/bookstore";

export default function StaffPage() {
  return (
    <RoleGate allowedRoles={["staff"]} currentPath="/staff">
      <Suspense fallback={<div className="p-10 text-center text-sm text-[#6E6E73]">Đang tải...</div>}>
        <StaffWorkspace />
      </Suspense>
    </RoleGate>
  );
}

function StaffWorkspace() {
  const {
    orders,
    books,
    users,
    tickets,
    reviews,
    returns,
    stockMovements,
    shiftReports,
    updateOrderStatus,
    assignOrderShipper,
    adjustStock,
    addBook,
    replyTicket,
    closeTicket,
    moderateReview,
    decideReturn,
    addShiftReport,
    pushToast,
  } = useBookstore();

  const [extQuery, setExtQuery] = useState("");
  const [extLoading, setExtLoading] = useState(false);
  const [extResults, setExtResults] = useState<Array<{
    externalId: string;
    isbn: string;
    title: string;
    authorName: string;
    publisherName: string;
    publishYear: number;
    pages: number;
    coverUrl: string;
    description: string;
    source: string;
  }>>([]);

  const handleExternalSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (extQuery.trim().length < 2) return;
    setExtLoading(true);
    try {
      const res = await fetch(`/api/books/external?q=${encodeURIComponent(extQuery.trim())}`);
      const json = await res.json();
      setExtResults(Array.isArray(json.data) ? json.data : []);
      if (!Array.isArray(json.data) || json.data.length === 0) {
        pushToast("Không tìm thấy sách từ Open Library / Google Books.", "info");
      }
    } catch {
      pushToast("Lỗi kết nối API sách bên ngoài.", "error");
    } finally {
      setExtLoading(false);
    }
  };

  const searchParams = useSearchParams();
  const [tab, setTab] = useState<"orders" | "inventory" | "dispatch" | "care" | "shift">("orders");

  useEffect(() => {
    const view = searchParams.get("view");
    if (view === "inventory" || view === "dispatch" || view === "care" || view === "shift") {
      setTab(view);
    } else {
      setTab("orders");
    }
  }, [searchParams]);
  const [slipOrder, setSlipOrder] = useState<Order | null>(null);
  const [stockBookId, setStockBookId] = useState<string>(books[0]?.id ?? "");
  const [stockDelta, setStockDelta] = useState<number>(20);
  const [stockNote, setStockNote] = useState("Nhập bổ sung từ NXB");
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const [shiftName, setShiftName] = useState("Ca chiều (13:00 – 18:00)");
  const [shiftNote, setShiftNote] = useState("");

  const shippers = useMemo(() => users.filter((u) => u.role === "shipper" && u.status === "active"), [users]);
  const lowStockBooks = useMemo(() => books.filter((b) => b.stock <= b.lowStockThreshold), [books]);
  const flaggedReviews = useMemo(() => reviews.filter((r) => r.isFlagged || r.status === "pending"), [reviews]);

  const handleAdjustStock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockBookId || stockDelta === 0) return;
    adjustStock(stockBookId, stockDelta > 0 ? "import" : "export", stockDelta, stockNote);
    setStockNote("Cập nhật kiểm kê");
  };

  const handleShiftSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addShiftReport({
      shiftName,
      ordersConfirmed: orders.filter((o) => o.status !== "pending").length,
      ordersPacked: orders.filter((o) => ["packing", "assigned", "shipping", "delivered"].includes(o.status)).length,
      ticketsResolved: tickets.filter((t) => t.status === "resolved").length,
      codVerifiedTotal: orders
        .filter((o) => o.paymentMethod === "cod" && o.status !== "pending")
        .reduce((s, o) => s + o.codAmount, 0),
      summaryNote: shiftNote || "Vận hành ca làm việc ổn định, đã bàn giao đầy đủ.",
    });
    setShiftNote("");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 rounded-2xl bg-[#F5F5F7] p-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
            {tab === "orders"
              ? "Xử lý đơn hàng"
              : tab === "inventory"
              ? "Kho sách & kiểm kê"
              : tab === "dispatch"
              ? "Điều phối giao hàng"
              : tab === "care"
              ? "Chăm sóc khách hàng"
              : "Báo cáo ca làm việc"}
          </h1>
          <p className="mt-1 text-sm text-[#6E6E73]">
            {tab === "orders"
              ? "Xác nhận đơn, kiểm chứng COD, đóng gói và in phiếu giao hàng."
              : tab === "inventory"
              ? "Theo dõi tồn kho, cảnh báo sắp hết và nhập đầu sách mới."
              : tab === "dispatch"
              ? "Phân công shipper nội bộ hoặc chuyển sang đơn vị vận chuyển."
              : tab === "care"
              ? "Phản hồi ticket khách hàng và kiểm duyệt đánh giá."
              : "Tổng hợp kết quả vận hành và bàn giao cuối ca."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <StatusBadge tone="warning">
              {orders.filter((o) => o.status === "pending").length} đơn chờ xác nhận
            </StatusBadge>
            <StatusBadge tone={lowStockBooks.length > 0 ? "danger" : "success"}>
              {lowStockBooks.length} sách sắp hết / hết hàng
            </StatusBadge>
          </div>
        </div>

        <img
          src="/images/illus-staff.png"
          alt="Minh họa đóng gói sách và phiếu vận hành"
          className="hidden sm:block h-28 w-auto shrink-0 object-contain drop-shadow-sm"
        />
      </div>

      <div className="mt-8">
        {/* Orders Queue */}
        {tab === "orders" && (
          <div className="space-y-6">
            {/* Prominent exception alert banner for failed / returning deliveries */}
            {orders.some((o) => o.status === "delivery_failed" || o.status === "returning") && (
              <div className="rounded-2xl border border-[#F6C8C5] bg-[#FDECEC] p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#C9342C]">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Cảnh báo giao hàng thất bại / đang chuyển hoàn (
                    {orders.filter((o) => o.status === "delivery_failed" || o.status === "returning").length} đơn)
                  </span>
                </div>
                <div className="divide-y divide-[#F6C8C5]/70">
                  {orders
                    .filter((o) => o.status === "delivery_failed" || o.status === "returning")
                    .map((ex) => (
                      <div key={ex.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-0 text-xs">
                        <div>
                          <p className="font-semibold text-[#1D1D1F]">
                            {ex.orderCode} — {ex.customerName} ({ex.shipperName ?? ex.carrierName})
                          </p>
                          <p className="mt-0.5 text-[#C9342C]">
                            Lý do shipper báo: <strong>{ex.failReason ?? "Chưa ghi chú lý do"}</strong>
                          </p>
                        </div>
                        <div className="flex gap-2">
                          {ex.status === "delivery_failed" && (
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(ex.id, "shipping", { failReason: undefined })}
                              className="rounded-lg bg-[#0066CC] px-3 py-1.5 font-medium text-white hover:bg-[#0055AD]"
                            >
                              Hẹn giao lại
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => updateOrderStatus(ex.id, "returned")}
                            className="rounded-lg bg-[#1D1D1F] px-3 py-1.5 font-medium text-white hover:opacity-90"
                          >
                            Xác nhận đã hoàn kho
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            <div className="overflow-x-auto border-y border-[#E5E5EA]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5E5EA] text-xs font-medium text-[#6E6E73]">
                  <tr>
                    <th className="px-5 py-3.5">Mã đơn</th>
                    <th className="px-5 py-3.5">Khách hàng</th>
                    <th className="px-5 py-3.5">Thanh toán</th>
                    <th className="px-5 py-3.5">Tổng tiền</th>
                    <th className="px-5 py-3.5">Trạng thái</th>
                    <th className="px-5 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F2F7]">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#FBFBFD]">
                      <td className="px-5 py-4">
                        <p className="tabular-nums font-semibold text-[#1D1D1F]">{order.orderCode}</p>
                        <p className="text-xs text-[#6E6E73]">{order.routeZone}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-[#1D1D1F]">{order.customerName}</p>
                        <p className="text-xs text-[#6E6E73]">{order.customerPhone}</p>
                      </td>
                      <td className="px-5 py-4 text-xs uppercase text-[#6E6E73]">{order.paymentMethod}</td>
                      <td className="tabular-nums px-5 py-4 font-semibold text-[#1D1D1F]">
                        {formatVND(order.totalAmount)}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge tone={getOrderTone(order.status)}>
                          {ORDER_STATUS_LABELS[order.status]}
                        </StatusBadge>
                        {order.failReason && (
                          <p className="mt-1 max-w-[200px] text-[11px] font-medium text-[#C9342C]">
                            Lý do: {order.failReason}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {order.status === "pending" && (
                            <button
                              type="button"
                              onClick={() =>
                                updateOrderStatus(
                                  order.id,
                                  order.paymentMethod === "cod" ? "cod_verified" : "confirmed"
                                )
                              }
                              className="rounded-full bg-[#0066CC] px-3 py-1.5 text-xs font-medium text-white"
                            >
                              {order.paymentMethod === "cod" ? "Xác nhận COD" : "Xác nhận đơn"}
                            </button>
                          )}
                          {(order.status === "confirmed" || order.status === "cod_verified") && (
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(order.id, "packing")}
                              className="rounded-full bg-[#1D1D1F] px-3 py-1.5 text-xs font-medium text-white"
                            >
                              Đóng gói
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSlipOrder(order)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#E5E5EA] px-3 py-1.5 text-xs font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
                          >
                            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                            Phiếu giao
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Returns handled by Staff */}
            {returns.length > 0 && (
              <div className="rounded-3xl border border-[#E5E5EA] bg-[#FBFBFD] p-6">
                <h2 className="text-base font-semibold text-[#1D1D1F]">Yêu cầu hủy / đổi trả</h2>
                <div className="mt-4 space-y-3">
                  {returns.map((ret) => (
                    <div key={ret.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E5EA] bg-white p-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm">{ret.orderCode}</span>
                          <StatusBadge tone={ret.requiresAdminApproval ? "danger" : "warning"}>
                            {ret.requiresAdminApproval ? "Cần Admin duyệt (>500k)" : "Nhân viên xử lý"}
                          </StatusBadge>
                        </div>
                        <p className="mt-1 text-xs text-[#6E6E73]">{ret.reason}</p>
                        <p className="mt-0.5 text-xs font-medium text-[#1D1D1F]">
                          Hoàn dự kiến: {formatVND(ret.refundAmount)}
                        </p>
                      </div>
                      {ret.status === "requested" && !ret.requiresAdminApproval && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => decideReturn(ret.id, "approved", "Nhân viên xác nhận hợp lệ")}
                            className="rounded-full bg-[#1F7A4C] px-3.5 py-1.5 text-xs font-medium text-white"
                          >
                            Duyệt
                          </button>
                          <button
                            type="button"
                            onClick={() => decideReturn(ret.id, "rejected", "Không đủ điều kiện đổi trả")}
                            className="rounded-full border border-[#E5E5EA] px-3.5 py-1.5 text-xs"
                          >
                            Từ chối
                          </button>
                        </div>
                      )}
                      {ret.status !== "requested" && (
                        <StatusBadge tone="neutral">{ret.status}</StatusBadge>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Inventory & Stocktaking */}
        {tab === "inventory" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-4">
              {lowStockBooks.length > 0 && (
                <div className="flex items-start gap-3 rounded-2xl border border-[#F6C8C5] bg-[#FDECEC] p-4 text-xs text-[#C9342C]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Cảnh báo tồn kho thấp</p>
                    <p className="mt-0.5">
                      {lowStockBooks.map((b) => `${b.title} (${b.stock})`).join(", ")}
                    </p>
                  </div>
                </div>
              )}

              <div className="overflow-x-auto border-y border-[#E5E5EA]">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E5E5EA] text-xs font-medium text-[#6E6E73]">
                    <tr>
                      <th className="px-5 py-3">Đầu sách</th>
                      <th className="px-5 py-3">ISBN</th>
                      <th className="px-5 py-3 text-right">Tồn kho</th>
                      <th className="px-5 py-3">Tình trạng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F2F7]">
                    {books.map((b) => (
                      <tr key={b.id}>
                        <td className="px-5 py-3 font-medium text-[#1D1D1F]">{b.title}</td>
                        <td className="tabular-nums px-5 py-3 text-xs text-[#6E6E73]">{b.isbn}</td>
                        <td className="tabular-nums px-5 py-3 text-right font-semibold">{b.stock}</td>
                        <td className="px-5 py-3">
                          {b.stock === 0 ? (
                            <StatusBadge tone="danger">Hết hàng</StatusBadge>
                          ) : b.stock <= b.lowStockThreshold ? (
                            <StatusBadge tone="warning">Cần nhập thêm</StatusBadge>
                          ) : (
                            <StatusBadge tone="success">Ổn định</StatusBadge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-5">
              <form
                onSubmit={handleAdjustStock}
                className="rounded-3xl border border-[#E5E5EA] bg-[#FBFBFD] p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-[#1D1D1F]">Phiếu nhập / xuất kho</h2>
                <select
                  value={stockBookId}
                  onChange={(e) => setStockBookId(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm"
                >
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} (Tồn: {b.stock})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={stockDelta}
                  onChange={(e) => setStockDelta(Number(e.target.value))}
                  className="tabular-nums w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm"
                />
                <p className="text-[11px] text-[#6E6E73]">Số dương để nhập kho, số âm để xuất/điều chỉnh giảm.</p>
                <input
                  value={stockNote}
                  onChange={(e) => setStockNote(e.target.value)}
                  placeholder="Ghi chú kiểm kê"
                  className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1D1D1F] py-2.5 text-sm font-medium text-white"
                >
                  <Plus className="h-4 w-4" />
                  Ghi nhận biến động
                </button>
              </form>

              <div className="rounded-3xl border border-[#E5E5EA] bg-white p-5">
                <h3 className="text-sm font-semibold text-[#1D1D1F]">Lịch sử nhập xuất gần đây</h3>
                <ul className="mt-3 space-y-2.5">
                  {stockMovements.slice(0, 5).map((m) => (
                    <li key={m.id} className="rounded-xl bg-[#F5F5F7] p-3 text-xs">
                      <div className="flex justify-between font-medium">
                        <span>{m.bookTitle}</span>
                        <span className={m.delta >= 0 ? "text-[#1F7A4C]" : "text-[#C9342C]"}>
                          {m.delta >= 0 ? `+${m.delta}` : m.delta}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[#6E6E73]">{m.note}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-3xl border border-[#E5E5EA] bg-[#FBFBFD] p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-[#0066CC]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#1D1D1F]">
                    Nhập sách từ Open Library / Google Books
                  </h3>
                </div>
                <form onSubmit={handleExternalSearch} className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6E6E73]" aria-hidden="true" />
                    <input
                      value={extQuery}
                      onChange={(e) => setExtQuery(e.target.value)}
                      placeholder="Tên sách hoặc ISBN..."
                      className="w-full rounded-xl border border-[#E5E5EA] bg-white py-2 pl-8 pr-3 text-xs outline-none focus:border-[#0066CC]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={extLoading}
                    className="rounded-xl bg-[#0066CC] px-3.5 py-2 text-xs font-medium text-white disabled:opacity-50"
                  >
                    {extLoading ? "Đang tìm..." : "Tìm"}
                  </button>
                </form>

                {extResults.length > 0 && (
                  <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
                    {extResults.map((item) => (
                      <li key={item.externalId} className="flex items-center gap-3 rounded-xl border border-[#E5E5EA] bg-white p-2.5 text-xs">
                        <BookCoverImage src={item.coverUrl} alt={item.title} className="h-14 w-10 shrink-0 rounded" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-[#1D1D1F]">{item.title}</p>
                          <p className="truncate text-[#6E6E73]">{item.authorName}</p>
                          <p className="text-[10px] text-[#6E6E73]">{item.source} · {item.publishYear}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            addBook({
                              isbn: item.isbn,
                              title: item.title,
                              subtitle: `Ấn phẩm ${item.publishYear}`,
                              authorId: "auth-ext",
                              authorName: item.authorName,
                              publisherId: "pub-ext",
                              publisherName: item.publisherName,
                              categoryId: "cat-1",
                              categorySlug: "van-hoc",
                              categoryName: "Văn học",
                              price: 199000,
                              costPrice: 120000,
                              stock: 25,
                              lowStockThreshold: 8,
                              coverUrl: item.coverUrl,
                              coverTone: "#F5F5F7",
                              pages: item.pages,
                              publishYear: item.publishYear,
                              format: "Bìa mềm",
                              description: item.description,
                              sampleExcerpt: item.description,
                              tableOfContents: ["Chương 1: Giới thiệu", "Chương 2: Nội dung chính"],
                              isFeatured: false,
                              isFlashSale: false,
                              isSlowMoving: false,
                              active: true,
                            })
                          }
                          className="shrink-0 rounded-full bg-[#1D1D1F] px-3 py-1.5 text-[11px] font-medium text-white hover:opacity-90"
                        >
                          Nhập kho
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Dispatch */}
        {tab === "dispatch" && (
          <div className="space-y-4">
            {orders
              .filter((o) => o.status !== "cancelled" && o.status !== "delivered")
              .map((order) => (
                <div
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E5EA] bg-white p-5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums text-sm font-semibold">{order.orderCode}</span>
                      <StatusBadge tone={getOrderTone(order.status)}>
                        {ORDER_STATUS_LABELS[order.status]}
                      </StatusBadge>
                    </div>
                    <p className="mt-1 text-xs text-[#6E6E73]">
                      {order.shippingAddress} · Đang giao: <strong>{order.shipperName ?? order.carrierName}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {shippers.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => assignOrderShipper(order.id, s.id, "Đội giao Mở Trang")}
                        className="rounded-full bg-[#F5F5F7] px-3.5 py-2 text-xs font-medium text-[#1D1D1F] hover:bg-[#1D1D1F] hover:text-white"
                      >
                        Gán {s.fullName}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => assignOrderShipper(order.id, null, "GHN Express")}
                      className="rounded-full border border-[#0066CC] px-3.5 py-2 text-xs font-medium text-[#0066CC] hover:bg-[#EBF3FC]"
                    >
                      Đẩy sang GHN
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}

        {/* Customer Care & Review Moderation */}
        {tab === "care" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="text-base font-semibold">Ticket chăm sóc khách hàng</h2>
              {tickets.map((t) => (
                <div key={t.id} className="rounded-2xl border border-[#E5E5EA] bg-white p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{t.ticketCode} — {t.subject}</span>
                    <StatusBadge tone={t.status === "resolved" ? "success" : "warning"}>
                      {t.status}
                    </StatusBadge>
                  </div>
                  <div className="space-y-1.5 rounded-xl bg-[#F5F5F7] p-3 text-xs">
                    {t.messages.map((m) => (
                      <p key={m.id}>
                        <strong>{m.senderName}:</strong> {m.body}
                      </p>
                    ))}
                  </div>
                  {t.status !== "resolved" && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          "Đã hẹn shipper giao lại trong hôm nay.",
                          "Shop đã tiếp nhận và chuyển bộ phận kiểm tra.",
                          "Cảm ơn bạn đã liên hệ Mở Trang!",
                        ].map((tpl) => (
                          <button
                            key={tpl}
                            type="button"
                            onClick={() => setReplyText((p) => ({ ...p, [t.id]: tpl }))}
                            className="rounded-full border border-[#E5E5EA] bg-[#FBFBFD] px-2.5 py-1 text-[11px] text-[#424245] hover:border-[#0066CC] hover:text-[#0066CC]"
                          >
                            {tpl}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          value={replyText[t.id] ?? ""}
                          onChange={(e) => setReplyText((p) => ({ ...p, [t.id]: e.target.value }))}
                          placeholder="Nhập phản hồi..."
                          className="flex-1 rounded-xl border border-[#E5E5EA] px-3 py-2 text-xs outline-none focus:border-[#0066CC]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!replyText[t.id]?.trim()) return;
                            replyTicket(t.id, replyText[t.id].trim());
                            setReplyText((p) => ({ ...p, [t.id]: "" }));
                          }}
                          className="rounded-xl bg-[#0066CC] px-3.5 py-2 text-xs font-medium text-white"
                        >
                          Trả lời
                        </button>
                        <button
                          type="button"
                          onClick={() => closeTicket(t.id)}
                          className="rounded-xl border border-[#E5E5EA] px-3 py-2 text-xs"
                        >
                          Đóng
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-4">
              <h2 className="text-base font-semibold">Kiểm duyệt đánh giá</h2>
              {reviews.map((r) => (
                <div key={r.id} className="rounded-2xl border border-[#E5E5EA] bg-white p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{r.bookTitle}</span>
                    <StatusBadge tone={r.isFlagged ? "danger" : r.status === "approved" ? "success" : "warning"}>
                      {r.isFlagged ? "Bị gắn cờ" : r.status}
                    </StatusBadge>
                  </div>
                  <p className="text-xs text-[#6E6E73]">{r.userName} · {r.rating}/5 sao</p>
                  <p className="text-sm text-[#1D1D1F]">{r.comment}</p>
                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => moderateReview(r.id, "approved")}
                      className="rounded-full bg-[#E9F5EE] px-3 py-1 text-xs font-medium text-[#1F7A4C]"
                    >
                      Hiển thị
                    </button>
                    <button
                      type="button"
                      onClick={() => moderateReview(r.id, "hidden")}
                      className="rounded-full bg-[#FDECEC] px-3 py-1 text-xs font-medium text-[#C9342C]"
                    >
                      Ẩn vi phạm
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Shift Handover Report */}
        {tab === "shift" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleShiftSubmit}
              className="rounded-3xl border border-[#E5E5EA] bg-[#FBFBFD] p-6 space-y-4 h-fit"
            >
              <h2 className="text-base font-semibold">Tổng hợp báo cáo ca làm việc</h2>
              <input
                value={shiftName}
                onChange={(e) => setShiftName(e.target.value)}
                className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3.5 py-2.5 text-sm"
              />
              <textarea
                rows={4}
                value={shiftNote}
                onChange={(e) => setShiftNote(e.target.value)}
                placeholder="Ghi nhận bàn giao tồn kho, đơn treo, vấn đề COD..."
                className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-full bg-[#1D1D1F] py-2.5 text-sm font-medium text-white"
              >
                Lưu & bàn giao ca
              </button>
            </form>

            <div className="space-y-3">
              {shiftReports.map((s) => (
                <div key={s.id} className="rounded-2xl border border-[#E5E5EA] bg-white p-5">
                  <div className="flex justify-between text-xs text-[#6E6E73]">
                    <span className="font-semibold text-[#1D1D1F]">{s.shiftName}</span>
                    <span>{formatDateTime(s.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#6E6E73]">Nhân viên: {s.staffName}</p>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-xl bg-[#F5F5F7] p-2">
                      <p className="tabular-nums font-semibold">{s.ordersConfirmed}</p>
                      <p className="text-[#6E6E73]">Xác nhận</p>
                    </div>
                    <div className="rounded-xl bg-[#F5F5F7] p-2">
                      <p className="tabular-nums font-semibold">{s.ordersPacked}</p>
                      <p className="text-[#6E6E73]">Đóng gói</p>
                    </div>
                    <div className="rounded-xl bg-[#F5F5F7] p-2">
                      <p className="tabular-nums font-semibold">{s.ticketsResolved}</p>
                      <p className="text-[#6E6E73]">Ticket</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-[#424245]">{s.summaryNote}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Printable Shipping Slip */}
      {slipOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#1D1D1F]/40" onClick={() => setSlipOrder(null)} />
          <div className="relative z-10 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-serif text-lg font-semibold">Phiếu giao hàng — Mở Trang</p>
                <p className="tabular-nums text-xs text-[#6E6E73]">Mã đơn: {slipOrder.orderCode} · {slipOrder.trackingCode}</p>
              </div>
              <button type="button" onClick={() => setSlipOrder(null)} className="no-print rounded-full p-1 hover:bg-[#F5F5F7]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="rounded-2xl border border-dashed border-[#1D1D1F]/30 p-4 text-xs space-y-1.5">
              <p><strong>Người nhận:</strong> {slipOrder.customerName} ({slipOrder.customerPhone})</p>
              <p><strong>Địa chỉ:</strong> {slipOrder.shippingAddress}</p>
              <p><strong>Thu hộ COD:</strong> <strong className="tabular-nums text-sm">{formatVND(slipOrder.codAmount)}</strong></p>
              <p><strong>Số lượng:</strong> {slipOrder.items.reduce((s, i) => s + i.quantity, 0)} cuốn sách</p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1D1D1F] py-2.5 text-sm font-medium text-white"
            >
              <Printer className="h-4 w-4" />
              In phiếu giao
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
