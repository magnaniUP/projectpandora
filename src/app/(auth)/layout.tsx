import { ShieldCheck } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#F5F9FF] via-[#E3F2FD]/70 to-[#F5F9FF] px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/pandora-logo-dark.png"
            alt="Pandora Enterprise"
            className="h-12 w-auto max-w-[260px] object-contain"
          />
          <p className="mt-1.5 text-xs font-medium text-[#8291A5]">
            Plataforma Multi-Tenant de ITSM &amp; CMDB
          </p>
        </div>

        {/* Auth Card */}
        <div className="rounded-2xl border border-[#E3EAF2] bg-white p-6 sm:p-8 shadow-[0_12px_36px_rgba(33,150,243,0.1)]">
          {children}
        </div>

        {/* Security Footer */}
        <div className="flex items-center justify-center gap-2 text-xs text-[#8291A5]">
          <ShieldCheck className="h-4 w-4 text-[#2196F3]" aria-hidden="true" />
          <span>Autenticação protegida via Supabase Auth &amp; RLS</span>
        </div>
      </div>
    </div>
  );
}
