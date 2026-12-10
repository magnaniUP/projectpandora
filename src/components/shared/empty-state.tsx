import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  title = "Nenhum registro encontrado",
  description = "Ainda não existem itens cadastrados para exibição nesta visualização.",
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#CBD8E6] bg-[#F5F9FF]/60 p-8 text-center",
        className
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#2196F3]">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-[#263445]">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[#8291A5]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
