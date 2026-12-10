"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, Loader2, Lock } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const supabase = createSupabaseBrowserClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (active) {
          setHasSession(Boolean(user));
        }
      } catch {
        if (active) setHasSession(false);
      } finally {
        if (active) setCheckingSession(false);
      }
    }
    checkSession();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (password.length < 8) {
      setErrorMessage("A nova senha deve conter pelo menos 8 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("As senhas informadas não coincidem.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        const lower = error.message.toLowerCase();
        setErrorMessage(
          lower.includes("expired") || lower.includes("session")
            ? "O link de redefinição expirou. Solicite uma nova recuperação de senha."
            : "Não foi possível atualizar a senha. Tente novamente."
        );
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        router.push("/dashboard");
        router.refresh();
      }, 1500);
    } catch {
      setErrorMessage("Erro ao atualizar a senha.");
    } finally {
      setLoading(false);
    }
  }

  if (checkingSession) {
    return (
      <div className="py-8 text-center text-xs text-[#8291A5]">
        Validando link de redefinição...
      </div>
    );
  }

  if (!hasSession) {
    return (
      <div className="space-y-4">
        <FeedbackBanner
          variant="error"
          title="Link inválido ou expirado"
          message="Não foi encontrada uma sessão válida de recuperação. Solicite um novo link para redefinir sua senha."
        />
        <Link href="/forgot-password" className="block">
          <Button variant="primary" className="w-full">
            Solicitar novo link
          </Button>
        </Link>
        <Link href="/login" className="block">
          <Button variant="outline" className="w-full">
            Voltar ao login
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-[#263445]">Redefinir senha</h2>
        <p className="mt-1 text-xs text-[#8291A5]">
          Defina uma nova senha segura (mínimo de 8 caracteres).
        </p>
      </div>

      {errorMessage && (
        <FeedbackBanner variant="error" message={errorMessage} />
      )}

      {success ? (
        <FeedbackBanner
          variant="success"
          title="Senha atualizada"
          message="Sua senha foi redefinida com sucesso. Redirecionando..."
        />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="new-password"
              className="block text-xs font-semibold text-[#263445]"
            >
              Nova senha
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]"
                aria-hidden="true"
              />
              <input
                id="new-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-10 text-sm text-[#263445] placeholder:text-[#8291A5] focus:border-[#2196F3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2196F3]/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#8291A5] hover:bg-[#E3F2FD] hover:text-[#1976D2] cursor-pointer"
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="confirm-password"
              className="block text-xs font-semibold text-[#263445]"
            >
              Confirmar nova senha
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]"
                aria-hidden="true"
              />
              <input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a nova senha"
                className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-3 text-sm text-[#263445] placeholder:text-[#8291A5] focus:border-[#2196F3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2196F3]/20"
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
                Salvando...
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4" />
                Salvar nova senha
              </>
            )}
          </Button>
        </form>
      )}
    </div>
  );
}
