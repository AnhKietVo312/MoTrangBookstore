"use client";

import React, { useEffect, useState } from "react";
import { X, Star, Heart, Bell, BookOpen, ShoppingBag, Check } from "lucide-react";
import type { Book } from "@/types/bookstore";
import { useBookstore } from "@/components/providers/BookstoreProvider";
import { BookCoverImage } from "@/components/ui/BookCoverImage";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatVND, formatDate } from "@/lib/utils";

export function BookDetailModal({ book, onClose }: { book: Book; onClose: () => void }) {
  const {
    reviews,
    wishlist,
    restockAlertIds,
    currentUser,
    addToCart,
    toggleWishlist,
    subscribeRestock,
    addReview,
    markBookViewed,
  } = useBookstore();

  const [tab, setTab] = useState<"preview" | "toc" | "reviews">("preview");
  const [restockEmail, setRestockEmail] = useState(currentUser.email);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  useEffect(() => {
    markBookViewed(book.id);
  }, [book.id, markBookViewed]);

  const isWished = wishlist.includes(book.id);
  const isSubscribed = restockAlertIds.includes(book.id);
  const bookReviews = reviews.filter((r) => r.bookId === book.id && r.status === "approved");

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 5) return;
    addReview(book.id, rating, comment.trim());
    setComment("");
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#1D1D1F]/40 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={book.title}
        className="relative z-10 grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-3xl bg-white shadow-2xl md:grid-cols-[300px_1fr]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng chi tiết sách"
          className="absolute right-4 top-4 z-20 rounded-full bg-white/90 p-2 text-[#1D1D1F] shadow-sm hover:bg-[#F5F5F7]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div
          className="flex flex-col items-center justify-between p-8"
          style={{ backgroundColor: book.coverTone }}
        >
          <div className="w-full max-w-[200px] overflow-hidden rounded-xl shadow-lg">
            <BookCoverImage
              src={book.coverUrl}
              alt={book.title}
              className="aspect-[2/3] w-full"
            />
          </div>
          <div className="mt-6 w-full space-y-2 text-xs text-[#1D1D1F]/80">
            <div className="flex justify-between">
              <span>ISBN</span>
              <span className="tabular-nums font-medium">{book.isbn}</span>
            </div>
            <div className="flex justify-between">
              <span>Nhà xuất bản</span>
              <span className="font-medium">{book.publisherName}</span>
            </div>
            <div className="flex justify-between">
              <span>Số trang</span>
              <span className="tabular-nums font-medium">{book.pages} trang</span>
            </div>
            <div className="flex justify-between">
              <span>Quy cách</span>
              <span className="font-medium">{book.format}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 pr-8">
            <StatusBadge tone="neutral">{book.categoryName}</StatusBadge>
            {book.stock === 0 ? (
              <StatusBadge tone="danger">Tạm hết hàng</StatusBadge>
            ) : book.stock <= book.lowStockThreshold ? (
              <StatusBadge tone="warning">Sắp hết ({book.stock} cuốn)</StatusBadge>
            ) : (
              <StatusBadge tone="success">Còn {book.stock} cuốn</StatusBadge>
            )}
          </div>

          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-[#1D1D1F]">
            {book.title}
          </h2>
          <p className="mt-1 text-sm text-[#6E6E73]">
            {book.authorName} · Xuất bản {book.publishYear}
          </p>

          <div className="mt-4 flex items-center gap-3">
            <span className="tabular-nums text-2xl font-semibold text-[#1D1D1F]">
              {formatVND(book.price)}
            </span>
            {book.originalPrice && (
              <span className="tabular-nums text-sm text-[#6E6E73] line-through">
                {formatVND(book.originalPrice)}
              </span>
            )}
            <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#1D1D1F]">
              <Star className="h-3.5 w-3.5 fill-[#B45309] text-[#B45309]" aria-hidden="true" />
              {book.rating} ({book.reviewCount})
            </span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#424245]">{book.description}</p>

          <div className="mt-5 flex flex-wrap gap-2.5">
            {book.stock > 0 ? (
              <button
                type="button"
                onClick={() => addToCart(book.id, 1)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#1D1D1F] px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                Thêm vào giỏ hàng
              </button>
            ) : (
              <div className="flex flex-1 flex-wrap gap-2">
                <input
                  value={restockEmail}
                  onChange={(e) => setRestockEmail(e.target.value)}
                  placeholder="Email nhận thông báo có hàng"
                  className="flex-1 rounded-full border border-[#E5E5EA] bg-[#F5F5F7] px-4 py-2.5 text-xs outline-none focus:border-[#0066CC]"
                />
                <button
                  type="button"
                  onClick={() => subscribeRestock(book.id, restockEmail)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0066CC] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#0055AD]"
                >
                  {isSubscribed ? <Check className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
                  {isSubscribed ? "Đã đăng ký" : "Báo khi có hàng"}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => toggleWishlist(book.id)}
              aria-label={isWished ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-3 text-sm font-medium transition-colors ${
                isWished
                  ? "border-[#F6C8C5] bg-[#FDECEC] text-[#C9342C]"
                  : "border-[#E5E5EA] bg-white text-[#1D1D1F] hover:bg-[#F5F5F7]"
              }`}
            >
              <Heart className={`h-4 w-4 ${isWished ? "fill-current" : ""}`} aria-hidden="true" />
              {isWished ? "Đã lưu" : "Yêu thích"}
            </button>
          </div>

          <div className="mt-7 border-b border-[#E5E5EA]">
            <div className="flex gap-6">
              {[
                { key: "preview", label: "Đọc thử" },
                { key: "toc", label: "Mục lục" },
                { key: "reviews", label: `Đánh giá (${bookReviews.length})` },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key as typeof tab)}
                  className={`border-b-2 pb-2.5 text-sm font-medium transition-colors ${
                    tab === t.key
                      ? "border-[#1D1D1F] text-[#1D1D1F]"
                      : "border-transparent text-[#6E6E73] hover:text-[#1D1D1F]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 flex-1">
            {tab === "preview" && (
              <div className="rounded-2xl border border-[#E5E5EA] bg-[#FBFBFD] p-6">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#6E6E73]">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  Trích đoạn đọc thử
                </div>
                <blockquote className="font-serif text-lg leading-relaxed text-[#1D1D1F]">
                  {book.sampleExcerpt}
                </blockquote>
              </div>
            )}

            {tab === "toc" && (
              <ol className="divide-y divide-[#E5E5EA] rounded-2xl border border-[#E5E5EA] bg-[#FBFBFD] px-5">
                {book.tableOfContents.map((chapter, idx) => (
                  <li key={idx} className="flex items-center gap-3 py-3 text-sm text-[#1D1D1F]">
                    <span className="tabular-nums text-xs font-medium text-[#6E6E73]">
                      0{idx + 1}
                    </span>
                    <span>{chapter}</span>
                  </li>
                ))}
              </ol>
            )}

            {tab === "reviews" && (
              <div className="space-y-4">
                <form onSubmit={handleReviewSubmit} className="rounded-2xl bg-[#F5F5F7] p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-[#1D1D1F]">Đánh giá của bạn:</span>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`Chấm ${star} sao`}
                      >
                        <Star
                          className={`h-4 w-4 ${
                            star <= rating ? "fill-[#B45309] text-[#B45309]" : "text-[#C7C7CC]"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Chia sẻ cảm nhận về cuốn sách này..."
                      className="flex-1 rounded-xl border border-[#E5E5EA] bg-white px-3.5 py-2 text-xs outline-none focus:border-[#0066CC]"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#1D1D1F] px-4 py-2 text-xs font-medium text-white hover:opacity-90"
                    >
                      Gửi
                    </button>
                  </div>
                </form>

                {bookReviews.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#6E6E73]">
                    Chưa có đánh giá nào cho tựa sách này.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {bookReviews.map((rev) => (
                      <li key={rev.id} className="rounded-2xl border border-[#E5E5EA] p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-[#1D1D1F]">{rev.userName}</span>
                          <span className="text-xs text-[#6E6E73]">{formatDate(rev.createdAt)}</span>
                        </div>
                        <div className="mt-1 flex gap-0.5">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star
                              key={i}
                              className="h-3 w-3 fill-[#B45309] text-[#B45309]"
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        <p className="mt-2 text-sm text-[#424245]">{rev.comment}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
