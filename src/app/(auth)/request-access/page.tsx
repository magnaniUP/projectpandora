import Link from "next/link";
import { ArrowLeft, Building2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function RequestAccessPage() {
  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#2196F3]">
          <Building2 className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#263445]">Solicitar acesso</h2>
          <p className="mt-1 text-xs text-[#8291A5]">
            Acesso controlado por organização (Multi-Tenant).
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-4 text-xs leading-relaxed text-[#263445] space-y-2">
        <p>
          Por segurança, a plataforma <strong>Enterprise CMDB</strong> não permite cadastro público irrestrito de empresas ou contas administrativas.
        </p>
        <p className="text-[#8291A5]">
          Para ingressar em uma organização existente, solicite ao <strong>Proprietário (Owner)</strong> ou <strong>Administrador (Admin)</strong> da sua empresa o envio de um convite oficial para o seu e-mail corporativo.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#BBDEFB] bg-[#E3F2FD]/60 p-3 text-xs text-[#1976D2]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Já recebeu um link de convite? Acesse o link enviado por e-mail para vincular sua conta à organização.
        </span>
      </div>

      <Link href="/login" className="block">
        <Button variant="outline" className="w-full">
          <ArrowLeft className="h-4 w-4" />
          Voltar para o login
        </Button>
      </Link>
    </div>
  );
}
