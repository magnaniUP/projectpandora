"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Loader2, Lock, User } from "lucide-react";
import { registerAndAcceptInvitationAction } from "@/lib/auth/actions";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

interface InvitedOnboardingCardProps {
  token: string;
  invitedEmail: string;
  organizationName: string;
  roleLabel: string;
}

export function InvitedOnboardingCard({
  token,
  invitedEmail,
  organizationName,
  roleLabel,
}: InvitedOnboardingCardProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleRegisterAndAccept(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    if (fullName.trim().length < 2) {
      setErrorMessage("Informe seu nome completo.");
      return;
    }
    if (password.length < 8) {
      setErrorMessage("A senha deve conter pelo menos 8 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("As senhas não coincidem.");
      return;
    }

    setLoading(true);
    try {
      const res = await registerAndAcceptInvitationAction({
        token,
        fullName,
        password,
      });

      if (!res.ok) {
        setErrorMessage(res.error);
        return;
      }

      const supabase = createSupabaseBrowserClient();
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: res.email,
        password,
      });

      if (signInErr) {
        router.push("/login");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorMessage("Erro ao concluir o cadastro do convite.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#BBDEFB] bg-[#E3F2FD]/60 p-3.5 text-xs text-[#263445] space-y-1">
        <p>
          <span className="text-[#8291A5]">Organização:</span>{" "}
          <strong>{organizationName}</strong>
        </p>
        <p>
          <span className="text-[#8291A5]">Função atribuída:</span>{" "}
          <strong>{roleLabel}</strong>
        </p>
        <p>
          <span className="text-[#8291A5]">E-mail convidado:</span>{" "}
          <strong className="font-mono">{invitedEmail}</strong>
        </p>
      </div>

      {errorMessage && (
        <FeedbackBanner variant="error" message={errorMessage} />
      )}

      <form onSubmit={handleRegisterAndAccept} className="space-y-3.5" noValidate>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[#263445]">
            Nome completo *
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]" />
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Seu nome completo"
              className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[#263445]">
            Crie sua senha *
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]" />
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-10 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#8291A5] hover:bg-[#E3F2FD] cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[#263445]">
            Confirmar senha *
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]" />
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repita a senha"
              className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={loading}
          className="w-full"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Criando conta e vinculando...
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" />
              Criar conta e aceitar convite
            </>
          )}
        </Button>
      </form>

      <div className="border-t border-[#E3EAF2] pt-3 text-center text-xs text-[#8291A5]">
        Já possui conta na plataforma?{" "}
        <Link
          href={`/login?redirectTo=${encodeURIComponent(`/invite/accept?token=${token}`)}`}
          className="font-semibold text-[#2196F3] hover:underline"
        >
          Entrar para aceitar convite
        </Link>
      </div>
    </div>
  );
}
