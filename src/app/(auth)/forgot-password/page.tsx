"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Mail, Send } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { tryGetPublicAppUrl } from "@/lib/env";
import { Button } from "@/components/ui/button";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setErrorMessage("Informe um endereço de e-mail válido.");
      return;
    }

    setLoading(true);
    try {
      const appUrl = tryGetPublicAppUrl();
      if (!appUrl.ok) {
        setErrorMessage(appUrl.error);
        return;
      }
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${appUrl.url}/auth/callback?next=/reset-password`;

      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo,
      });

      if (error) {
        setErrorMessage(
          "Não foi possível enviar o e-mail de recuperação. Tente novamente em instantes."
        );
        return;
      }

      setSent(true);
    } catch {
      setErrorMessage("Erro ao conectar com o serviço de autenticação.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-[#263445]">Recuperar senha</h2>
        <p className="mt-1 text-xs text-[#8291A5]">
          Informe seu e-mail cadastrado para receber o link de redefinição.
        </p>
      </div>

      {errorMessage && (
        <FeedbackBanner variant="error" message={errorMessage} />
      )}

      {sent ? (
        <div className="space-y-4">
          <FeedbackBanner
            variant="success"
            title="Solicitação enviada"
            message="Se o endereço informado estiver cadastrado, você receberá um e-mail com instruções para redefinir sua senha."
          />
          <Link href="/login" className="block">
            <Button variant="outline" className="w-full">
              <ArrowLeft className="h-4 w-4" />
              Voltar para o login
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="recovery-email"
              className="block text-xs font-semibold text-[#263445]"
            >
              E-mail corporativo
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]"
                aria-hidden="true"
              />
              <input
                id="recovery-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@empresa.com.br"
                className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-3 text-sm text-[#263445] placeholder:text-[#8291A5] focus:border-[#2196F3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2196F3]/20 transition-all"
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
                Enviando...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Enviar link de recuperação
              </>
            )}
          </Button>

          <Link
            href="/login"
            className="flex items-center justify-center gap-1.5 text-xs font-medium text-[#8291A5] hover:text-[#1976D2]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para o login
          </Link>
        </form>
      )}
    </div>
  );
}
