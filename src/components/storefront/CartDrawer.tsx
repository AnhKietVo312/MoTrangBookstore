"use client";

import React, { useMemo, useState } from "react";
import { X, Minus, Plus, Trash2, Tag, ShieldCheck, ShoppingBag } from "lucide-react";
import { useBookstore } from "@/components/providers/BookstoreProvider";
import { calculateOrderTotals, evaluateVoucher } from "@/lib/domain";
import { createOrderSchema } from "@/lib/validators";
import { formatVND } from "@/lib/utils";
import type { PaymentMethod } from "@/types/bookstore";

const PAYMENT_OPTIONS: { value: PaymentMethod; label: string; desc: string }[] = [
  { value: "cod", label: "Thanh toán khi nhận hàng (COD)", desc: "Kiểm tra sách trước khi thanh toán" },
  { value: "bank_transfer", label: "Chuyển khoản ngân hàng", desc: "VietQR xác nhận tự động" },
  { value: "vnpay", label: "VNPay", desc: "Thẻ nội địa / QR VNPay" },
  { value: "momo", label: "Ví MoMo", desc: "Thanh toán nhanh qua ứng dụng" },
  { value: "card", label: "Thẻ quốc tế", desc: "Visa / Mastercard" },
];

export function CartDrawer() {
  const {
    cart,
    books,
    promotions,
    config,
    currentUser,
    addresses,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    placeOrder,
  } = useBookstore();

  const [step, setStep] = useState<"cart" | "checkout">("cart");
  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<string>("");
  const [voucherError, setVoucherError] = useState<string>("");

  const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [customerName, setCustomerName] = useState(defaultAddr?.recipientName ?? currentUser.fullName);
  const [customerPhone, setCustomerPhone] = useState(defaultAddr?.phone ?? currentUser.phone);
  const [customerEmail, setCustomerEmail] = useState(currentUser.email);
  const [shippingAddress, setShippingAddress] = useState(
    defaultAddr ? `${defaultAddr.street}, ${defaultAddr.district}, ${defaultAddr.city}` : ""
  );
  const [priority, setPriority] = useState<"normal" | "express">("normal");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");

  const detailedItems = useMemo(
    () =>
      cart
        .map((c) => {
          const book = books.find((b) => b.id === c.bookId);
          return book ? { ...c, book, lineTotal: book.price * c.quantity } : null;
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [cart, books]
  );

  const subtotal = useMemo(
    () => detailedItems.reduce((s, i) => s + i.lineTotal, 0),
    [detailedItems]
  );

  const promoObj = useMemo(
    () =>
      appliedVoucher
        ? promotions.find((p) => p.code.toUpperCase() === appliedVoucher.toUpperCase())
        : undefined,
    [appliedVoucher, promotions]
  );

  const voucherEval = useMemo(
    () => (appliedVoucher ? evaluateVoucher(promoObj, subtotal) : { valid: true, discount: 0 }),
    [appliedVoucher, promoObj, subtotal]
  );

  const totals = useMemo(
    () =>
      calculateOrderTotals({
        subtotal,
        discountAmount: voucherEval.valid ? voucherEval.discount : 0,
        priority,
        config,
      }),
    [subtotal, voucherEval, priority, config]
  );

  if (!cartOpen) return null;

  const handleApplyVoucher = () => {
    const code = voucherInput.trim().toUpperCase();
    if (!code) {
      setAppliedVoucher("");
      setVoucherError("");
      return;
    }
    const found = promotions.find((p) => p.code.toUpperCase() === code);
    const result = evaluateVoucher(found, subtotal);
    if (!result.valid) {
      setVoucherError(result.reason ?? "Mã không hợp lệ.");
      setAppliedVoucher("");
      return;
    }
    setVoucherError("");
    setAppliedVoucher(code);
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const parsed = createOrderSchema.safeParse({
      customerName,
      customerPhone,
      customerEmail,
      shippingAddress,
      priority,
      paymentMethod,
      voucherCode: appliedVoucher || undefined,
      note: note || undefined,
      items: cart,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Thông tin đặt hàng chưa hợp lệ.");
      return;
    }

    const res = placeOrder({
      customerName,
      customerPhone,
      customerEmail,
      shippingAddress,
      priority,
      paymentMethod,
      voucherCode: appliedVoucher || undefined,
      note: note || undefined,
    });

    if (!res.ok) {
      setFormError(res.error ?? "Không thể tạo đơn hàng.");
      return;
    }

    setStep("cart");
    setAppliedVoucher("");
    setVoucherInput("");
    setNote("");
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-[#1D1D1F]/35 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Giỏ hàng và thanh toán"
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#E5E5EA] px-6 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[#1D1D1F]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#1D1D1F]">
              {step === "cart" ? "Giỏ hàng" : "Thanh toán"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setCartOpen(false);
              setStep("cart");
            }}
            aria-label="Đóng giỏ hàng"
            className="rounded-full p-1.5 text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {detailedItems.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <ShoppingBag className="mb-3 h-10 w-10 text-[#C7C7CC]" strokeWidth={1.3} aria-hidden="true" />
              <p className="text-sm font-medium text-[#1D1D1F]">Giỏ hàng của bạn đang trống</p>
              <p className="mt-1 text-xs text-[#6E6E73]">Hãy chọn những tựa sách yêu thích để bắt đầu.</p>
            </div>
          ) : step === "cart" ? (
            <div className="space-y-5">
              <ul className="divide-y divide-[#E5E5EA]">
                {detailedItems.map(({ book, quantity, lineTotal }) => (
                  <li key={book.id} className="flex gap-4 py-4 first:pt-0">
                    <img
                      src={book.coverUrl}
                      alt={book.title}
                      className="h-20 w-14 shrink-0 rounded-lg border border-[#E5E5EA] object-cover"
                    />
                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div>
                        <p className="truncate text-sm font-medium text-[#1D1D1F]">{book.title}</p>
                        <p className="text-xs text-[#6E6E73]">{book.authorName}</p>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-full border border-[#E5E5EA] bg-[#F5F5F7]">
                          <button
                            type="button"
                            onClick={() => updateCartQty(book.id, quantity - 1)}
                            aria-label="Giảm số lượng"
                            className="p-1.5 text-[#1D1D1F] hover:opacity-70"
                          >
                            <Minus className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <span className="tabular-nums min-w-6 text-center text-xs font-medium">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(book.id, quantity + 1)}
                            aria-label="Tăng số lượng"
                            className="p-1.5 text-[#1D1D1F] hover:opacity-70"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="tabular-nums text-sm font-semibold text-[#1D1D1F]">
                            {formatVND(lineTotal)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeFromCart(book.id)}
                            aria-label={`Xóa ${book.title}`}
                            className="rounded-full p-1 text-[#6E6E73] hover:bg-[#FDECEC] hover:text-[#C9342C]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Voucher box */}
              <div className="rounded-2xl border border-[#E5E5EA] bg-[#F5F5F7] p-4">
                <label className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#1D1D1F]">
                  <Tag className="h-3.5 w-3.5 text-[#0066CC]" aria-hidden="true" />
                  Mã giảm giá
                </label>
                <div className="flex gap-2">
                  <input
                    value={voucherInput}
                    onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                    placeholder="VD: MOTRANG15, DOCSACH50"
                    className="flex-1 rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-xs text-[#1D1D1F] outline-none focus:border-[#0066CC]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyVoucher}
                    className="rounded-xl bg-[#1D1D1F] px-3.5 py-2 text-xs font-medium text-white hover:opacity-90"
                  >
                    Áp dụng
                  </button>
                </div>
                {voucherError && <p className="mt-2 text-xs text-[#C9342C]">{voucherError}</p>}
                {appliedVoucher && voucherEval.valid && (
                  <p className="mt-2 text-xs font-medium text-[#1F7A4C]">
                    Đã áp dụng {appliedVoucher}: giảm {formatVND(voucherEval.discount)}
                  </p>
                )}
              </div>

              {/* Delivery speed */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#1D1D1F]">Tùy chọn giao hàng</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPriority("normal")}
                    className={`rounded-xl border px-3 py-2.5 text-left text-xs transition-colors ${
                      priority === "normal"
                        ? "border-[#0066CC] bg-[#EBF3FC] text-[#0055AD]"
                        : "border-[#E5E5EA] bg-white text-[#1D1D1F]"
                    }`}
                  >
                    <p className="font-semibold">Tiêu chuẩn</p>
                    <p className="mt-0.5 text-[11px] opacity-80">
                      Miễn phí từ {formatVND(config.freeShippingThreshold)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriority("express")}
                    className={`rounded-xl border px-3 py-2.5 text-left text-xs transition-colors ${
                      priority === "express"
                        ? "border-[#0066CC] bg-[#EBF3FC] text-[#0055AD]"
                        : "border-[#E5E5EA] bg-white text-[#1D1D1F]"
                    }`}
                  >
                    <p className="font-semibold">Giao nhanh 2H</p>
                    <p className="mt-0.5 text-[11px] opacity-80">
                      {formatVND(config.expressShippingFee)}
                    </p>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              {formError && (
                <div className="rounded-xl border border-[#F6C8C5] bg-[#FDECEC] px-3.5 py-2.5 text-xs text-[#C9342C]">
                  {formError}
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-medium text-[#1D1D1F]">Họ tên người nhận</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2.5 text-sm outline-none focus:border-[#0066CC] focus:bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1D1D1F]">Số điện thoại</label>
                  <input
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0901234567"
                    className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2.5 text-sm outline-none focus:border-[#0066CC] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1D1D1F]">Email</label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2.5 text-sm outline-none focus:border-[#0066CC] focus:bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#1D1D1F]">Địa chỉ giao hàng</label>
                <textarea
                  required
                  rows={2}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Số nhà, đường, quận/huyện, thành phố"
                  className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2.5 text-sm outline-none focus:border-[#0066CC] focus:bg-white"
                />
              </div>
              <div>
                <p className="mb-2 text-xs font-medium text-[#1D1D1F]">Phương thức thanh toán</p>
                <div className="space-y-2">
                  {PAYMENT_OPTIONS.filter((opt) => config.paymentGateways[opt.value]).map((opt) => (
                    <label
                      key={opt.value}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs transition-colors ${
                        paymentMethod === opt.value
                          ? "border-[#0066CC] bg-[#EBF3FC]"
                          : "border-[#E5E5EA] bg-white hover:bg-[#F5F5F7]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === opt.value}
                        onChange={() => setPaymentMethod(opt.value)}
                        className="mt-0.5 accent-[#0066CC]"
                      />
                      <div>
                        <p className="font-semibold text-[#1D1D1F]">{opt.label}</p>
                        <p className="text-[#6E6E73]">{opt.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#1D1D1F]">Ghi chú giao hàng</label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Giao giờ hành chính, gọi trước khi đến"
                  className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2.5 text-sm outline-none focus:border-[#0066CC] focus:bg-white"
                />
              </div>
            </form>
          )}
        </div>

        {detailedItems.length > 0 && (
          <div className="border-t border-[#E5E5EA] bg-[#FBFBFD] px-6 py-4 space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#6E6E73]">
                <span>Tạm tính</span>
                <span className="tabular-nums">{formatVND(totals.subtotal)}</span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-[#1F7A4C]">
                  <span>Giảm giá ({appliedVoucher})</span>
                  <span className="tabular-nums">-{formatVND(totals.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#6E6E73]">
                <span>Thuế VAT ({config.vatPercent}%)</span>
                <span className="tabular-nums">{formatVND(totals.taxAmount)}</span>
              </div>
              <div className="flex justify-between text-[#6E6E73]">
                <span>Phí vận chuyển</span>
                <span className="tabular-nums">
                  {totals.shippingFee === 0 ? "Miễn phí" : formatVND(totals.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E5E5EA] pt-2 text-sm font-semibold text-[#1D1D1F]">
                <span>Tổng cộng</span>
                <span className="tabular-nums">{formatVND(totals.totalAmount)}</span>
              </div>
            </div>

            {step === "cart" ? (
              <button
                type="button"
                onClick={() => setStep("checkout")}
                className="w-full rounded-full bg-[#1D1D1F] py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                Tiến hành thanh toán
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep("cart")}
                  className="rounded-full border border-[#E5E5EA] bg-white px-5 py-3 text-sm font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
                >
                  Quay lại
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  className="flex-1 rounded-full bg-[#0066CC] py-3 text-sm font-medium text-white transition-colors hover:bg-[#0055AD]"
                >
                  Đặt hàng ngay
                </button>
              </div>
            )}

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#6E6E73]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#1F7A4C]" aria-hidden="true" />
              Bảo mật thông tin đơn hàng & đổi trả trong {config.returnWindowDays} ngày
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
