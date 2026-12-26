import { z } from "zod";

export const createOrderSchema = z.object({
  customerName: z.string().min(2, "Vui lòng nhập họ tên người nhận").max(100),
  customerPhone: z
    .string()
    .regex(/^(0|\+84)[3-9]\d{8}$/, "Số điện thoại Việt Nam chưa hợp lệ (vd: 0901234567)"),
  customerEmail: z.string().email("Email không hợp lệ").optional().or(z.literal("")),
  shippingAddress: z.string().min(8, "Vui lòng nhập địa chỉ giao hàng đầy đủ").max(250),
  priority: z.enum(["normal", "express"]),
  paymentMethod: z.enum(["cod", "bank_transfer", "vnpay", "momo", "card"]),
  voucherCode: z.string().max(32).optional(),
  note: z.string().max(400).optional(),
  items: z
    .array(
      z.object({
        bookId: z.string().min(1),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .min(1, "Giỏ hàng đang trống"),
});

export const createPromotionSchema = z.object({
  code: z
    .string()
    .min(3, "Mã tối thiểu 3 ký tự")
    .max(20, "Mã tối đa 20 ký tự")
    .regex(/^[A-Z0-9_-]+$/, "Chỉ dùng chữ hoa, số, dấu gạch ngang"),
  title: z.string().min(3, "Vui lòng nhập tên chương trình").max(120),
  discountType: z.enum(["percent", "fixed"]),
  discountValue: z.number().positive("Giá trị giảm phải lớn hơn 0"),
  minOrderValue: z.number().min(0),
  maxDiscount: z.number().positive().optional(),
  budgetCap: z.number().min(0),
  usageLimit: z.number().int().min(1),
});

export const createUserSchema = z.object({
  fullName: z.string().min(2, "Vui lòng nhập họ tên").max(100),
  email: z.string().email("Email không hợp lệ"),
  phone: z.string().regex(/^(0|\+84)[3-9]\d{8}$/, "Số điện thoại không hợp lệ"),
  role: z.enum(["admin", "staff", "customer", "shipper"]),
  zone: z.string().max(80).optional(),
});

export const createReturnSchema = z.object({
  orderId: z.string().min(1),
  reason: z.string().min(10, "Vui lòng mô tả lý do đổi trả (tối thiểu 10 ký tự)").max(500),
  refundAmount: z.number().positive(),
});

export const createTicketSchema = z.object({
  subject: z.string().min(4, "Tiêu đề tối thiểu 4 ký tự").max(120),
  orderCode: z.string().max(32).optional(),
  message: z.string().min(6, "Nội dung tối thiểu 6 ký tự").max(1000),
});
