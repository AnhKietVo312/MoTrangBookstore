"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  MapPin,
  Phone,
  MessageCircle,
  Camera,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  Navigation,
  X,
} from "lucide-react";
import { useBookstore } from "@/components/providers/BookstoreProvider";
import { RoleGate } from "@/components/auth/RoleGate";
import { calculateCodHeld, calculateShipperCommission, ORDER_STATUS_LABELS } from "@/lib/domain";
import { StatusBadge, getOrderTone } from "@/components/ui/StatusBadge";
import { formatDateTime, formatVND } from "@/lib/utils";
import type { Order } from "@/types/bookstore";

export default function ShipperPage() {
  return (
    <RoleGate allowedRoles={["shipper"]} currentPath="/shipper">
      <Suspense fallback={<div className="p-10 text-center text-sm text-[#6E6E73]">Đang tải...</div>}>
        <ShipperConsole />
      </Suspense>
    </RoleGate>
  );
}

function ShipperConsole() {
  const searchParams = useSearchParams();
  const [view, setView] = useState<"routes" | "cod">("routes");
  useEffect(() => {
    setView(searchParams.get("view") === "cod" ? "cod" : "routes");
  }, [searchParams]);

  const {
    currentUser,
    orders,
    codRemittances,
    updateOrderStatus,
    submitDeliveryProof,
    submitCodRemittance,
    pushToast,
  } = useBookstore();

  const [proofOrder, setProofOrder] = useState<Order | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [proofNote, setProofNote] = useState("");
  const [failOrder, setFailOrder] = useState<Order | null>(null);
  const [failReason, setFailReason] = useState("Khách không nghe máy");
  const [remitNote, setRemitNote] = useState("");

  const activeShipperId = currentUser.role === "shipper" ? currentUser.id : "usr-shipper";

  const assignedOrders = useMemo(
    () =>
      orders
        .filter((o) => o.shipperId === activeShipperId)
        .sort((a, b) => (a.priority === "express" ? -1 : 1) - (b.priority === "express" ? -1 : 1)),
    [orders, activeShipperId]
  );

  const myRemittances = useMemo(
    () => codRemittances.filter((r) => r.shipperId === activeShipperId),
    [codRemittances, activeShipperId]
  );

  const confirmedRemitted = myRemittances
    .filter((r) => r.status === "confirmed")
    .reduce((s, r) => s + r.amount, 0);

  const codHeld = calculateCodHeld(orders, activeShipperId, confirmedRemitted);
  const deliveredOrders = assignedOrders.filter((o) => o.status === "delivered");
  const totalCommission = deliveredOrders.reduce((s, o) => s + calculateShipperCommission(o), 0);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      pushToast("Vui lòng chọn tệp hình ảnh hợp lệ.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleCompleteDelivery = () => {
    if (!proofOrder) return;
    if (!photoPreview) {
      pushToast("Vui lòng chụp hoặc tải ảnh giao hàng làm bằng chứng.", "error");
      return;
    }

    submitDeliveryProof(
      proofOrder.id,
      {
        type: "photo",
        photoPreviewUrl: photoPreview,
        note: proofNote,
        capturedAt: new Date().toISOString(),
      },
      true
    );
    setProofOrder(null);
    setPhotoPreview("");
    setProofNote("");
  };

  const handleFailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!failOrder) return;
    updateOrderStatus(failOrder.id, "delivery_failed", {
      failReason,
      nextAttemptAt: new Date(Date.now() + 86400000).toISOString(),
    });
    setFailOrder(null);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-5 rounded-2xl bg-[#F5F5F7] p-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <span className="text-xs font-medium text-[#0055AD]">Tuyến: Quận 1 · Quận 3</span>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#1D1D1F]">
            {view === "routes" ? "Tuyến giao hàng hôm nay" : "Quỹ thu hộ COD & hoa hồng"}
          </h1>
          <p className="mt-1 text-sm text-[#6E6E73]">
            {view === "routes"
              ? "Ưu tiên đơn giao nhanh 2H — chụp ảnh gói hàng để xác nhận hoàn tất."
              : "Theo dõi tiền mặt đang giữ, gửi phiếu nộp quỹ và xem thu nhập hoa hồng."}
          </p>
        </div>
        <img
          src="/images/illus-shipper.png"
          alt="Minh họa giao sách nhanh"
          className="hidden sm:block h-24 w-auto shrink-0 object-contain drop-shadow-sm"
        />
      </div>

      {/* Unified hairline KPI bar */}
      <div className="grid grid-cols-1 divide-y divide-[#E5E5EA] border-b border-[#E5E5EA] sm:grid-cols-3 sm:divide-y-0 sm:divide-x">
        <div className="py-5 sm:pr-6">
          <div className="flex items-center gap-1.5 text-xs text-[#6E6E73]">
            <Wallet className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
            <span>COD đang giữ</span>
          </div>
          <p className="tabular-nums mt-1.5 text-2xl font-semibold text-[#1D1D1F]">
            {formatVND(codHeld)}
          </p>
        </div>
        <div className="py-5 sm:px-6">
          <div className="flex items-center gap-1.5 text-xs text-[#6E6E73]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#1F7A4C]" aria-hidden="true" />
            <span>Hoa hồng tích lũy</span>
          </div>
          <p className="tabular-nums mt-1.5 text-2xl font-semibold text-[#1F7A4C]">
            {formatVND(totalCommission)}
          </p>
        </div>
        <div className="py-5 sm:pl-6">
          <div className="flex items-center gap-1.5 text-xs text-[#6E6E73]">
            <Navigation className="h-3.5 w-3.5 text-[#0066CC]" aria-hidden="true" />
            <span>Đơn được phân công</span>
          </div>
          <p className="tabular-nums mt-1.5 text-2xl font-semibold text-[#1D1D1F]">
            {assignedOrders.length} đơn
          </p>
        </div>
      </div>

      {/* Delivery Stop List — clean hairline ledger instead of heavy card stack */}
      {view === "routes" && (
        <section className="mt-6 divide-y divide-[#E5E5EA]">
          {assignedOrders.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#6E6E73]">
              Hiện chưa có đơn hàng nào được phân công cho bạn.
            </p>
          ) : (
            assignedOrders.map((order, idx) => {
              const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                order.shippingAddress
              )}`;
              return (
                <article key={order.id} className="py-6 first:pt-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex gap-3.5">
                      <span className="tabular-nums mt-0.5 text-sm font-semibold text-[#8E8E93]">
                        0{idx + 1}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="tabular-nums text-sm font-semibold text-[#1D1D1F]">
                            {order.orderCode}
                          </span>
                          <StatusBadge tone={getOrderTone(order.status)}>
                            {ORDER_STATUS_LABELS[order.status]}
                          </StatusBadge>
                          {order.priority === "express" && (
                            <StatusBadge tone="danger">Ưu tiên 2H</StatusBadge>
                          )}
                        </div>
                        <p className="mt-1.5 text-sm font-medium text-[#1D1D1F]">
                          {order.customerName}
                        </p>
                        <p className="mt-0.5 flex items-start gap-1.5 text-xs text-[#6E6E73]">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {order.shippingAddress}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-[11px] text-[#6E6E73]">
                        {order.paymentMethod === "cod" ? "Thu hộ COD" : "Đã thanh toán online"}
                      </p>
                      <p className="tabular-nums text-base font-semibold text-[#1D1D1F]">
                        {order.paymentMethod === "cod" ? formatVND(order.codAmount) : "0 ₫"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pl-8">
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={mapUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0066CC] hover:underline"
                      >
                        <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                        Dẫn đường
                      </a>
                      <span className="text-[#D2D2D7]">|</span>
                      <a
                        href={`tel:${order.customerPhone}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D1D1F] hover:text-[#0066CC]"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        {order.customerPhone}
                      </a>
                      <span className="text-[#D2D2D7]">|</span>
                      <a
                        href={`sms:${order.customerPhone}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D1D1F] hover:text-[#0066CC]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Nhắn tin
                      </a>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {order.status === "assigned" && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateOrderStatus(order.id, "shipping")}
                            className="rounded-lg bg-[#0066CC] px-4 py-2 text-xs font-medium text-white hover:bg-[#0055AD]"
                          >
                            Nhận đơn & bắt đầu giao
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateOrderStatus(order.id, "packing", {
                                shipperId: undefined,
                                shipperName: undefined,
                              })
                            }
                            className="rounded-lg border border-[#E5E5EA] px-3.5 py-2 text-xs font-medium text-[#6E6E73] hover:bg-[#F5F5F7]"
                          >
                            Từ chối
                          </button>
                        </>
                      )}

                      {order.status === "shipping" && (
                        <>
                          <button
                            type="button"
                            onClick={() => setProofOrder(order)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F7A4C] px-4 py-2 text-xs font-medium text-white hover:opacity-90"
                          >
                            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                            Chụp ảnh xác nhận giao
                          </button>
                          <button
                            type="button"
                            onClick={() => setFailOrder(order)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#F6C8C5] bg-[#FDECEC] px-3.5 py-2 text-xs font-medium text-[#C9342C]"
                          >
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                            Giao thất bại
                          </button>
                        </>
                      )}

                      {order.status === "delivery_failed" && (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, "returning")}
                          className="rounded-lg bg-[#FEF5E7] px-3.5 py-2 text-xs font-medium text-[#B45309]"
                        >
                          Chuyển hoàn về kho
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {/* COD Remittance View */}
      {view === "cod" && (
        <section className="mt-8 space-y-6">
          <div className="rounded-2xl bg-[#FBFBFD] border border-[#E5E5EA] p-6">
            <h2 className="text-sm font-semibold text-[#1D1D1F]">Tạo phiếu nộp quỹ COD</h2>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                value={remitNote}
                onChange={(e) => setRemitNote(e.target.value)}
                placeholder="Ghi chú nộp quỹ (VD: Chuyển khoản ca chiều)"
                className="flex-1 rounded-lg border border-[#E5E5EA] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0066CC]"
              />
              <button
                type="button"
                disabled={codHeld <= 0}
                onClick={() => {
                  const codes = deliveredOrders
                    .filter((o) => o.paymentMethod === "cod" && o.codCollected)
                    .map((o) => o.orderCode);
                  submitCodRemittance(codHeld, codes, remitNote || "Nộp tiền COD thu hộ");
                  setRemitNote("");
                }}
                className="rounded-lg bg-[#1D1D1F] px-5 py-2.5 text-sm font-medium text-white disabled:opacity-40"
              >
                Nộp quỹ {formatVND(codHeld)}
              </button>
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold text-[#1D1D1F]">Lịch sử nộp quỹ</h3>
            <div className="divide-y divide-[#E5E5EA] border-y border-[#E5E5EA]">
              {myRemittances.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between py-4 text-xs">
                  <div>
                    <span className="tabular-nums text-sm font-semibold text-[#1D1D1F]">
                      {formatVND(r.amount)}
                    </span>
                    <span className="ml-2 text-[#6E6E73]">{formatDateTime(r.createdAt)}</span>
                    <p className="mt-0.5 text-[#6E6E73]">{r.note}</p>
                  </div>
                  <StatusBadge tone={r.status === "confirmed" ? "success" : r.status === "disputed" ? "danger" : "warning"}>
                    {r.status === "confirmed" ? "Đã đối soát" : r.status === "disputed" ? "Chênh lệch" : "Chờ duyệt"}
                  </StatusBadge>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Photo-only Delivery Proof Modal */}
      {proofOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#1D1D1F]/40" onClick={() => setProofOrder(null)} />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#1D1D1F]">
                Chụp ảnh xác nhận đơn {proofOrder.orderCode}
              </h3>
              <button
                type="button"
                onClick={() => setProofOrder(null)}
                aria-label="Đóng"
                className="rounded-lg p-1 hover:bg-[#F5F5F7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#C7C7CC] bg-[#FBFBFD] px-4 py-8 text-center transition-colors hover:border-[#0066CC]">
              <Camera className="h-8 w-8 text-[#6E6E73]" strokeWidth={1.5} aria-hidden="true" />
              <span className="mt-2 text-sm font-medium text-[#1D1D1F]">
                Chụp ảnh hoặc tải ảnh từ thiết bị
              </span>
              <span className="mt-0.5 text-xs text-[#6E6E73]">
                Bắt buộc có ảnh chụp gói hàng / điểm giao
              </span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoUpload}
                className="sr-only"
              />
            </label>

            {photoPreview && (
              <img
                src={photoPreview}
                alt="Ảnh bằng chứng giao hàng"
                className="h-48 w-full rounded-xl border border-[#E5E5EA] object-cover"
              />
            )}

            <input
              value={proofNote}
              onChange={(e) => setProofNote(e.target.value)}
              placeholder="Ghi chú giao hàng (VD: Đã gửi lễ tân)"
              className="w-full rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2.5 text-sm outline-none focus:border-[#0066CC] focus:bg-white"
            />

            <button
              type="button"
              onClick={handleCompleteDelivery}
              className="w-full rounded-lg bg-[#1F7A4C] py-2.5 text-sm font-medium text-white hover:opacity-90"
            >
              Xác nhận giao thành công
            </button>
          </div>
        </div>
      )}

      {/* Failed Delivery Modal */}
      {failOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#1D1D1F]/40" onClick={() => setFailOrder(null)} />
          <form onSubmit={handleFailSubmit} className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-semibold">Ghi nhận giao thất bại ({failOrder.orderCode})</h3>
            <p className="text-xs text-[#6E6E73]">
              Lý do này sẽ được gửi thông báo ngay tới Nhân viên phụ trách và Khách hàng.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[
                "Khách không nghe máy",
                "Thuê bao không liên lạc được",
                "Khách hẹn giao lại ngày mai",
                "Sai địa chỉ giao hàng",
                "Khách từ chối nhận hàng",
              ].map((tpl) => (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => setFailReason(tpl)}
                  className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                    failReason === tpl
                      ? "border-[#C9342C] bg-[#FDECEC] font-medium text-[#C9342C]"
                      : "border-[#E5E5EA] bg-[#FBFBFD] text-[#424245] hover:bg-[#F5F5F7]"
                  }`}
                >
                  {tpl}
                </button>
              ))}
            </div>
            <input
              value={failReason}
              onChange={(e) => setFailReason(e.target.value)}
              placeholder="Hoặc nhập lý do chi tiết..."
              className="w-full rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2.5 text-sm outline-none focus:border-[#0066CC] focus:bg-white"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setFailOrder(null)} className="rounded-lg border border-[#E5E5EA] px-4 py-2 text-xs">
                Hủy
              </button>
              <button type="submit" className="rounded-lg bg-[#C9342C] px-4 py-2 text-xs font-medium text-white">
                Gửi thông báo & lưu
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
