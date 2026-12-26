import { NextRequest, NextResponse } from "next/server";
import { SEED_BOOKS, SEED_CONFIG, SEED_PROMOTIONS } from "@/data/seed";
import { calculateOrderTotals, evaluateVoucher } from "@/lib/domain";
import { createOrderSchema } from "@/lib/validators";
import { sanitizePlainText } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Dữ liệu đặt hàng không hợp lệ.",
          issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
        },
        { status: 400 }
      );
    }

    const subtotal = parsed.data.items.reduce((sum, item) => {
      const book = SEED_BOOKS.find((b) => b.id === item.bookId);
      if (!book) throw new Error(`BOOK_NOT_FOUND:${item.bookId}`);
      return sum + book.price * item.quantity;
    }, 0);

    const promo = parsed.data.voucherCode
      ? SEED_PROMOTIONS.find((p) => p.code.toUpperCase() === parsed.data.voucherCode!.toUpperCase())
      : undefined;

    const voucher = parsed.data.voucherCode
      ? evaluateVoucher(promo, subtotal)
      : { valid: true, discount: 0 };

    if (!voucher.valid) {
      return NextResponse.json({ error: voucher.reason }, { status: 422 });
    }

    const totals = calculateOrderTotals({
      subtotal,
      discountAmount: voucher.discount,
      priority: parsed.data.priority,
      config: SEED_CONFIG,
    });

    return NextResponse.json(
      {
        orderCode: `MT-API-${Date.now().toString().slice(-6)}`,
        customerName: sanitizePlainText(parsed.data.customerName),
        paymentMethod: parsed.data.paymentMethod,
        ...totals,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("BOOK_NOT_FOUND:")) {
      return NextResponse.json({ error: "Một số đầu sách không tồn tại." }, { status: 404 });
    }
    return NextResponse.json({ error: "Lỗi xử lý đơn hàng." }, { status: 500 });
  }
}
