"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Algo não saiu como esperado",
  description = "Ocorreu um erro inesperado ao renderizar esta visualização. Tente novamente ou retorne à página inicial.",
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-[#E3EAF2] bg-white p-8 text-center shadow-[0_2px_10px_rgba(33,150,243,0.05)]"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFEBEE] text-[#C62828]">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-[#263445]">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-[#8291A5]">{description}</p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <Button variant="primary" onClick={onRetry}>
            <RotateCcw className="h-4 w-4" />
            Tentar novamente
          </Button>
        )}
        <Link href="/dashboard">
          <Button variant="outline">Ir para Visão geral</Button>
        </Link>
      </div>
    </div>
  );
}
