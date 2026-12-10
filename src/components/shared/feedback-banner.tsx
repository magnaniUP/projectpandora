import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export type FeedbackVariant = "info" | "success" | "warning" | "error";

const VARIANT_STYLES: Record<
  FeedbackVariant,
  { container: string; icon: typeof Info; iconColor: string }
> = {
  info: {
    container: "border-[#BBDEFB] bg-[#E3F2FD]/70 text-[#1976D2]",
    icon: Info,
    iconColor: "text-[#2196F3]",
  },
  success: {
    container: "border-[#C8E6C9] bg-[#E8F5E9] text-[#2E7D32]",
    icon: CheckCircle2,
    iconColor: "text-[#2E7D32]",
  },
  warning: {
    container: "border-[#FFE082] bg-[#FFF8E1] text-[#EF6C00]",
    icon: AlertTriangle,
    iconColor: "text-[#EF6C00]",
  },
  error: {
    container: "border-[#FFCDD2] bg-[#FFEBEE] text-[#C62828]",
    icon: AlertCircle,
    iconColor: "text-[#C62828]",
  },
};

interface FeedbackBannerProps {
  variant?: FeedbackVariant;
  title?: string;
  message: string;
  className?: string;
}

export function FeedbackBanner({
  variant = "info",
  title,
  message,
  className,
}: FeedbackBannerProps) {
  const styles = VARIANT_STYLES[variant];
  const Icon = styles.icon;

  return (
    <div
      role="status"
      className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3 text-xs",
        styles.container,
        className
      )}
    >
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", styles.iconColor)} aria-hidden="true" />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <p className={cn(title && "mt-0.5")}>{message}</p>
      </div>
    </div>
  );
}
