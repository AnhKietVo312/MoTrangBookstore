"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Heart, Star, ShoppingBag, Sparkles, ShieldCheck, Truck, RefreshCw } from "lucide-react";
import { useBookstore } from "@/components/providers/BookstoreProvider";
import { BookDetailModal } from "@/components/storefront/BookDetailModal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatVND } from "@/lib/utils";
import type { Book } from "@/types/bookstore";

export function StorefrontClient() {
  const { books, categories, banners, promotions, wishlist, toggleWishlist, addToCart, config } =
    useBookstore();

  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"featured" | "bestseller" | "price_asc" | "price_desc">("featured");
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);

  const activeBanners = banners.filter((b) => b.active);
  const hero = activeBanners[0];
  const secondaryBanner = activeBanners[1];

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = books.filter((b) => {
      if (!b.active) return false;
      if (activeCategory !== "all" && b.categorySlug !== activeCategory) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.authorName.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.categoryName.toLowerCase().includes(q)
      );
    });

    switch (sortBy) {
      case "bestseller":
        return [...list].sort((a, b) => b.soldCount - a.soldCount);
      case "price_asc":
        return [...list].sort((a, b) => a.price - b.price);
      case "price_desc":
        return [...list].sort((a, b) => b.price - a.price);
      default:
        return [...list].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    }
  }, [books, query, activeCategory, sortBy]);

  const flashSaleBooks = useMemo(() => books.filter((b) => b.isFlashSale), [books]);
  const recommendedBooks = useMemo(
    () => books.filter((b) => b.rating >= 4.8).slice(0, 4),
    [books]
  );

  return (
    <div className="bg-white">
      {/* Apple-inspired Full-Bleed Editorial Hero */}
      {hero && (
        <section className="relative overflow-hidden bg-[#F5F5F7]">
          <div className="mx-auto grid min-h-[520px] max-w-7xl grid-cols-1 items-center lg:grid-cols-12">
            <div className="relative z-10 px-4 py-14 sm:px-6 lg:col-span-6 lg:px-8 lg:py-20">
              <h1 className="max-w-xl text-4xl font-semibold leading-[1.1] tracking-tight text-[#1D1D1F] sm:text-5xl lg:text-[54px]">
                {hero.title}
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-[#6E6E73]">
                {hero.subtitle}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#catalog"
                  className="rounded-full bg-[#1D1D1F] px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
                >
                  {hero.ctaLabel}
                </a>
                <a
                  href="#flash-sale"
                  className="rounded-full border border-[#D2D2D7] bg-white/80 px-6 py-3 text-sm font-medium text-[#1D1D1F] backdrop-blur-sm transition-colors hover:bg-white"
                >
                  Ưu đãi nổi bật
                </a>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#6E6E73]">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-[#1D1D1F]" aria-hidden="true" />
                  Miễn phí giao từ {formatVND(config.freeShippingThreshold)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <RefreshCw className="h-3.5 w-3.5 text-[#1D1D1F]" aria-hidden="true" />
                  Đổi trả trong {config.returnWindowDays} ngày
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#1D1D1F]" aria-hidden="true" />
                  Sách chính hãng 100%
                </span>
              </div>
            </div>

            <div className="relative h-[320px] w-full sm:h-[420px] lg:col-span-6 lg:h-full">
              <img
                src={hero.imageUrl}
                alt="Bộ sưu tập sách bìa cứng tối giản của Mở Trang"
                className="h-full w-full object-cover object-center"
              />
            </div>
          </div>
        </section>
      )}

      {/* Search & Category Shelf */}
      <section id="catalog" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#1D1D1F] sm:text-3xl">
              Tủ sách tuyển chọn
            </h2>
            <p className="mt-1 text-sm text-[#6E6E73]">
              Tìm kiếm theo tên sách, tác giả hoặc mã ISBN.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6E73]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm tên sách, tác giả, ISBN..."
                aria-label="Tìm kiếm sách"
                className="w-full rounded-full border border-[#E5E5EA] bg-[#F5F5F7] py-2 pl-10 pr-4 text-sm text-[#1D1D1F] outline-none transition-colors focus:border-[#0066CC] focus:bg-white sm:w-72"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sắp xếp sách"
              className="rounded-full border border-[#E5E5EA] bg-[#F5F5F7] px-4 py-2 text-sm text-[#1D1D1F] outline-none focus:border-[#0066CC]"
            >
              <option value="featured">Nổi bật nhất</option>
              <option value="bestseller">Bán chạy nhất</option>
              <option value="price_asc">Giá tăng dần</option>
              <option value="price_desc">Giá giảm dần</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory("all")}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              activeCategory === "all"
                ? "bg-[#1D1D1F] text-white"
                : "bg-[#F5F5F7] text-[#1D1D1F] hover:bg-[#EAEAEF]"
            }`}
          >
            Tất cả
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.slug)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                activeCategory === cat.slug
                  ? "bg-[#1D1D1F] text-white"
                  : "bg-[#F5F5F7] text-[#1D1D1F] hover:bg-[#EAEAEF]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Book Grid */}
        {filteredBooks.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-[#E5E5EA] bg-[#FBFBFD] py-16 text-center">
            <p className="text-sm font-medium text-[#1D1D1F]">Không tìm thấy đầu sách phù hợp</p>
            <p className="mt-1 text-xs text-[#6E6E73]">Thử từ khóa khác hoặc chọn lại danh mục.</p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {filteredBooks.map((book) => {
              const isWished = wishlist.includes(book.id);
              return (
                <article key={book.id} className="group flex flex-col">
                  <div
                    className="relative overflow-hidden rounded-2xl p-6 transition-colors"
                    style={{ backgroundColor: book.coverTone }}
                  >
                    <button
                      type="button"
                      onClick={() => toggleWishlist(book.id)}
                      aria-label={isWished ? `Bỏ yêu thích ${book.title}` : `Lưu ${book.title}`}
                      className="absolute right-3 top-3 z-10 rounded-full bg-white/85 p-2 text-[#1D1D1F] backdrop-blur-sm transition-colors hover:bg-white"
                    >
                      <Heart
                        className={`h-4 w-4 ${isWished ? "fill-[#C9342C] text-[#C9342C]" : ""}`}
                        aria-hidden="true"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedBook(book)}
                      className="mx-auto block w-full max-w-[175px] overflow-hidden rounded-lg shadow-md transition-transform duration-300 group-hover:-translate-y-1"
                    >
                      <img
                        src={book.coverUrl}
                        alt={book.title}
                        className="aspect-[2/3] w-full object-cover"
                      />
                    </button>
                  </div>

                  <div className="mt-4 flex flex-1 flex-col">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-[#6E6E73]">{book.categoryName}</span>
                      <span className="inline-flex items-center gap-1 text-xs text-[#1D1D1F]">
                        <Star className="h-3 w-3 fill-[#B45309] text-[#B45309]" aria-hidden="true" />
                        {book.rating}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedBook(book)}
                      className="mt-1 text-left text-base font-semibold leading-snug text-[#1D1D1F] hover:text-[#0066CC]"
                    >
                      {book.title}
                    </button>
                    <p className="mt-0.5 text-xs text-[#6E6E73]">{book.authorName}</p>

                    <div className="mt-auto flex items-center justify-between pt-4">
                      <div>
                        <span className="tabular-nums text-sm font-semibold text-[#1D1D1F]">
                          {formatVND(book.price)}
                        </span>
                        {book.originalPrice && (
                          <span className="tabular-nums ml-2 text-xs text-[#6E6E73] line-through">
                            {formatVND(book.originalPrice)}
                          </span>
                        )}
                      </div>

                      {book.stock > 0 ? (
                        <button
                          type="button"
                          onClick={() => addToCart(book.id, 1)}
                          aria-label={`Thêm ${book.title} vào giỏ`}
                          className="inline-flex items-center gap-1 rounded-full bg-[#F5F5F7] px-3 py-1.5 text-xs font-medium text-[#1D1D1F] transition-colors hover:bg-[#1D1D1F] hover:text-white"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                          Thêm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedBook(book)}
                          className="rounded-full bg-[#FDECEC] px-3 py-1.5 text-xs font-medium text-[#C9342C]"
                        >
                          Hết hàng
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Editorial Lifestyle Banner + Flash Sale Vouchers */}
      <section id="flash-sale" className="bg-[#F5F5F7] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 overflow-hidden rounded-3xl bg-white shadow-sm lg:grid-cols-12">
            <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-5">
              <StatusBadge tone="accent" className="w-fit">Ưu đãi giới hạn</StatusBadge>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight text-[#1D1D1F]">
                {secondaryBanner?.title ?? "Đọc chậm mỗi sáng"}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#6E6E73]">
                {secondaryBanner?.subtitle}
              </p>

              <div className="mt-6 space-y-2.5">
                {promotions
                  .filter((p) => p.active)
                  .slice(0, 2)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-2xl border border-[#E5E5EA] bg-[#FBFBFD] px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#1D1D1F]">{p.title}</p>
                        <p className="text-xs text-[#6E6E73]">
                          Đơn tối thiểu {formatVND(p.minOrderValue)}
                        </p>
                      </div>
                      <span className="rounded-full bg-[#1D1D1F] px-3 py-1 text-xs font-semibold text-white">
                        {p.code}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="relative min-h-[280px] lg:col-span-7">
              <img
                src={secondaryBanner?.imageUrl ?? "/images/banner-reading.jpg"}
                alt="Không gian đọc sách buổi sáng"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {flashSaleBooks.length > 0 && (
            <div className="mt-12">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-[#1D1D1F]">Sách trong đợt Flash Sale</h3>
                <span className="text-xs text-[#6E6E73]">Số lượng ưu đãi có hạn</span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                {flashSaleBooks.map((book) => (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => setSelectedBook(book)}
                    className="flex items-center gap-4 rounded-2xl border border-[#E5E5EA] bg-white p-4 text-left transition-colors hover:border-[#0066CC]"
                  >
                    <img
                      src={book.coverUrl}
                      alt={book.title}
                      className="h-20 w-14 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#1D1D1F]">{book.title}</p>
                      <p className="text-xs text-[#6E6E73]">{book.authorName}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="tabular-nums text-sm font-semibold text-[#C9342C]">
                          {formatVND(book.price)}
                        </span>
                        {book.originalPrice && (
                          <span className="tabular-nums text-xs text-[#6E6E73] line-through">
                            {formatVND(book.originalPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Personalized Recommendations */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#0066CC]" aria-hidden="true" />
          <h2 className="text-xl font-semibold tracking-tight text-[#1D1D1F]">
            Gợi ý dành riêng cho bạn
          </h2>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {recommendedBooks.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setSelectedBook(b)}
              className="flex items-center gap-3.5 rounded-2xl border border-[#E5E5EA] bg-[#FBFBFD] p-3.5 text-left transition-colors hover:bg-[#F5F5F7]"
            >
              <img src={b.coverUrl} alt={b.title} className="h-16 w-11 rounded-md object-cover" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#1D1D1F]">{b.title}</p>
                <p className="text-xs text-[#6E6E73]">{formatVND(b.price)}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Minimal Editorial Footer */}
      <footer className="border-t border-[#E5E5EA] bg-[#FBFBFD]">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <p className="font-serif text-lg font-semibold text-[#1D1D1F]">Mở Trang</p>
            <p className="mt-1 text-xs text-[#6E6E73]">
              Hiệu sách trực tuyến đa vai trò: Khách hàng, Nhân viên, Shipper & Quản lý (Admin).
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-xs font-medium text-[#6E6E73]">
            <Link href="/account" className="hover:text-[#1D1D1F]">Tài khoản khách hàng</Link>
            <Link href="/staff" className="hover:text-[#1D1D1F]">Cổng Nhân viên</Link>
            <Link href="/shipper" className="hover:text-[#1D1D1F]">Ứng dụng Shipper</Link>
            <Link href="/admin" className="hover:text-[#1D1D1F]">Quản trị Admin</Link>
          </div>
        </div>
      </footer>

      {selectedBook && (
        <BookDetailModal book={selectedBook} onClose={() => setSelectedBook(null)} />
      )}
    </div>
  );
}
