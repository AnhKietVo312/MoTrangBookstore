"use client";

import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const DEFAULT_COVER = "/images/default-book-cover.svg";

export function BookCoverImage({
  src,
  alt,
  className,
}: {
  src?: string | null;
  alt: string;
  className?: string;
}) {
  const cleanSrc = src && src.trim().length > 0 ? src.trim() : DEFAULT_COVER;
  const [currentSrc, setCurrentSrc] = useState(cleanSrc);

  useEffect(() => {
    setCurrentSrc(src && src.trim().length > 0 ? src.trim() : DEFAULT_COVER);
  }, [src]);

  return (
    <img
      src={currentSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => {
        if (currentSrc !== DEFAULT_COVER) {
          setCurrentSrc(DEFAULT_COVER);
        }
      }}
      className={cn("bg-[#F2F2F5] object-cover", className)}
    />
  );
}
