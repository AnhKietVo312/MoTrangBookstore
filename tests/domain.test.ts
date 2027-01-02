import { describe, expect, it } from "vitest";
import {
  calculateCodHeld,
  calculateOrderTotals,
  calculateShipperCommission,
  canTransitionOrder,
  evaluateVoucher,
  getMembershipTier,
  hasPermission,
  requiresAdminRefundApproval,
} from "@/lib/domain";
import { csvEscape, sanitizePlainText } from "@/lib/utils";
import { mergeCartItems, safeRedirectPath } from "@/lib/security";
import { createOrderSchema } from "@/lib/validators";
import { SEED_CONFIG, SEED_ORDERS, SEED_PROMOTIONS } from "@/data/seed";

describe("RBAC permissions", () => {
  it("grants Admin full system & large refund approval", () => {
    expect(hasPermission("admin", "refund:approve_large")).toBe(true);
    expect(hasPermission("admin", "rbac:manage")).toBe(true);
  });

  it("denies Staff and Customer from Admin-only operations", () => {
    expect(hasPermission("staff", "rbac:manage")).toBe(false);
    expect(hasPermission("customer", "finance:reconcile")).toBe(false);
    expect(hasPermission("shipper", "catalog:manage")).toBe(false);
  });

  it("allows Shipper to submit COD remittance and upload proof", () => {
    expect(hasPermission("shipper", "deliveries:upload_proof")).toBe(true);
    expect(hasPermission("shipper", "cod:submit_remittance")).toBe(true);
  });
});

describe("Order state machine", () => {
  it("permits valid transitions", () => {
    expect(canTransitionOrder("pending", "cod_verified")).toBe(true);
    expect(canTransitionOrder("shipping", "delivered")).toBe(true);
    expect(canTransitionOrder("delivery_failed", "returning")).toBe(true);
  });

  it("blocks invalid backwards or terminal transitions", () => {
    expect(canTransitionOrder("delivered", "pending")).toBe(false);
    expect(canTransitionOrder("cancelled", "shipping")).toBe(false);
  });
});

describe("Pricing, Voucher, VAT & Shipping", () => {
  it("evaluates percent voucher with maxDiscount cap", () => {
    const promo = SEED_PROMOTIONS.find((p) => p.code === "MOTRANG15");
    const res = evaluateVoucher(promo, 1_000_000);
    expect(res.valid).toBe(true);
    expect(res.discount).toBe(80_000);
  });

  it("rejects voucher when order is below minOrderValue", () => {
    const promo = SEED_PROMOTIONS.find((p) => p.code === "DOCSACH50");
    const res = evaluateVoucher(promo, 100_000);
    expect(res.valid).toBe(false);
  });

  it("caps voucher discount by remaining budgetCap", () => {
    const promo = SEED_PROMOTIONS.find((p) => p.code === "FLASH20");
    const res = evaluateVoucher(promo, 500_000);
    expect(res.valid).toBe(true);
    // Remaining budget is 200,000; 20% of 500,000 is 100,000
    expect(res.discount).toBe(100_000);
  });

  it("applies free standard shipping above threshold and keeps express fee", () => {
    const std = calculateOrderTotals({
      subtotal: 400_000,
      discountAmount: 0,
      priority: "normal",
      config: SEED_CONFIG,
    });
    expect(std.shippingFee).toBe(0);
    expect(std.taxAmount).toBe(20_000);

    const exp = calculateOrderTotals({
      subtotal: 400_000,
      discountAmount: 0,
      priority: "express",
      config: SEED_CONFIG,
    });
    expect(exp.shippingFee).toBe(SEED_CONFIG.expressShippingFee);
  });
});

describe("COD, Commission, Membership & Security helpers", () => {
  it("computes shipper COD held and commission accurately", () => {
    const held = calculateCodHeld(SEED_ORDERS, "usr-shipper", 0);
    expect(held).toBe(377_800);
    expect(calculateShipperCommission({ priority: "express", totalAmount: 600_000 })).toBe(37_000);
  });

  it("enforces admin approval for large refunds", () => {
    expect(requiresAdminRefundApproval(650_000, 500_000)).toBe(true);
    expect(requiresAdminRefundApproval(200_000, 500_000)).toBe(false);
  });

  it("upgrades membership tier correctly", () => {
    expect(getMembershipTier(500_000)).toBe("dong");
    expect(getMembershipTier(2_000_000)).toBe("bac");
    expect(getMembershipTier(6_000_000)).toBe("vang");
    expect(getMembershipTier(12_000_000)).toBe("kim_cuong");
  });

  it("neutralizes CSV formula injection and strips HTML angle brackets", () => {
    expect(csvEscape("=cmd|' /C calc'!A0")).toBe('"\'=cmd|\' /C calc\'!A0"');
    expect(sanitizePlainText("<script>alert(1)</script>Xin chào")).toBe("scriptalert(1)/scriptXin chào");
  });

  it("validates Vietnamese phone numbers with Zod", () => {
    const ok = createOrderSchema.safeParse({
      customerName: "Nguyễn An",
      customerPhone: "0901234567",
      shippingAddress: "123 Lê Lợi, Quận 1, TP. HCM",
      priority: "normal",
      paymentMethod: "cod",
      items: [{ bookId: "bk-1", quantity: 1 }],
    });
    expect(ok.success).toBe(true);

    const bad = createOrderSchema.safeParse({
      customerName: "Nguyễn An",
      customerPhone: "12345",
      shippingAddress: "123 Lê Lợi, Quận 1, TP. HCM",
      priority: "normal",
      paymentMethod: "cod",
      items: [{ bookId: "bk-1", quantity: 1 }],
    });
    expect(bad.success).toBe(false);
  });
});

describe("Auth redirect safety & Guest cart merge", () => {
  it("allows safe internal redirect paths and blocks open redirects", () => {
    expect(safeRedirectPath("/?openCart=checkout")).toBe("/?openCart=checkout");
    expect(safeRedirectPath("/account")).toBe("/account");
    expect(safeRedirectPath("https://evil.com")).toBe("/");
    expect(safeRedirectPath("//evil.com/phish")).toBe("/");
    expect(safeRedirectPath("/\\evil")).toBe("/");
  });

  it("merges guest cart into user cart preserving quantities and respecting stock cap", () => {
    const merged = mergeCartItems(
      [
        { bookId: "bk-1", quantity: 2 },
        { bookId: "bk-2", quantity: 1 },
      ],
      [{ bookId: "bk-1", quantity: 3 }],
      { "bk-1": 4, "bk-2": 10 }
    );
    expect(merged).toEqual([
      { bookId: "bk-1", quantity: 4 },
      { bookId: "bk-2", quantity: 1 },
    ]);
  });
});
