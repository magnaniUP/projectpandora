import { Building2, Clock, Layers3, LogOut } from "lucide-react";
import { signOutAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";

interface PendingAccessScreenProps {
  fullName: string;
  userEmail: string;
}

export function PendingAccessScreen({
  fullName,
  userEmail,
}: PendingAccessScreenProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#F5F9FF] via-[#E3F2FD]/60 to-[#F5F9FF] px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-[#E3EAF2] bg-white p-8 text-center shadow-[0_12px_36px_rgba(33,150,243,0.1)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2196F3] text-white">
          <Layers3 className="h-6 w-6" />
        </div>

        <div className="mx-auto mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#E3F2FD] text-[#1976D2]">
          <Clock className="h-6 w-6" />
        </div>

        <h1 className="mt-4 text-xl font-bold text-[#263445]">
          Acesso pendente de associação
        </h1>
        <p className="mt-2 text-sm text-[#8291A5]">
          Olá, <strong className="text-[#263445]">{fullName}</strong> ({userEmail}). Sua conta foi autenticada, mas ainda não está vinculada a nenhuma organização ativa.
        </p>

        <div className="mt-5 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-4 text-left text-xs leading-relaxed text-[#263445]">
          <div className="flex items-start gap-2.5">
            <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2196F3]" />
            <span>
              Por segurança Multi-Tenant, novas organizações não são criadas automaticamente no login. Solicite ao administrador da sua empresa o envio de um convite para este e-mail.
            </span>
          </div>
        </div>

        <form action={signOutAction} className="mt-6">
          <Button type="submit" variant="outline" className="w-full">
            <LogOut className="h-4 w-4" />
            Sair da conta
          </Button>
        </form>
      </div>
    </div>
  );
}
