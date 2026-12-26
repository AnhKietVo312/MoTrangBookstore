import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "mo-trang-bookstore",
    mode: isSupabaseConfigured ? "supabase" : "demo",
    timestamp: new Date().toISOString(),
  });
}
