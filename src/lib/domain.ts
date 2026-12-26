import type {
  MembershipTier,
  Order,
  OrderStatus,
  Promotion,
  SystemConfig,
  UserRole,
} from "@/types/bookstore";

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Quản lý (Admin)",
  staff: "Nhân viên",
  customer: "Khách hàng",
  shipper: "Shipper",
};

export const MEMBERSHIP_LABELS: Record<MembershipTier, string> = {
  dong: "Đồng",
  bac: "Bạc",
  vang: "Vàng",
  kim_cuong: "Kim Cương",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  cod_verified: "Đã kiểm chứng COD",
  packing: "Đang đóng gói",
  assigned: "Đã gán shipper",
  shipping: "Đang giao hàng",
  delivered: "Giao thành công",
  delivery_failed: "Giao thất bại",
  returning: "Đang chuyển hoàn",
  returned: "Đã hoàn hàng",
  cancelled: "Đã hủy",
};

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cod_verified", "cancelled"],
  confirmed: ["cod_verified", "packing", "cancelled"],
  cod_verified: ["packing", "assigned", "cancelled"],
  packing: ["assigned", "shipping", "cancelled"],
  assigned: ["shipping", "packing", "cancelled"],
  shipping: ["delivered", "delivery_failed"],
  delivery_failed: ["shipping", "returning", "cancelled"],
  returning: ["returned"],
  returned: [],
  delivered: [],
  cancelled: [],
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export const RBAC_PERMISSIONS: Record<UserRole, string[]> = {
  admin: [
    "users:manage",
    "rbac:manage",
    "audit:read",
    "catalog:manage",
    "policies:manage",
    "promotions:manage",
    "analytics:read",
    "finance:reconcile",
    "refund:approve_large",
    "system:configure",
    "orders:manage",
    "inventory:manage",
    "dispatch:manage",
    "tickets:manage",
    "reviews:moderate",
  ],
  staff: [
    "orders:manage",
    "inventory:manage",
    "dispatch:manage",
    "tickets:manage",
    "reviews:moderate",
    "shifts:create",
    "catalog:edit_basic",
  ],
  customer: [
    "catalog:read",
    "cart:manage",
    "orders:create",
    "orders:read_own",
    "returns:request_own",
    "reviews:create",
    "wishlist:manage",
    "tickets:create_own",
  ],
  shipper: [
    "deliveries:read_assigned",
    "deliveries:accept_reject",
    "deliveries:update_status",
    "deliveries:upload_proof",
    "cod:submit_remittance",
    "earnings:read_own",
  ],
};

export function hasPermission(role: UserRole, permission: string): boolean {
  return RBAC_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function getMembershipTier(totalSpent: number): MembershipTier {
  if (totalSpent >= 10_000_000) return "kim_cuong";
  if (totalSpent >= 5_000_000) return "vang";
  if (totalSpent >= 1_500_000) return "bac";
  return "dong";
}

export interface VoucherEvaluation {
  valid: boolean;
  discount: number;
  reason?: string;
}

export function evaluateVoucher(
  promo: Promotion | undefined,
  subtotal: number,
  now: Date = new Date()
): VoucherEvaluation {
  if (!promo) return { valid: false, discount: 0, reason: "Mã giảm giá không tồn tại." };
  if (!promo.active) return { valid: false, discount: 0, reason: "Mã giảm giá đang tạm ngưng." };
  if (new Date(promo.startsAt) > now) return { valid: false, discount: 0, reason: "Mã giảm giá chưa đến thời gian áp dụng." };
  if (new Date(promo.endsAt) < now) return { valid: false, discount: 0, reason: "Mã giảm giá đã hết hạn." };
  if (promo.usageCount >= promo.usageLimit) return { valid: false, discount: 0, reason: "Mã giảm giá đã hết lượt sử dụng." };
  if (promo.budgetCap > 0 && promo.budgetUsed >= promo.budgetCap) {
    return { valid: false, discount: 0, reason: "Ngân sách khuyến mãi đã đạt giới hạn." };
  }
  if (subtotal < promo.minOrderValue) {
    return {
      valid: false,
      discount: 0,
      reason: `Đơn tối thiểu ${new Intl.NumberFormat("vi-VN").format(promo.minOrderValue)} ₫ để dùng mã này.`,
    };
  }

  let discount =
    promo.discountType === "percent"
      ? Math.round((subtotal * promo.discountValue) / 100)
      : promo.discountValue;

  if (promo.maxDiscount && discount > promo.maxDiscount) {
    discount = promo.maxDiscount;
  }
  if (promo.budgetCap > 0) {
    const remainingBudget = Math.max(0, promo.budgetCap - promo.budgetUsed);
    discount = Math.min(discount, remainingBudget);
  }
  discount = Math.min(discount, subtotal);

  return { valid: true, discount };
}

export interface PricingSummary {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  shippingFee: number;
  totalAmount: number;
}

export function calculateOrderTotals(params: {
  subtotal: number;
  discountAmount: number;
  priority: "normal" | "express";
  config: Pick<SystemConfig, "vatPercent" | "standardShippingFee" | "expressShippingFee" | "freeShippingThreshold">;
}): PricingSummary {
  const subtotal = Math.max(0, Math.round(params.subtotal));
  const discountAmount = Math.min(subtotal, Math.max(0, Math.round(params.discountAmount)));
  const taxableBase = Math.max(0, subtotal - discountAmount);
  const taxAmount = Math.round((taxableBase * params.config.vatPercent) / 100);

  let shippingFee =
    params.priority === "express"
      ? params.config.expressShippingFee
      : params.config.standardShippingFee;

  if (params.priority === "normal" && taxableBase >= params.config.freeShippingThreshold) {
    shippingFee = 0;
  }

  const totalAmount = taxableBase + taxAmount + shippingFee;
  return { subtotal, discountAmount, taxAmount, shippingFee, totalAmount };
}

export function calculateShipperCommission(order: Pick<Order, "priority" | "totalAmount">): number {
  const base = order.priority === "express" ? 32000 : 22000;
  const bonus = order.totalAmount >= 500000 ? 5000 : 0;
  return base + bonus;
}

export function requiresAdminRefundApproval(amount: number, threshold: number): boolean {
  return amount >= threshold;
}

export function calculateCodHeld(orders: Order[], shipperId: string, remittedTotal: number): number {
  const collected = orders
    .filter((o) => o.shipperId === shipperId && o.paymentMethod === "cod" && o.status === "delivered" && o.codCollected)
    .reduce((sum, o) => sum + o.codAmount, 0);
  return Math.max(0, collected - remittedTotal);
}
