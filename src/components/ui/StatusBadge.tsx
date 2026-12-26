"use client";

import React from "react";
import { cn } from "@/lib/utils";

type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

const TONE_MAP: Record<BadgeTone, string> = {
  neutral: "bg-[#F5F5F7] text-[#1D1D1F] border-[#E5E5EA]",
  accent: "bg-[#EBF3FC] text-[#0055AD] border-[#C9E0F7]",
  success: "bg-[#E9F5EE] text-[#1F7A4C] border-[#C5E6D3]",
  warning: "bg-[#FEF5E7] text-[#B45309] border-[#F8DFB4]",
  danger: "bg-[#FDECEC] text-[#C9342C] border-[#F6C8C5]",
};

export function StatusBadge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium",
        TONE_MAP[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function getOrderTone(status: string): BadgeTone {
  switch (status) {
    case "delivered":
      return "success";
    case "shipping":
    case "assigned":
    case "cod_verified":
    case "confirmed":
      return "accent";
    case "pending":
    case "packing":
      return "warning";
    case "cancelled":
    case "delivery_failed":
    case "returned":
    case "returning":
      return "danger";
    default:
      return "neutral";
  }
}
