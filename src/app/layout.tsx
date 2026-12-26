import type { Metadata } from "next";
import { Be_Vietnam_Pro, Newsreader } from "next/font/google";
import "./globals.css";
import { BookstoreProvider } from "@/components/providers/BookstoreProvider";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { ToastViewport } from "@/components/ui/ToastViewport";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  variable: "--font-newsreader",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mở Trang — Hiệu sách trực tuyến tuyển chọn",
  description:
    "Khám phá sách hay về văn học, kinh tế, kiến trúc và sống chậm. Đọc thử miễn phí, giao nhanh tận tay cùng trải nghiệm mua sắm tinh gọn.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} ${newsreader.variable}`}>
      <body className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] flex flex-col">
        <BookstoreProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <CartDrawer />
          <ToastViewport />
        </BookstoreProvider>
      </body>
    </html>
  );
}
