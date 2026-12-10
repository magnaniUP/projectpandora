import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NotFoundState() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-[#E3EAF2] bg-white p-8 text-center shadow-[0_4px_20px_rgba(33,150,243,0.08)]">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E3F2FD] text-[#2196F3]">
          <FileQuestion className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#2196F3]">
          Erro 404
        </p>
        <h1 className="mt-1 text-xl font-bold text-[#263445]">
          Página não encontrada
        </h1>
        <p className="mt-2 text-sm text-[#8291A5]">
          O endereço solicitado não existe ou foi movido dentro da plataforma Enterprise CMDB.
        </p>
        <div className="mt-6">
          <Link href="/dashboard">
            <Button variant="primary">Voltar para o Dashboard</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
