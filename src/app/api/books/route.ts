import { NextRequest, NextResponse } from "next/server";
import { SEED_BOOKS } from "@/data/seed";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") ?? "").trim().toLowerCase();
    const category = (searchParams.get("category") ?? "").trim().toLowerCase();

    const filtered = SEED_BOOKS.filter((b) => {
      if (!b.active) return false;
      if (category && category !== "all" && b.categorySlug !== category) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.authorName.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q)
      );
    });

    return NextResponse.json({ data: filtered, total: filtered.length });
  } catch {
    return NextResponse.json(
      { error: "Không thể tải danh sách sách lúc này." },
      { status: 500 }
    );
  }
}
