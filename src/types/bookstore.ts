export type UserRole = "admin" | "staff" | "customer" | "shipper";
export type AccountStatus = "active" | "locked";
export type MembershipTier = "dong" | "bac" | "vang" | "kim_cuong";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "cod_verified"
  | "packing"
  | "assigned"
  | "shipping"
  | "delivered"
  | "delivery_failed"
  | "returning"
  | "returned"
  | "cancelled";

export type PaymentMethod = "cod" | "bank_transfer" | "vnpay" | "momo" | "card";
export type PaymentStatus = "pending" | "paid" | "refund_pending" | "refunded" | "failed";
export type ReturnStatus = "requested" | "approved" | "rejected" | "refunded";
export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";
export type CodRemittanceStatus = "pending" | "confirmed" | "disputed";

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  membership: MembershipTier;
  loyaltyPoints: number;
  totalSpent: number;
  zone?: string;
  createdAt: string;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  district: string;
  city: string;
  isDefault: boolean;
}

export interface LoginHistoryItem {
  id: string;
  userId: string;
  email: string;
  role: UserRole;
  ipAddress: string;
  device: string;
  success: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
}

export interface Author {
  id: string;
  name: string;
  bio: string;
}

export interface Publisher {
  id: string;
  name: string;
  website: string;
}

export interface Book {
  id: string;
  isbn: string;
  slug: string;
  title: string;
  subtitle: string;
  authorId: string;
  authorName: string;
  publisherId: string;
  publisherName: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  price: number;
  originalPrice?: number;
  costPrice: number;
  stock: number;
  lowStockThreshold: number;
  soldCount: number;
  rating: number;
  reviewCount: number;
  coverUrl: string;
  coverTone: string;
  pages: number;
  publishYear: number;
  format: string;
  description: string;
  sampleExcerpt: string;
  tableOfContents: string[];
  isFeatured: boolean;
  isFlashSale: boolean;
  isSlowMoving: boolean;
  active: boolean;
}

export interface StockMovement {
  id: string;
  bookId: string;
  bookTitle: string;
  type: "import" | "export" | "adjustment" | "order_deduct" | "return_restock";
  delta: number;
  previousStock: number;
  newStock: number;
  actorName: string;
  note: string;
  createdAt: string;
}

export interface Promotion {
  id: string;
  code: string;
  title: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  budgetCap: number;
  budgetUsed: number;
  usageLimit: number;
  usageCount: number;
  startsAt: string;
  endsAt: string;
  active: boolean;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  ctaLabel: string;
  ctaHref: string;
  active: boolean;
}

export interface SystemConfig {
  vatPercent: number;
  standardShippingFee: number;
  expressShippingFee: number;
  freeShippingThreshold: number;
  returnWindowDays: number;
  adminRefundApprovalThreshold: number;
  paymentGateways: {
    cod: boolean;
    bank_transfer: boolean;
    vnpay: boolean;
    momo: boolean;
    card: boolean;
  };
  carriers: {
    internal: boolean;
    ghn: boolean;
    ghtk: boolean;
  };
  notificationEmailTemplate: string;
  seoTitle: string;
  seoDescription: string;
  lastBackupAt: string;
}

export interface OrderItem {
  bookId: string;
  bookTitle: string;
  isbn: string;
  coverUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface DeliveryProof {
  type: "photo" | "signature" | "otp";
  photoPreviewUrl?: string;
  signatureDataUrl?: string;
  otpVerified?: boolean;
  note?: string;
  capturedAt: string;
}

export interface Order {
  id: string;
  orderCode: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  routeZone: string;
  priority: "normal" | "express";
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  shippingFee: number;
  totalAmount: number;
  voucherCode?: string;
  codAmount: number;
  codCollected: boolean;
  shipperId?: string;
  shipperName?: string;
  carrierName: string;
  trackingCode: string;
  deliveryOtp: string;
  deliveryProof?: DeliveryProof;
  failReason?: string;
  nextAttemptAt?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CodRemittance {
  id: string;
  shipperId: string;
  shipperName: string;
  amount: number;
  orderCodes: string[];
  status: CodRemittanceStatus;
  note: string;
  createdAt: string;
  confirmedAt?: string;
}

export interface ReturnRequest {
  id: string;
  orderId: string;
  orderCode: string;
  customerId: string;
  customerName: string;
  reason: string;
  refundAmount: number;
  requiresAdminApproval: boolean;
  status: ReturnStatus;
  decisionNote?: string;
  createdAt: string;
}

export interface BookReview {
  id: string;
  bookId: string;
  bookTitle: string;
  userName: string;
  rating: number;
  comment: string;
  isFlagged: boolean;
  flagReason?: string;
  status: "approved" | "pending" | "hidden";
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketCode: string;
  customerId: string;
  customerName: string;
  orderCode?: string;
  subject: string;
  status: TicketStatus;
  priority: "low" | "normal" | "high";
  messages: {
    id: string;
    senderName: string;
    senderRole: UserRole;
    body: string;
    createdAt: string;
  }[];
  createdAt: string;
}

export interface ShiftReport {
  id: string;
  staffName: string;
  shiftName: string;
  ordersConfirmed: number;
  ordersPacked: number;
  ticketsResolved: number;
  codVerifiedTotal: number;
  summaryNote: string;
  createdAt: string;
}

export interface CartItem {
  bookId: string;
  quantity: number;
}

export interface AppNotification {
  id: string;
  targetRoles: UserRole[];
  targetUserId?: string;
  severity: "info" | "warning" | "danger" | "success";
  title: string;
  message: string;
  href: string;
  read: boolean;
  createdAt: string;
}
