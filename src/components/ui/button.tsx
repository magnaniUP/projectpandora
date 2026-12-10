import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "soft";
  size?: "sm" | "md" | "lg" | "icon";
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-[#2196F3] text-white hover:bg-[#1976D2] active:bg-[#1565C0] shadow-sm shadow-[#2196F3]/20",
  secondary:
    "bg-[#64B5F6] text-white hover:bg-[#2196F3]",
  outline:
    "bg-white text-[#263445] border border-[#E3EAF2] hover:bg-[#F5F9FF] hover:border-[#64B5F6]",
  ghost:
    "bg-transparent text-[#263445] hover:bg-[#E3F2FD] hover:text-[#1976D2]",
  soft:
    "bg-[#E3F2FD] text-[#1976D2] hover:bg-[#BBDEFB]",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-8 px-3 text-xs rounded-lg",
  md: "h-9 px-4 text-sm rounded-lg",
  lg: "h-10 px-5 text-sm rounded-xl",
  icon: "h-9 w-9 rounded-lg",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2196F3]/40 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
