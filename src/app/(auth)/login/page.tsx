"use client";

import { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, LogIn, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

function LoginForm() {
  const searchParams = useSearchParams();

  const rawRedirect = searchParams.get("redirectTo");
  const redirectTo =
    rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
      ? rawRedirect
      : "/dashboard";
  const callbackError = searchParams.get("error");

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    callbackError === "callback_invalid"
      ? "O link de autenticação é inválido ou expirou. Tente novamente."
      : null
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const formData = new FormData(event.currentTarget);
    const trimmedEmail = (
      email ||
      emailRef.current?.value ||
      String(formData.get("email") ?? "")
    ).trim();
    const effectivePassword =
      password ||
      passwordRef.current?.value ||
      String(formData.get("password") ?? "");

    if (!trimmedEmail || !effectivePassword) {
      setErrorMessage("Informe seu e-mail corporativo e senha.");
      return;
    }

    setLoading(true);
    try {
      const resp = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: trimmedEmail,
          password: effectivePassword,
          redirectTo,
        }),
      });

      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        redirectTo?: string;
        error?: string;
      };

      if (!resp.ok || !data.ok) {
        setErrorMessage(
          data.error ||
            "Não foi possível entrar no momento. Verifique suas credenciais e tente novamente."
        );
        setLoading(false);
        return;
      }

      window.location.replace(data.redirectTo || redirectTo);
    } catch {
      setErrorMessage("Erro ao conectar com o serviço de autenticação.");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-[#263445]">Acessar plataforma</h2>
        <p className="mt-1 text-xs text-[#8291A5]">
          Entre com suas credenciais corporativas para continuar.
        </p>
      </div>

      {errorMessage && (
        <FeedbackBanner variant="error" message={errorMessage} />
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label
            htmlFor="email"
            className="block text-xs font-semibold text-[#263445]"
          >
            E-mail
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]"
              aria-hidden="true"
            />
            <input
              ref={emailRef}
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@empresa.com.br"
              className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-3 text-sm text-[#263445] placeholder:text-[#8291A5] focus:border-[#2196F3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2196F3]/20 transition-all"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-[#263445]"
            >
              Senha
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[#2196F3] hover:text-[#1976D2] hover:underline"
            >
              Esqueci minha senha
            </Link>
          </div>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]"
              aria-hidden="true"
            />
            <input
              ref={passwordRef}
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-10 text-sm text-[#263445] placeholder:text-[#8291A5] focus:border-[#2196F3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2196F3]/20 transition-all"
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

        <label className="flex items-center gap-2 text-xs text-[#263445] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={rememberSession}
            onChange={(e) => setRememberSession(e.target.checked)}
            className="h-4 w-4 rounded border-[#E3EAF2] accent-[#2196F3] text-[#2196F3] focus:ring-[#2196F3]/30"
          />
          <span>Manter sessão conectada neste navegador</span>
        </label>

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
              Entrando...
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" />
              Entrar
            </>
          )}
        </Button>
      </form>

      <div className="border-t border-[#E3EAF2] pt-4 text-center text-xs text-[#8291A5]">
        Ainda não possui acesso?{" "}
        <Link
          href="/request-access"
          className="font-semibold text-[#2196F3] hover:text-[#1976D2] hover:underline"
        >
          Solicitar acesso
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="py-8 text-center text-xs text-[#8291A5]">
          Carregando formulário de acesso...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
