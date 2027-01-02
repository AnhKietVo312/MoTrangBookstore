"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { X, Minus, Plus, Trash2, Tag, ShieldCheck, ShoppingBag, Truck, Lock, MapPin, QrCode } from "lucide-react";
import { useBookstore } from "@/components/providers/BookstoreProvider";
import { BookCoverImage } from "@/components/ui/BookCoverImage";
import { calculateOrderTotals, evaluateVoucher } from "@/lib/domain";
import { createOrderSchema } from "@/lib/validators";
import { formatVND } from "@/lib/utils";
import type { PaymentMethod } from "@/types/bookstore";

const PAYMENT_OPTIONS: { value: PaymentMethod; label: string; desc: string }[] = [
  { value: "cod", label: "Thanh toán khi nhận hàng (COD)", desc: "Kiểm tra sách trước khi thanh toán tiền mặt" },
  { value: "bank_transfer", label: "Chuyển khoản QR (VietQR)", desc: "Quét mã QR bằng ứng dụng ngân hàng bất kỳ" },
];

export function CartDrawer() {
  const router = useRouter();
  const {
    cart,
    books,
    promotions,
    config,
    currentUser,
    isAuthenticated,
    addresses,
    addAddress,
    cartOpen,
    cartStep,
    setCartOpen,
    setCartStep,
    updateCartQty,
    removeFromCart,
    placeOrder,
    pushToast,
  } = useBookstore();

  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<string>("");
  const [voucherError, setVoucherError] = useState<string>("");

  const myAddresses = useMemo(
    () => (isAuthenticated ? addresses.filter((a) => a.userId === currentUser.id) : []),
    [addresses, isAuthenticated, currentUser.id]
  );

  const [selectedAddressId, setSelectedAddressId] = useState<string>("manual");
  const [showNewAddrForm, setShowNewAddrForm] = useState(false);
  const [newAddrLabel, setNewAddrLabel] = useState("Nhà riêng");
  const [newAddrName, setNewAddrName] = useState("");
  const [newAddrPhone, setNewAddrPhone] = useState("");
  const [newAddrStreet, setNewAddrStreet] = useState("");
  const [newAddrDistrict, setNewAddrDistrict] = useState("Quận 1");
  const [newAddrCity, setNewAddrCity] = useState("TP. Hồ Chí Minh");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [priority, setPriority] = useState<"normal" | "express">("normal");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");

  // Sync checkout fields automatically whenever user logs in or creates a new address
  useEffect(() => {
    if (!isAuthenticated) return;
    setCustomerEmail(currentUser.email);

    const chosen =
      myAddresses.find((a) => a.id === selectedAddressId) ??
      myAddresses.find((a) => a.isDefault) ??
      myAddresses[0];

    if (chosen) {
      setSelectedAddressId(chosen.id);
      setCustomerName(chosen.recipientName);
      setCustomerPhone(chosen.phone);
      setShippingAddress(`${chosen.street}, ${chosen.district}, ${chosen.city}`);
    } else {
      setSelectedAddressId("manual");
      setCustomerName((prev) => prev || currentUser.fullName);
      setCustomerPhone((prev) => prev || currentUser.phone);
    }
  }, [isAuthenticated, currentUser.id, currentUser.email, currentUser.fullName, currentUser.phone, myAddresses, selectedAddressId]);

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

  const freeShipRemaining = Math.max(0, config.freeShippingThreshold - (subtotal - (voucherEval.valid ? voucherEval.discount : 0)));
  const freeShipProgress = Math.min(100, Math.round(((config.freeShippingThreshold - freeShipRemaining) / Math.max(1, config.freeShippingThreshold)) * 100));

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

  const handleProceedCheckout = () => {
    if (!isAuthenticated) {
      setCartOpen(false);
      pushToast("Vui lòng đăng nhập để đặt hàng. Giỏ hàng đã được lưu lại.", "info");
      router.push("/auth?reason=checkout&redirect=%2F%3FopenCart%3Dcheckout");
      return;
    }
    setCartStep("checkout");
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!isAuthenticated) {
      setCartOpen(false);
      router.push("/auth?reason=checkout&redirect=%2F%3FopenCart%3Dcheckout");
      return;
    }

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
      if (res.requiresAuth) {
        setCartOpen(false);
        router.push("/auth?reason=checkout&redirect=%2F%3FopenCart%3Dcheckout");
        return;
      }
      setFormError(res.error ?? "Không thể tạo đơn hàng.");
      return;
    }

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
              {cartStep === "cart" ? "Giỏ hàng" : "Thanh toán"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setCartOpen(false);
              setCartStep("cart");
            }}
            aria-label="Đóng giỏ hàng"
            className="rounded-full p-1.5 text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Free Shipping Progress Bar */}
        {detailedItems.length > 0 && cartStep === "cart" && (
          <div className="border-b border-[#E5E5EA] bg-[#FBFBFD] px-6 py-3">
            <div className="flex items-center gap-2 text-xs text-[#1D1D1F]">
              <Truck className="h-3.5 w-3.5 text-[#0066CC]" aria-hidden="true" />
              {freeShipRemaining > 0 ? (
                <span>
                  Mua thêm <strong className="tabular-nums">{formatVND(freeShipRemaining)}</strong> để được miễn phí vận chuyển
                </span>
              ) : (
                <span className="font-medium text-[#1F7A4C]">
                  Bạn đã đủ điều kiện miễn phí vận chuyển tiêu chuẩn!
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#E5E5EA]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  freeShipRemaining === 0 ? "bg-[#1F7A4C]" : "bg-[#0066CC]"
                }`}
                style={{ width: `${freeShipProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {detailedItems.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <ShoppingBag className="mb-3 h-10 w-10 text-[#C7C7CC]" strokeWidth={1.3} aria-hidden="true" />
              <p className="text-sm font-medium text-[#1D1D1F]">Giỏ hàng của bạn đang trống</p>
              <p className="mt-1 text-xs text-[#6E6E73]">Hãy chọn những tựa sách yêu thích để bắt đầu.</p>
            </div>
          ) : cartStep === "cart" ? (
            <div className="space-y-5">
              <ul className="divide-y divide-[#E5E5EA]">
                {detailedItems.map(({ book, quantity, lineTotal }) => (
                  <li key={book.id} className="flex gap-4 py-4 first:pt-0">
                    <BookCoverImage
                      src={book.coverUrl}
                      alt={book.title}
                      className="h-20 w-14 shrink-0 rounded-lg border border-[#E5E5EA]"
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

              {/* Saved Address Selector + Inline Create New Address */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[#1D1D1F]">
                    <MapPin className="h-3.5 w-3.5 text-[#0066CC]" aria-hidden="true" />
                    Địa chỉ nhận hàng đã lưu ({myAddresses.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewAddrForm((v) => !v);
                      setNewAddrName(currentUser.fullName);
                      setNewAddrPhone(currentUser.phone);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0066CC] hover:underline"
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    {showNewAddrForm ? "Đóng form" : "Tạo địa chỉ mới"}
                  </button>
                </div>

                {showNewAddrForm && (
                  <div className="rounded-xl border border-[#C9E0F7] bg-[#F8FBFF] p-3.5 space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={newAddrLabel}
                        onChange={(e) => setNewAddrLabel(e.target.value)}
                        placeholder="Nhãn (Nhà / Công ty)"
                        className="rounded-lg border border-[#E5E5EA] bg-white px-2.5 py-2 text-xs outline-none focus:border-[#0066CC]"
                      />
                      <input
                        value={newAddrName}
                        onChange={(e) => setNewAddrName(e.target.value)}
                        placeholder="Người nhận"
                        className="rounded-lg border border-[#E5E5EA] bg-white px-2.5 py-2 text-xs outline-none focus:border-[#0066CC]"
                      />
                    </div>
                    <input
                      value={newAddrPhone}
                      onChange={(e) => setNewAddrPhone(e.target.value)}
                      placeholder="Số điện thoại"
                      className="w-full rounded-lg border border-[#E5E5EA] bg-white px-2.5 py-2 text-xs outline-none focus:border-[#0066CC]"
                    />
                    <input
                      value={newAddrStreet}
                      onChange={(e) => setNewAddrStreet(e.target.value)}
                      placeholder="Số nhà, tên đường"
                      className="w-full rounded-lg border border-[#E5E5EA] bg-white px-2.5 py-2 text-xs outline-none focus:border-[#0066CC]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={newAddrDistrict}
                        onChange={(e) => setNewAddrDistrict(e.target.value)}
                        placeholder="Quận / Huyện"
                        className="rounded-lg border border-[#E5E5EA] bg-white px-2.5 py-2 text-xs outline-none focus:border-[#0066CC]"
                      />
                      <input
                        value={newAddrCity}
                        onChange={(e) => setNewAddrCity(e.target.value)}
                        placeholder="Tỉnh / TP"
                        className="rounded-lg border border-[#E5E5EA] bg-white px-2.5 py-2 text-xs outline-none focus:border-[#0066CC]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newAddrStreet.trim() || !newAddrName.trim() || !newAddrPhone.trim()) {
                          pushToast("Vui lòng điền đủ tên, số điện thoại và địa chỉ.", "error");
                          return;
                        }
                        addAddress({
                          label: newAddrLabel || "Địa chỉ mới",
                          recipientName: newAddrName.trim(),
                          phone: newAddrPhone.trim(),
                          street: newAddrStreet.trim(),
                          district: newAddrDistrict.trim() || "Quận 1",
                          city: newAddrCity.trim() || "TP. Hồ Chí Minh",
                          isDefault: myAddresses.length === 0,
                        });
                        setCustomerName(newAddrName.trim());
                        setCustomerPhone(newAddrPhone.trim());
                        setShippingAddress(
                          `${newAddrStreet.trim()}, ${newAddrDistrict.trim()}, ${newAddrCity.trim()}`
                        );
                        setNewAddrStreet("");
                        setShowNewAddrForm(false);
                      }}
                      className="w-full rounded-lg bg-[#0066CC] py-2 text-xs font-medium text-white hover:bg-[#0055AD]"
                    >
                      Lưu vào sổ & chọn giao địa chỉ này
                    </button>
                  </div>
                )}

                {myAddresses.length > 0 ? (
                  <div className="space-y-2">
                    {myAddresses.map((addr) => {
                      const active = selectedAddressId === addr.id;
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => {
                            setSelectedAddressId(addr.id);
                            setCustomerName(addr.recipientName);
                            setCustomerPhone(addr.phone);
                            setShippingAddress(`${addr.street}, ${addr.district}, ${addr.city}`);
                          }}
                          className={`w-full rounded-xl border p-3 text-left text-xs transition-colors ${
                            active
                              ? "border-[#0066CC] bg-[#EBF3FC]"
                              : "border-[#E5E5EA] bg-white hover:bg-[#F5F5F7]"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#1D1D1F]">
                              {addr.label} — {addr.recipientName}
                            </span>
                            <span className="text-[11px] text-[#6E6E73]">{addr.phone}</span>
                          </div>
                          <p className="mt-0.5 text-[#6E6E73]">
                            {addr.street}, {addr.district}, {addr.city}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  !showNewAddrForm && (
                    <p className="rounded-xl border border-dashed border-[#D2D2D7] bg-[#FBFBFD] px-3 py-2.5 text-[11px] text-[#6E6E73]">
                      Chưa có địa chỉ đã lưu. Nhấn <strong>Tạo địa chỉ mới</strong> ở trên để lưu dùng cho các lần đặt sau.
                    </p>
                  )
                )}
              </div>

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
                  {PAYMENT_OPTIONS.map((opt) => (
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

                {paymentMethod === "bank_transfer" && (
                  <div className="mt-3 rounded-2xl border border-[#C9E0F7] bg-[#F8FBFF] p-4 text-center">
                    <div className="mx-auto flex h-32 w-32 flex-col items-center justify-center rounded-xl border border-[#E5E5EA] bg-white">
                      <QrCode className="h-20 w-20 text-[#1D1D1F]" strokeWidth={1.25} aria-hidden="true" />
                    </div>
                    <p className="mt-2.5 text-xs font-semibold text-[#1D1D1F]">
                      Quét mã VietQR để chuyển khoản
                    </p>
                    <p className="mt-1 text-[11px] text-[#6E6E73]">
                      Số tiền: <strong className="tabular-nums text-[#0055AD]">{formatVND(totals.totalAmount)}</strong>
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6E6E73]">
                      Nội dung: <strong>MOTRANG {customerPhone || "SDT"}</strong>
                    </p>
                  </div>
                )}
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

            {cartStep === "cart" ? (
              <button
                type="button"
                onClick={handleProceedCheckout}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1D1D1F] py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                {!isAuthenticated && <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
                {isAuthenticated ? "Tiến hành thanh toán" : "Đăng nhập để đặt hàng"}
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCartStep("cart")}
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
              Giỏ hàng tự động lưu & đổi trả trong {config.returnWindowDays} ngày
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
