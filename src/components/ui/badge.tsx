import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "primary" | "info" | "success" | "warning" | "danger" | "neutral";
}

const BADGE_VARIANTS: Record<NonNullable<BadgeProps["variant"]>, string> = {
  primary: "bg-[#E3F2FD] text-[#1976D2] border-[#BBDEFB]",
  info: "bg-[#E1F5FE] text-[#0277BD] border-[#B3E5FC]",
  success: "bg-[#E8F5E9] text-[#2E7D32] border-[#C8E6C9]",
  warning: "bg-[#FFF8E1] text-[#EF6C00] border-[#FFE082]",
  danger: "bg-[#FFEBEE] text-[#C62828] border-[#FFCDD2]",
  neutral: "bg-[#F5F9FF] text-[#8291A5] border-[#E3EAF2]",
};

export function Badge({
  className,
  variant = "primary",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        BADGE_VARIANTS[variant],
        className
      )}
      {...props}
    />
  );
}
