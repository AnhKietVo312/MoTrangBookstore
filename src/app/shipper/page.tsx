"use client";

import React, { useMemo, useRef, useState } from "react";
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
import { calculateCodHeld, calculateShipperCommission, ORDER_STATUS_LABELS } from "@/lib/domain";
import { StatusBadge, getOrderTone } from "@/components/ui/StatusBadge";
import { formatDateTime, formatVND } from "@/lib/utils";
import type { Order } from "@/types/bookstore";

export default function ShipperPage() {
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
  const [proofType, setProofType] = useState<"otp" | "photo" | "signature">("otp");
  const [otpInput, setOtpInput] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [proofNote, setProofNote] = useState("");
  const [failOrder, setFailOrder] = useState<Order | null>(null);
  const [failReason, setFailReason] = useState("Khách không nghe máy");
  const [remitNote, setRemitNote] = useState("");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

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

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#1D1D1F";
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const stopDraw = () => {
    drawingRef.current = false;
  };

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
    if (proofType === "otp" && otpInput.trim() !== proofOrder.deliveryOtp) {
      pushToast(`Mã OTP chưa đúng. (Gợi ý kiểm thử: ${proofOrder.deliveryOtp})`, "error");
      return;
    }
    const signatureDataUrl =
      proofType === "signature" && canvasRef.current ? canvasRef.current.toDataURL() : undefined;

    submitDeliveryProof(
      proofOrder.id,
      {
        type: proofType,
        otpVerified: proofType === "otp",
        photoPreviewUrl: proofType === "photo" ? photoPreview : undefined,
        signatureDataUrl,
        note: proofNote,
        capturedAt: new Date().toISOString(),
      },
      true
    );
    setProofOrder(null);
    setOtpInput("");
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
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      {/* Summary Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
            Điều phối Shipper
          </h1>
          <p className="mt-1 text-sm text-[#6E6E73]">
            Ưu tiên đơn Giao nhanh 2H & cập nhật bằng chứng giao hàng trực tiếp.
          </p>
        </div>
        <StatusBadge tone="accent">Tuyến hoạt động: Quận 1 · Quận 3</StatusBadge>
      </div>

      {/* KPI Strip */}
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E5E5EA] bg-[#FBFBFD] p-5">
          <div className="flex items-center justify-between text-xs text-[#6E6E73]">
            <span>COD đang giữ</span>
            <Wallet className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-semibold text-[#1D1D1F]">
            {formatVND(codHeld)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E5EA] bg-[#FBFBFD] p-5">
          <div className="flex items-center justify-between text-xs text-[#6E6E73]">
            <span>Hoa hồng đã tích lũy</span>
            <CheckCircle2 className="h-4 w-4 text-[#1F7A4C]" aria-hidden="true" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-semibold text-[#1F7A4C]">
            {formatVND(totalCommission)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E5EA] bg-[#FBFBFD] p-5">
          <div className="flex items-center justify-between text-xs text-[#6E6E73]">
            <span>Đơn được phân công</span>
            <Navigation className="h-4 w-4 text-[#0066CC]" aria-hidden="true" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-semibold text-[#1D1D1F]">
            {assignedOrders.length} đơn
          </p>
        </div>
      </div>

      {/* Delivery Stop Cards */}
      <section className="mt-8 space-y-4">
        <h2 className="text-base font-semibold text-[#1D1D1F]">Danh sách lấy & giao theo tuyến</h2>
        {assignedOrders.map((order) => {
          const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            order.shippingAddress
          )}`;
          return (
            <div key={order.id} className="rounded-3xl border border-[#E5E5EA] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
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
                  <p className="mt-2 text-sm font-medium text-[#1D1D1F]">{order.customerName}</p>
                  <p className="mt-0.5 flex items-start gap-1.5 text-xs text-[#6E6E73]">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {order.shippingAddress}
                  </p>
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

              {/* Quick contact actions */}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[#F2F2F7] pt-3">
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F7] px-3.5 py-1.5 text-xs font-medium text-[#1D1D1F] hover:bg-[#EAEAEF]"
                >
                  <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                  Dẫn đường
                </a>
                <a
                  href={`tel:${order.customerPhone}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F7] px-3.5 py-1.5 text-xs font-medium text-[#1D1D1F] hover:bg-[#EAEAEF]"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  Gọi {order.customerPhone}
                </a>
                <a
                  href={`sms:${order.customerPhone}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F7] px-3.5 py-1.5 text-xs font-medium text-[#1D1D1F] hover:bg-[#EAEAEF]"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Nhắn tin
                </a>
              </div>

              {/* Workflow actions */}
              <div className="mt-4 flex flex-wrap gap-2">
                {order.status === "assigned" && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, "shipping")}
                      className="rounded-full bg-[#0066CC] px-4 py-2 text-xs font-medium text-white hover:bg-[#0055AD]"
                    >
                      Nhận đơn & Bắt đầu giao
                    </button>
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, "packing", { shipperId: undefined, shipperName: undefined })}
                      className="rounded-full border border-[#E5E5EA] px-4 py-2 text-xs font-medium text-[#6E6E73] hover:bg-[#F5F5F7]"
                    >
                      Từ chối đơn
                    </button>
                  </>
                )}

                {order.status === "shipping" && (
                  <>
                    <button
                      type="button"
                      onClick={() => setProofOrder(order)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1F7A4C] px-4 py-2 text-xs font-medium text-white hover:opacity-90"
                    >
                      <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                      Giao thành công (Bằng chứng)
                    </button>
                    <button
                      type="button"
                      onClick={() => setFailOrder(order)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#FDECEC] px-4 py-2 text-xs font-medium text-[#C9342C]"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      Báo giao thất bại
                    </button>
                  </>
                )}

                {order.status === "delivery_failed" && (
                  <button
                    type="button"
                    onClick={() => updateOrderStatus(order.id, "returning")}
                    className="rounded-full bg-[#FEF5E7] px-4 py-2 text-xs font-medium text-[#B45309]"
                  >
                    Chuyển hoàn về kho
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* COD Remittance Section */}
      <section className="mt-10 rounded-3xl border border-[#E5E5EA] bg-[#FBFBFD] p-6">
        <h2 className="text-base font-semibold text-[#1D1D1F]">Nộp quỹ COD & lịch sử đối soát</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            value={remitNote}
            onChange={(e) => setRemitNote(e.target.value)}
            placeholder="Ghi chú nộp quỹ (VD: Chuyển khoản VietQR ca chiều)"
            className="flex-1 rounded-xl border border-[#E5E5EA] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0066CC]"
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
            className="rounded-full bg-[#1D1D1F] px-5 py-2.5 text-sm font-medium text-white disabled:opacity-40"
          >
            Nộp quỹ {formatVND(codHeld)}
          </button>
        </div>

        <div className="mt-5 space-y-2">
          {myRemittances.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between rounded-xl border border-[#E5E5EA] bg-white px-4 py-3 text-xs">
              <div>
                <span className="font-semibold text-[#1D1D1F] tabular-nums">{formatVND(r.amount)}</span>
                <span className="ml-2 text-[#6E6E73]">{formatDateTime(r.createdAt)}</span>
                <p className="text-[#6E6E73]">{r.note}</p>
              </div>
              <StatusBadge tone={r.status === "confirmed" ? "success" : r.status === "disputed" ? "danger" : "warning"}>
                {r.status === "confirmed" ? "Đã đối soát" : r.status === "disputed" ? "Chênh lệch" : "Chờ duyệt"}
              </StatusBadge>
            </div>
          ))}
        </div>
      </section>

      {/* Delivery Proof Modal */}
      {proofOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#1D1D1F]/40" onClick={() => setProofOrder(null)} />
          <div className="relative z-10 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Xác nhận giao đơn {proofOrder.orderCode}</h3>
              <button type="button" onClick={() => setProofOrder(null)} className="rounded-full p-1 hover:bg-[#F5F5F7]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { key: "otp", label: "Mã OTP" },
                { key: "photo", label: "Ảnh chụp" },
                { key: "signature", label: "Chữ ký" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setProofType(t.key as typeof proofType)}
                  className={`rounded-xl border py-2 text-xs font-medium ${
                    proofType === t.key ? "border-[#0066CC] bg-[#EBF3FC] text-[#0055AD]" : "border-[#E5E5EA]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {proofType === "otp" && (
              <div>
                <label className="mb-1 block text-xs text-[#6E6E73]">
                  Nhập mã OTP từ khách (Demo: <strong>{proofOrder.deliveryOtp}</strong>)
                </label>
                <input
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  maxLength={4}
                  placeholder="4 chữ số OTP"
                  className="tabular-nums w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2.5 text-center text-lg font-semibold tracking-widest outline-none focus:border-[#0066CC]"
                />
              </div>
            )}

            {proofType === "photo" && (
              <div className="space-y-2">
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="text-xs" />
                {photoPreview && (
                  <img src={photoPreview} alt="Bằng chứng giao hàng" className="h-40 w-full rounded-xl object-cover" />
                )}
              </div>
            )}

            {proofType === "signature" && (
              <div>
                <p className="mb-1 text-xs text-[#6E6E73]">Khách ký trực tiếp vào khung bên dưới:</p>
                <canvas
                  ref={canvasRef}
                  width={360}
                  height={140}
                  onPointerDown={startDraw}
                  onPointerMove={draw}
                  onPointerUp={stopDraw}
                  onPointerLeave={stopDraw}
                  className="w-full touch-none rounded-xl border border-[#E5E5EA] bg-[#FBFBFD]"
                />
              </div>
            )}

            <input
              value={proofNote}
              onChange={(e) => setProofNote(e.target.value)}
              placeholder="Ghi chú giao hàng (tùy chọn)"
              className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2 text-sm outline-none focus:border-[#0066CC]"
            />

            <button
              type="button"
              onClick={handleCompleteDelivery}
              className="w-full rounded-full bg-[#1F7A4C] py-2.5 text-sm font-medium text-white hover:opacity-90"
            >
              Hoàn tất giao hàng
            </button>
          </div>
        </div>
      )}

      {/* Failed Delivery Modal */}
      {failOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#1D1D1F]/40" onClick={() => setFailOrder(null)} />
          <form onSubmit={handleFailSubmit} className="relative z-10 w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-semibold">Ghi nhận giao thất bại ({failOrder.orderCode})</h3>
            <select
              value={failReason}
              onChange={(e) => setFailReason(e.target.value)}
              className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2.5 text-sm"
            >
              <option>Khách không nghe máy</option>
              <option>Khách hẹn giao lại ngày mai</option>
              <option>Sai địa chỉ giao hàng</option>
              <option>Khách từ chối nhận hàng</option>
            </select>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setFailOrder(null)} className="rounded-full border border-[#E5E5EA] px-4 py-2 text-xs">
                Hủy
              </button>
              <button type="submit" className="rounded-full bg-[#C9342C] px-4 py-2 text-xs font-medium text-white">
                Lưu trạng thái
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
