"use client";

import React, { useState } from "react";
import { BookCoverImage } from "@/components/ui/BookCoverImage";
import { formatVND } from "@/lib/utils";
import type { Book } from "@/types/bookstore";

export function Book3DShowcase({
  book,
  onSelect,
}: {
  book: Book;
  onSelect: (book: Book) => void;
}) {
  const [tilt, setTilt] = useState({ rx: 6, ry: -18 });
  const [hovered, setHovered] = useState(false);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 18).toFixed(2)),
      ry: Number((x * 26).toFixed(2)),
    });
  };

  const reset = () => {
    setHovered(false);
    setTilt({ rx: 6, ry: -18 });
  };

  return (
    <div
      className="perspective-1200 relative flex flex-col items-center justify-center py-8"
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMove}
      onMouseLeave={reset}
    >
      {/* Ambient studio pedestal glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 h-16 w-56 rounded-full bg-black/45 blur-2xl"
      />

      <button
        type="button"
        onClick={() => onSelect(book)}
        aria-label={`Xem chi tiết sách nổi bật: ${book.title}`}
        className={`preserve-3d relative cursor-pointer transition-transform duration-200 ease-out focus:outline-none ${
          hovered ? "" : "hero-book-float"
        }`}
        style={
          hovered
            ? { transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.04)` }
            : undefined
        }
      >
        <div className="relative h-[320px] w-[214px] sm:h-[360px] sm:w-[240px]">
          {/* Spine & page stack for genuine 3D book volume */}
          <div className="book-spine" aria-hidden="true" />
          <div className="book-pages-edge" aria-hidden="true" />
          <div className="h-full w-full overflow-hidden rounded-r-lg rounded-l-[2px] border border-white/25 bg-[#F2F2F5] shadow-[0_30px_60px_rgba(0,0,0,0.45)]">
            <BookCoverImage src={book.coverUrl} alt={book.title} className="h-full w-full" />
            {/* Subtle glossy light sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/15 via-transparent to-white/20"
            />
          </div>
        </div>
      </button>

      {/* Floating glassmorphic product caption */}
      <div className="mt-6 flex items-center gap-4 rounded-2xl border border-white/20 bg-white/12 px-5 py-3 text-white backdrop-blur-xl shadow-lg">
        <div className="text-left">
          <p className="text-xs font-medium text-white/75">Tâm điểm hôm nay</p>
          <p className="max-w-[180px] truncate text-sm font-semibold">{book.title}</p>
        </div>
        <div className="h-7 w-px bg-white/20" />
        <span className="tabular-nums text-sm font-semibold text-white">
          {formatVND(book.price)}
        </span>
      </div>
    </div>
  );
}
