import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoadingStateProps {
  title?: string;
  description?: string;
  className?: string;
}

export function LoadingState({
  title = "Carregando informações...",
  description = "Aguarde enquanto preparamos os dados da interface.",
  className,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-[#E3EAF2] bg-white p-8 text-center shadow-[0_2px_10px_rgba(33,150,243,0.05)]",
        className
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#2196F3]">
        <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-base font-semibold text-[#263445]">{title}</h2>
      <p className="mt-1 max-w-md text-xs text-[#8291A5]">{description}</p>
    </div>
  );
}
