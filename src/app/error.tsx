"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/shared/error-state";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Erro capturado pelo boundary global:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#F5F9FF] p-6 flex items-center justify-center">
      <div className="w-full max-w-lg">
        <ErrorState onRetry={reset} />
      </div>
    </div>
  );
}
