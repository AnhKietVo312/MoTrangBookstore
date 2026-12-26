"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  SEED_ADDRESSES,
  SEED_AUDIT_LOGS,
  SEED_AUTHORS,
  SEED_BANNERS,
  SEED_BOOKS,
  SEED_CATEGORIES,
  SEED_COD_REMITTANCES,
  SEED_CONFIG,
  SEED_LOGIN_HISTORY,
  SEED_ORDERS,
  SEED_PROMOTIONS,
  SEED_PUBLISHERS,
  SEED_RETURNS,
  SEED_REVIEWS,
  SEED_SHIFT_REPORTS,
  SEED_STOCK_MOVEMENTS,
  SEED_TICKETS,
  SEED_USERS,
} from "@/data/seed";
import {
  calculateOrderTotals,
  evaluateVoucher,
  getMembershipTier,
  requiresAdminRefundApproval,
} from "@/lib/domain";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import type {
  AccountStatus,
  Address,
  AuditLog,
  Author,
  Banner,
  Book,
  BookReview,
  CartItem,
  Category,
  CodRemittance,
  DeliveryProof,
  LoginHistoryItem,
  Order,
  OrderStatus,
  PaymentMethod,
  Promotion,
  Publisher,
  ReturnRequest,
  ShiftReport,
  StockMovement,
  SupportTicket,
  SystemConfig,
  UserProfile,
  UserRole,
} from "@/types/bookstore";

const STORAGE_KEY = "mo-trang-bookstore-state-v1";

interface ToastMessage {
  id: string;
  type: "success" | "error" | "info";
  text: string;
}

interface BookstoreContextValue {
  isSupabaseReady: boolean;
  currentUser: UserProfile;
  users: UserProfile[];
  addresses: Address[];
  categories: Category[];
  authors: Author[];
  publishers: Publisher[];
  books: Book[];
  promotions: Promotion[];
  banners: Banner[];
  config: SystemConfig;
  orders: Order[];
  codRemittances: CodRemittance[];
  returns: ReturnRequest[];
  reviews: BookReview[];
  tickets: SupportTicket[];
  stockMovements: StockMovement[];
  shiftReports: ShiftReport[];
  loginHistory: LoginHistoryItem[];
  auditLogs: AuditLog[];
  cart: CartItem[];
  wishlist: string[];
  restockAlertIds: string[];
  cartOpen: boolean;
  toasts: ToastMessage[];
  setCartOpen: (open: boolean) => void;
  pushToast: (text: string, type?: ToastMessage["type"]) => void;
  dismissToast: (id: string) => void;
  switchRole: (role: UserRole) => void;
  // Cart & wishlist
  addToCart: (bookId: string, qty?: number) => void;
  updateCartQty: (bookId: string, qty: number) => void;
  removeFromCart: (bookId: string) => void;
  clearCart: () => void;
  toggleWishlist: (bookId: string) => void;
  subscribeRestock: (bookId: string, email: string) => void;
  // Orders
  placeOrder: (payload: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    shippingAddress: string;
    priority: "normal" | "express";
    paymentMethod: PaymentMethod;
    voucherCode?: string;
    note?: string;
  }) => { ok: boolean; order?: Order; error?: string };
  updateOrderStatus: (orderId: string, status: OrderStatus, extra?: Partial<Order>) => void;
  assignOrderShipper: (orderId: string, shipperId: string | null, carrierName: string) => void;
  submitDeliveryProof: (orderId: string, proof: DeliveryProof, codCollected: boolean) => void;
  reorder: (order: Order) => void;
  // Returns
  requestReturn: (orderId: string, reason: string, refundAmount: number) => void;
  decideReturn: (returnId: string, status: "approved" | "rejected" | "refunded", note: string) => void;
  // COD
  submitCodRemittance: (amount: number, orderCodes: string[], note: string) => void;
  confirmCodRemittance: (remittanceId: string, status: "confirmed" | "disputed") => void;
  // Inventory & catalog
  adjustStock: (bookId: string, type: StockMovement["type"], delta: number, note: string) => void;
  addBook: (book: Omit<Book, "id" | "soldCount" | "rating" | "reviewCount" | "slug">) => void;
  // Users & RBAC
  createUser: (payload: { fullName: string; email: string; phone: string; role: UserRole; zone?: string }) => void;
  toggleUserStatus: (userId: string) => void;
  changeUserRole: (userId: string, role: UserRole) => void;
  // Promotions & Config
  createPromotion: (promo: Omit<Promotion, "id" | "budgetUsed" | "usageCount" | "startsAt" | "endsAt" | "active">) => void;
  togglePromotion: (promoId: string) => void;
  updateConfig: (patch: Partial<SystemConfig>) => void;
  triggerBackup: () => void;
  // Engagement
  addReview: (bookId: string, rating: number, comment: string) => void;
  moderateReview: (reviewId: string, status: BookReview["status"]) => void;
  createTicket: (subject: string, message: string, orderCode?: string) => void;
  replyTicket: (ticketId: string, body: string) => void;
  closeTicket: (ticketId: string) => void;
  addShiftReport: (report: Omit<ShiftReport, "id" | "createdAt" | "staffName">) => void;
  addAddress: (addr: Omit<Address, "id" | "userId">) => void;
  removeAddress: (id: string) => void;
  resetDemoData: () => void;
}

const BookstoreContext = createContext<BookstoreContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export function BookstoreProvider({ children }: { children: React.ReactNode }) {
  const [currentUserId, setCurrentUserId] = useState<string>("usr-customer");
  const [users, setUsers] = useState<UserProfile[]>(SEED_USERS);
  const [addresses, setAddresses] = useState<Address[]>(SEED_ADDRESSES);
  const [categories] = useState<Category[]>(SEED_CATEGORIES);
  const [authors] = useState<Author[]>(SEED_AUTHORS);
  const [publishers] = useState<Publisher[]>(SEED_PUBLISHERS);
  const [books, setBooks] = useState<Book[]>(SEED_BOOKS);
  const [promotions, setPromotions] = useState<Promotion[]>(SEED_PROMOTIONS);
  const [banners] = useState<Banner[]>(SEED_BANNERS);
  const [config, setConfig] = useState<SystemConfig>(SEED_CONFIG);
  const [orders, setOrders] = useState<Order[]>(SEED_ORDERS);
  const [codRemittances, setCodRemittances] = useState<CodRemittance[]>(SEED_COD_REMITTANCES);
  const [returns, setReturns] = useState<ReturnRequest[]>(SEED_RETURNS);
  const [reviews, setReviews] = useState<BookReview[]>(SEED_REVIEWS);
  const [tickets, setTickets] = useState<SupportTicket[]>(SEED_TICKETS);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>(SEED_STOCK_MOVEMENTS);
  const [shiftReports, setShiftReports] = useState<ShiftReport[]>(SEED_SHIFT_REPORTS);
  const [loginHistory, setLoginHistory] = useState<LoginHistoryItem[]>(SEED_LOGIN_HISTORY);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(SEED_AUDIT_LOGS);
  const [cart, setCart] = useState<CartItem[]>([{ bookId: "bk-1", quantity: 1 }]);
  const [wishlist, setWishlist] = useState<string[]>(["bk-2", "bk-3"]);
  const [restockAlertIds, setRestockAlertIds] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage safely
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.currentUserId) setCurrentUserId(parsed.currentUserId);
        if (Array.isArray(parsed.users)) setUsers(parsed.users);
        if (Array.isArray(parsed.addresses)) setAddresses(parsed.addresses);
        if (Array.isArray(parsed.books)) setBooks(parsed.books);
        if (Array.isArray(parsed.promotions)) setPromotions(parsed.promotions);
        if (parsed.config) setConfig(parsed.config);
        if (Array.isArray(parsed.orders)) setOrders(parsed.orders);
        if (Array.isArray(parsed.codRemittances)) setCodRemittances(parsed.codRemittances);
        if (Array.isArray(parsed.returns)) setReturns(parsed.returns);
        if (Array.isArray(parsed.reviews)) setReviews(parsed.reviews);
        if (Array.isArray(parsed.tickets)) setTickets(parsed.tickets);
        if (Array.isArray(parsed.stockMovements)) setStockMovements(parsed.stockMovements);
        if (Array.isArray(parsed.shiftReports)) setShiftReports(parsed.shiftReports);
        if (Array.isArray(parsed.auditLogs)) setAuditLogs(parsed.auditLogs);
        if (Array.isArray(parsed.cart)) setCart(parsed.cart);
        if (Array.isArray(parsed.wishlist)) setWishlist(parsed.wishlist);
        if (Array.isArray(parsed.restockAlertIds)) setRestockAlertIds(parsed.restockAlertIds);
      }
    } catch {
      // Ignore corrupt cache safely
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          currentUserId,
          users,
          addresses,
          books,
          promotions,
          config,
          orders,
          codRemittances,
          returns,
          reviews,
          tickets,
          stockMovements,
          shiftReports,
          auditLogs,
          cart,
          wishlist,
          restockAlertIds,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [
    hydrated,
    currentUserId,
    users,
    addresses,
    books,
    promotions,
    config,
    orders,
    codRemittances,
    returns,
    reviews,
    tickets,
    stockMovements,
    shiftReports,
    auditLogs,
    cart,
    wishlist,
    restockAlertIds,
  ]);

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) ?? users[0],
    [users, currentUserId]
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (text: string, type: ToastMessage["type"] = "success") => {
      const id = makeId("toast");
      setToasts((prev) => [...prev.slice(-2), { id, type, text }]);
      window.setTimeout(() => dismissToast(id), 3400);
    },
    [dismissToast]
  );

  const logAudit = useCallback(
    (action: string, entityType: string, entityId: string, details: string) => {
      setAuditLogs((prev) => [
        {
          id: makeId("aud"),
          actorName: currentUser.fullName,
          actorRole: currentUser.role,
          action,
          entityType,
          entityId,
          details,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
    },
    [currentUser]
  );

  const switchRole = useCallback(
    (role: UserRole) => {
      const found = users.find((u) => u.role === role && u.status === "active") ?? users.find((u) => u.role === role);
      if (!found) return;
      setCurrentUserId(found.id);
      setLoginHistory((prev) => [
        {
          id: makeId("lg"),
          userId: found.id,
          email: found.email,
          role: found.role,
          ipAddress: "127.0.0.1",
          device: "Trình duyệt hiện tại",
          success: true,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      pushToast(`Đã chuyển sang vai trò ${found.fullName} (${role.toUpperCase()})`, "info");
    },
    [users, pushToast]
  );

  const addToCart = useCallback(
    (bookId: string, qty = 1) => {
      const book = books.find((b) => b.id === bookId);
      if (!book || book.stock <= 0) {
        pushToast("Sách hiện tạm hết hàng.", "error");
        return;
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.bookId === bookId);
        if (existing) {
          const nextQty = Math.min(book.stock, existing.quantity + qty);
          return prev.map((i) => (i.bookId === bookId ? { ...i, quantity: nextQty } : i));
        }
        return [...prev, { bookId, quantity: Math.min(book.stock, qty) }];
      });
      pushToast(`Đã thêm “${book.title}” vào giỏ hàng`);
    },
    [books, pushToast]
  );

  const updateCartQty = useCallback(
    (bookId: string, qty: number) => {
      const book = books.find((b) => b.id === bookId);
      if (!book) return;
      if (qty <= 0) {
        setCart((prev) => prev.filter((i) => i.bookId !== bookId));
        return;
      }
      setCart((prev) =>
        prev.map((i) => (i.bookId === bookId ? { ...i, quantity: Math.min(book.stock, qty) } : i))
      );
    },
    [books]
  );

  const removeFromCart = useCallback((bookId: string) => {
    setCart((prev) => prev.filter((i) => i.bookId !== bookId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    (bookId: string) => {
      setWishlist((prev) => {
        const has = prev.includes(bookId);
        pushToast(has ? "Đã bỏ khỏi danh sách yêu thích" : "Đã lưu vào danh sách yêu thích", "info");
        return has ? prev.filter((id) => id !== bookId) : [...prev, bookId];
      });
    },
    [pushToast]
  );

  const subscribeRestock = useCallback(
    (bookId: string, email: string) => {
      if (!email.includes("@")) {
        pushToast("Email nhận thông báo chưa hợp lệ.", "error");
        return;
      }
      setRestockAlertIds((prev) => (prev.includes(bookId) ? prev : [...prev, bookId]));
      pushToast("Đã đăng ký nhận thông báo khi sách có hàng trở lại.");
    },
    [pushToast]
  );

  const placeOrder = useCallback(
    (payload: {
      customerName: string;
      customerPhone: string;
      customerEmail: string;
      shippingAddress: string;
      priority: "normal" | "express";
      paymentMethod: PaymentMethod;
      voucherCode?: string;
      note?: string;
    }) => {
      if (cart.length === 0) return { ok: false, error: "Giỏ hàng đang trống." };

      const items = cart
        .map((c) => {
          const book = books.find((b) => b.id === c.bookId);
          if (!book) return null;
          return {
            bookId: book.id,
            bookTitle: book.title,
            isbn: book.isbn,
            coverUrl: book.coverUrl,
            unitPrice: book.price,
            quantity: c.quantity,
            lineTotal: book.price * c.quantity,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
      const promo = payload.voucherCode
        ? promotions.find((p) => p.code.toUpperCase() === payload.voucherCode!.trim().toUpperCase())
        : undefined;
      const evaluation = payload.voucherCode ? evaluateVoucher(promo, subtotal) : { valid: true, discount: 0 };

      if (payload.voucherCode && !evaluation.valid) {
        return { ok: false, error: evaluation.reason };
      }

      const totals = calculateOrderTotals({
        subtotal,
        discountAmount: evaluation.discount,
        priority: payload.priority,
        config,
      });

      const orderCode = `MT-2026-${Math.floor(1100 + Math.random() * 8800)}`;
      const now = new Date().toISOString();
      const newOrder: Order = {
        id: makeId("ord"),
        orderCode,
        customerId: currentUser.id,
        customerName: payload.customerName,
        customerPhone: payload.customerPhone,
        customerEmail: payload.customerEmail || currentUser.email,
        shippingAddress: payload.shippingAddress,
        routeZone: payload.shippingAddress.includes("Quận 1")
          ? "Quận 1"
          : payload.shippingAddress.includes("Quận 3")
          ? "Quận 3"
          : "Nội thành",
        priority: payload.priority,
        status: "pending",
        paymentMethod: payload.paymentMethod,
        paymentStatus: payload.paymentMethod === "cod" ? "pending" : "paid",
        items,
        subtotal: totals.subtotal,
        discountAmount: totals.discountAmount,
        taxAmount: totals.taxAmount,
        shippingFee: totals.shippingFee,
        totalAmount: totals.totalAmount,
        voucherCode: payload.voucherCode?.trim().toUpperCase() || undefined,
        codAmount: payload.paymentMethod === "cod" ? totals.totalAmount : 0,
        codCollected: false,
        carrierName: "Chưa phân công",
        trackingCode: "PENDING",
        deliveryOtp: String(Math.floor(1000 + Math.random() * 9000)),
        note: payload.note,
        createdAt: now,
        updatedAt: now,
      };

      setOrders((prev) => [newOrder, ...prev]);

      // Deduct stock
      setBooks((prev) =>
        prev.map((b) => {
          const ordered = items.find((i) => i.bookId === b.id);
          if (!ordered) return b;
          return {
            ...b,
            stock: Math.max(0, b.stock - ordered.quantity),
            soldCount: b.soldCount + ordered.quantity,
          };
        })
      );

      if (promo && evaluation.valid) {
        setPromotions((prev) =>
          prev.map((p) =>
            p.id === promo.id
              ? { ...p, usageCount: p.usageCount + 1, budgetUsed: p.budgetUsed + evaluation.discount }
              : p
          )
        );
      }

      // Loyalty points & membership upgrade
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== currentUser.id) return u;
          const nextSpent = u.totalSpent + totals.totalAmount;
          return {
            ...u,
            totalSpent: nextSpent,
            loyaltyPoints: u.loyaltyPoints + Math.round(totals.totalAmount / 1000),
            membership: getMembershipTier(nextSpent),
          };
        })
      );

      clearCart();
      setCartOpen(false);
      pushToast(`Đặt hàng thành công: ${orderCode}`);
      return { ok: true, order: newOrder };
    },
    [cart, books, promotions, config, currentUser, clearCart, pushToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus, extra?: Partial<Order>) => {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, ...extra, status, updatedAt: new Date().toISOString() } : o
        )
      );
      logAudit(`Cập nhật trạng thái đơn → ${status}`, "order", orderId, extra?.failReason ?? "Cập nhật vận hành");
      pushToast("Đã cập nhật trạng thái đơn hàng");
    },
    [logAudit, pushToast]
  );

  const assignOrderShipper = useCallback(
    (orderId: string, shipperId: string | null, carrierName: string) => {
      const shipper = shipperId ? users.find((u) => u.id === shipperId) : undefined;
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                shipperId: shipper?.id,
                shipperName: shipper?.fullName,
                carrierName,
                trackingCode: `MTP-${Math.floor(100000 + Math.random() * 899999)}`,
                status: "assigned",
                updatedAt: new Date().toISOString(),
              }
            : o
        )
      );
      logAudit("Điều phối giao hàng", "order", orderId, `Gán cho ${shipper?.fullName ?? carrierName}`);
      pushToast(`Đã phân công giao hàng (${shipper?.fullName ?? carrierName})`);
    },
    [users, logAudit, pushToast]
  );

  const submitDeliveryProof = useCallback(
    (orderId: string, proof: DeliveryProof, codCollected: boolean) => {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: "delivered",
                paymentStatus: "paid",
                codCollected: o.paymentMethod === "cod" ? codCollected : false,
                deliveryProof: proof,
                updatedAt: new Date().toISOString(),
              }
            : o
        )
      );
      logAudit("Hoàn tất giao hàng có bằng chứng", "order", orderId, `Phương thức: ${proof.type}`);
      pushToast("Đã xác nhận giao hàng thành công");
    },
    [logAudit, pushToast]
  );

  const reorder = useCallback(
    (order: Order) => {
      setCart((prev) => {
        const next = [...prev];
        for (const item of order.items) {
          const existing = next.find((x) => x.bookId === item.bookId);
          if (existing) existing.quantity += item.quantity;
          else next.push({ bookId: item.bookId, quantity: item.quantity });
        }
        return next;
      });
      setCartOpen(true);
      pushToast(`Đã thêm lại sản phẩm từ đơn ${order.orderCode}`);
    },
    [pushToast]
  );

  const requestReturn = useCallback(
    (orderId: string, reason: string, refundAmount: number) => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;
      const needsAdmin = requiresAdminRefundApproval(refundAmount, config.adminRefundApprovalThreshold);
      setReturns((prev) => [
        {
          id: makeId("ret"),
          orderId,
          orderCode: order.orderCode,
          customerId: currentUser.id,
          customerName: order.customerName,
          reason,
          refundAmount,
          requiresAdminApproval: needsAdmin,
          status: "requested",
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      pushToast(
        needsAdmin
          ? "Yêu cầu hoàn tiền lớn đã gửi — chờ Quản lý (Admin) duyệt."
          : "Đã gửi yêu cầu đổi trả thành công."
      );
    },
    [orders, config.adminRefundApprovalThreshold, currentUser.id, pushToast]
  );

  const decideReturn = useCallback(
    (returnId: string, status: "approved" | "rejected" | "refunded", note: string) => {
      setReturns((prev) =>
        prev.map((r) => (r.id === returnId ? { ...r, status, decisionNote: note } : r))
      );
      logAudit(`Xử lý hoàn trả → ${status}`, "return", returnId, note);
      pushToast("Đã cập nhật quyết định hoàn trả");
    },
    [logAudit, pushToast]
  );

  const submitCodRemittance = useCallback(
    (amount: number, orderCodes: string[], note: string) => {
      setCodRemittances((prev) => [
        {
          id: makeId("cod"),
          shipperId: currentUser.id,
          shipperName: currentUser.fullName,
          amount,
          orderCodes,
          status: "pending",
          note,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      pushToast("Đã gửi phiếu nộp quỹ COD chờ đối soát");
    },
    [currentUser, pushToast]
  );

  const confirmCodRemittance = useCallback(
    (remittanceId: string, status: "confirmed" | "disputed") => {
      setCodRemittances((prev) =>
        prev.map((c) =>
          c.id === remittanceId
            ? { ...c, status, confirmedAt: new Date().toISOString() }
            : c
        )
      );
      logAudit(`Đối soát COD → ${status}`, "cod_remittance", remittanceId, "Kế toán/Admin xác nhận");
      pushToast(status === "confirmed" ? "Đã xác nhận đối soát COD" : "Đã đánh dấu chênh lệch COD");
    },
    [logAudit, pushToast]
  );

  const adjustStock = useCallback(
    (bookId: string, type: StockMovement["type"], delta: number, note: string) => {
      setBooks((prev) =>
        prev.map((b) => {
          if (b.id !== bookId) return b;
          const nextStock = Math.max(0, b.stock + delta);
          setStockMovements((m) => [
            {
              id: makeId("stk"),
              bookId,
              bookTitle: b.title,
              type,
              delta,
              previousStock: b.stock,
              newStock: nextStock,
              actorName: currentUser.fullName,
              note,
              createdAt: new Date().toISOString(),
            },
            ...m,
          ]);
          return { ...b, stock: nextStock };
        })
      );
      pushToast("Đã cập nhật tồn kho");
    },
    [currentUser.fullName, pushToast]
  );

  const addBook = useCallback(
    (book: Omit<Book, "id" | "soldCount" | "rating" | "reviewCount" | "slug">) => {
      const id = makeId("bk");
      const slug = book.title
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-");
      setBooks((prev) => [
        { ...book, id, slug, soldCount: 0, rating: 5.0, reviewCount: 0 },
        ...prev,
      ]);
      logAudit("Thêm đầu sách mới", "book", id, book.title);
      pushToast(`Đã thêm sách “${book.title}”`);
    },
    [logAudit, pushToast]
  );

  const createUser = useCallback(
    (payload: { fullName: string; email: string; phone: string; role: UserRole; zone?: string }) => {
      const id = makeId("usr");
      setUsers((prev) => [
        {
          id,
          ...payload,
          status: "active",
          membership: "dong",
          loyaltyPoints: 0,
          totalSpent: 0,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      logAudit("Tạo tài khoản mới", "user", id, `${payload.email} (${payload.role})`);
      pushToast(`Đã tạo tài khoản ${payload.fullName}`);
    },
    [logAudit, pushToast]
  );

  const toggleUserStatus = useCallback(
    (userId: string) => {
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== userId) return u;
          const nextStatus: AccountStatus = u.status === "active" ? "locked" : "active";
          logAudit(nextStatus === "locked" ? "Khóa tài khoản" : "Mở khóa tài khoản", "user", userId, u.email);
          return { ...u, status: nextStatus };
        })
      );
      pushToast("Đã cập nhật trạng thái tài khoản");
    },
    [logAudit, pushToast]
  );

  const changeUserRole = useCallback(
    (userId: string, role: UserRole) => {
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
      logAudit("Thay đổi vai trò RBAC", "user", userId, `Vai trò mới: ${role}`);
      pushToast("Đã cập nhật phân quyền vai trò");
    },
    [logAudit, pushToast]
  );

  const createPromotion = useCallback(
    (promo: Omit<Promotion, "id" | "budgetUsed" | "usageCount" | "startsAt" | "endsAt" | "active">) => {
      const id = makeId("promo");
      setPromotions((prev) => [
        {
          ...promo,
          id,
          budgetUsed: 0,
          usageCount: 0,
          startsAt: new Date().toISOString(),
          endsAt: new Date(Date.now() + 30 * 86400000).toISOString(),
          active: true,
        },
        ...prev,
      ]);
      logAudit("Tạo mã khuyến mãi", "promotion", promo.code, promo.title);
      pushToast(`Đã tạo mã giảm giá ${promo.code}`);
    },
    [logAudit, pushToast]
  );

  const togglePromotion = useCallback(
    (promoId: string) => {
      setPromotions((prev) => prev.map((p) => (p.id === promoId ? { ...p, active: !p.active } : p)));
      pushToast("Đã cập nhật trạng thái khuyến mãi");
    },
    [pushToast]
  );

  const updateConfig = useCallback(
    (patch: Partial<SystemConfig>) => {
      setConfig((prev) => ({ ...prev, ...patch }));
      logAudit("Cập nhật cấu hình hệ thống", "system_settings", "global", Object.keys(patch).join(", "));
      pushToast("Đã lưu cấu hình hệ thống");
    },
    [logAudit, pushToast]
  );

  const triggerBackup = useCallback(() => {
    const now = new Date().toISOString();
    setConfig((prev) => ({ ...prev, lastBackupAt: now }));
    logAudit("Sao lưu cơ sở dữ liệu", "backup", now, "Snapshot đầy đủ 23 bảng");
    pushToast("Đã tạo bản sao lưu dữ liệu thành công");
  }, [logAudit, pushToast]);

  const addReview = useCallback(
    (bookId: string, rating: number, comment: string) => {
      const book = books.find((b) => b.id === bookId);
      if (!book) return;
      setReviews((prev) => [
        {
          id: makeId("rev"),
          bookId,
          bookTitle: book.title,
          userName: currentUser.fullName,
          rating,
          comment,
          isFlagged: false,
          status: "approved",
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      pushToast("Cảm ơn bạn đã gửi đánh giá");
    },
    [books, currentUser.fullName, pushToast]
  );

  const moderateReview = useCallback(
    (reviewId: string, status: BookReview["status"]) => {
      setReviews((prev) => prev.map((r) => (r.id === reviewId ? { ...r, status } : r)));
      logAudit(`Duyệt đánh giá → ${status}`, "review", reviewId, "Kiểm duyệt nội dung");
      pushToast("Đã cập nhật trạng thái đánh giá");
    },
    [logAudit, pushToast]
  );

  const createTicket = useCallback(
    (subject: string, message: string, orderCode?: string) => {
      const code = `TK-${Math.floor(4100 + Math.random() * 5800)}`;
      setTickets((prev) => [
        {
          id: makeId("tkt"),
          ticketCode: code,
          customerId: currentUser.id,
          customerName: currentUser.fullName,
          orderCode,
          subject,
          status: "open",
          priority: "normal",
          messages: [
            {
              id: makeId("msg"),
              senderName: currentUser.fullName,
              senderRole: currentUser.role,
              body: message,
              createdAt: new Date().toISOString(),
            },
          ],
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      pushToast(`Đã mở ticket hỗ trợ ${code}`);
    },
    [currentUser, pushToast]
  );

  const replyTicket = useCallback(
    (ticketId: string, body: string) => {
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status: "in_progress",
                messages: [
                  ...t.messages,
                  {
                    id: makeId("msg"),
                    senderName: currentUser.fullName,
                    senderRole: currentUser.role,
                    body,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : t
        )
      );
      pushToast("Đã gửi phản hồi");
    },
    [currentUser, pushToast]
  );

  const closeTicket = useCallback(
    (ticketId: string) => {
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, status: "resolved" } : t)));
      pushToast("Đã đánh dấu hoàn tất ticket");
    },
    [pushToast]
  );

  const addShiftReport = useCallback(
    (report: Omit<ShiftReport, "id" | "createdAt" | "staffName">) => {
      setShiftReports((prev) => [
        {
          ...report,
          id: makeId("shf"),
          staffName: currentUser.fullName,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      pushToast("Đã lưu báo cáo ca làm việc");
    },
    [currentUser.fullName, pushToast]
  );

  const addAddress = useCallback(
    (addr: Omit<Address, "id" | "userId">) => {
      setAddresses((prev) => [
        { ...addr, id: makeId("addr"), userId: currentUser.id },
        ...(addr.isDefault ? prev.map((a) => ({ ...a, isDefault: false })) : prev),
      ]);
      pushToast("Đã thêm địa chỉ nhận hàng");
    },
    [currentUser.id, pushToast]
  );

  const removeAddress = useCallback(
    (id: string) => {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      pushToast("Đã xóa địa chỉ", "info");
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setUsers(SEED_USERS);
    setAddresses(SEED_ADDRESSES);
    setBooks(SEED_BOOKS);
    setPromotions(SEED_PROMOTIONS);
    setConfig(SEED_CONFIG);
    setOrders(SEED_ORDERS);
    setCodRemittances(SEED_COD_REMITTANCES);
    setReturns(SEED_RETURNS);
    setReviews(SEED_REVIEWS);
    setTickets(SEED_TICKETS);
    setStockMovements(SEED_STOCK_MOVEMENTS);
    setShiftReports(SEED_SHIFT_REPORTS);
    setAuditLogs(SEED_AUDIT_LOGS);
    setCart([{ bookId: "bk-1", quantity: 1 }]);
    setWishlist(["bk-2", "bk-3"]);
    pushToast("Đã khôi phục dữ liệu mẫu ban đầu", "info");
  }, [pushToast]);

  const value = useMemo<BookstoreContextValue>(
    () => ({
      isSupabaseReady: isSupabaseConfigured,
      currentUser,
      users,
      addresses,
      categories,
      authors,
      publishers,
      books,
      promotions,
      banners,
      config,
      orders,
      codRemittances,
      returns,
      reviews,
      tickets,
      stockMovements,
      shiftReports,
      loginHistory,
      auditLogs,
      cart,
      wishlist,
      restockAlertIds,
      cartOpen,
      toasts,
      setCartOpen,
      pushToast,
      dismissToast,
      switchRole,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      toggleWishlist,
      subscribeRestock,
      placeOrder,
      updateOrderStatus,
      assignOrderShipper,
      submitDeliveryProof,
      reorder,
      requestReturn,
      decideReturn,
      submitCodRemittance,
      confirmCodRemittance,
      adjustStock,
      addBook,
      createUser,
      toggleUserStatus,
      changeUserRole,
      createPromotion,
      togglePromotion,
      updateConfig,
      triggerBackup,
      addReview,
      moderateReview,
      createTicket,
      replyTicket,
      closeTicket,
      addShiftReport,
      addAddress,
      removeAddress,
      resetDemoData,
    }),
    [
      currentUser,
      users,
      addresses,
      categories,
      authors,
      publishers,
      books,
      promotions,
      banners,
      config,
      orders,
      codRemittances,
      returns,
      reviews,
      tickets,
      stockMovements,
      shiftReports,
      loginHistory,
      auditLogs,
      cart,
      wishlist,
      restockAlertIds,
      cartOpen,
      toasts,
      setCartOpen,
      pushToast,
      dismissToast,
      switchRole,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      toggleWishlist,
      subscribeRestock,
      placeOrder,
      updateOrderStatus,
      assignOrderShipper,
      submitDeliveryProof,
      reorder,
      requestReturn,
      decideReturn,
      submitCodRemittance,
      confirmCodRemittance,
      adjustStock,
      addBook,
      createUser,
      toggleUserStatus,
      changeUserRole,
      createPromotion,
      togglePromotion,
      updateConfig,
      triggerBackup,
      addReview,
      moderateReview,
      createTicket,
      replyTicket,
      closeTicket,
      addShiftReport,
      addAddress,
      removeAddress,
      resetDemoData,
    ]
  );

  return <BookstoreContext.Provider value={value}>{children}</BookstoreContext.Provider>;
}

export function useBookstore(): BookstoreContextValue {
  const ctx = useContext(BookstoreContext);
  if (!ctx) throw new Error("useBookstore must be used inside BookstoreProvider");
  return ctx;
}
