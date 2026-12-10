"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

function evaluatePasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
} {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (!password) return { score: 0, label: "Digite uma senha forte", color: "bg-[#DCE6F2]" };
  if (score <= 1) return { score: 1, label: "Fraca", color: "bg-rose-500" };
  if (score === 2) return { score: 2, label: "Razoável", color: "bg-amber-500" };
  if (score === 3) return { score: 3, label: "Boa", color: "bg-[#64B5F6]" };
  return { score: 4, label: "Forte", color: "bg-emerald-500" };
}

export function PlatformSetupForm({
  initialized,
  secretConfigured,
}: {
  initialized: boolean;
  secretConfigured: boolean;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [setupSecret, setSetupSecret] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [emailConfirmNotice, setEmailConfirmNotice] = useState<string | null>(null);

  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);

  if (initialized) {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E3F2FD] text-[#1976D2]">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#263445]">
            Configuração inicial já concluída
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#607286]">
            Esta instância do Enterprise CMDB já possui um Platform Owner cadastrado. O cadastro inicial está permanentemente bloqueado por segurança.
          </p>
        </div>
        <Link href="/login" className="block">
          <Button variant="primary" size="lg" className="w-full">
            Ir para o Login
          </Button>
        </Link>
      </div>
    );
  }

  if (!secretConfigured) {
    return (
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
          <div className="space-y-1">
            <div className="font-bold">Inicialização bloqueada pelo servidor</div>
            <p className="leading-relaxed">
              O código de inicialização (<code>PLATFORM_SETUP_SECRET</code>, mínimo 16 caracteres) ainda não foi configurado nas variáveis de ambiente do servidor. Configure-o e reinicie a aplicação para liberar o cadastro único do Platform Owner.
            </p>
          </div>
        </div>
        <Link href="/login" className="block">
          <Button variant="outline" size="lg" className="w-full">
            Voltar ao Login
          </Button>
        </Link>
      </div>
    );
  }

  if (emailConfirmNotice) {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#263445]">
            Confirme seu e-mail para continuar
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#607286]">
            {emailConfirmNotice}
          </p>
        </div>
        <Link href="/login" className="block">
          <Button variant="primary" size="lg" className="w-full">
            Acessar Login
          </Button>
        </Link>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setErrorMsg(null);

    if (fullName.trim().length < 3) {
      setErrorMsg("Informe o nome completo (mínimo 3 caracteres).");
      return;
    }
    if (!email.trim()) {
      setErrorMsg("Informe o e-mail corporativo.");
      return;
    }
    if (strength.score < 4) {
      setErrorMsg(
        "A senha deve ter no mínimo 8 caracteres, com maiúscula, minúscula, número e símbolo."
      );
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("A confirmação de senha não confere.");
      return;
    }
    if (!setupSecret.trim()) {
      setErrorMsg("Informe o código de inicialização da plataforma.");
      return;
    }

    setLoading(true);
    try {
      const resp = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          confirmPassword,
          setupSecret: setupSecret.trim(),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        requiresEmailConfirmation?: boolean;
        redirectTo?: string;
        message?: string;
        error?: string;
      };

      if (!resp.ok || !data.ok) {
        setErrorMsg(data.error || "Não foi possível concluir o cadastro inicial.");
        setLoading(false);
        return;
      }

      if (data.requiresEmailConfirmation) {
        setEmailConfirmNotice(
          data.message ||
            "Platform Owner cadastrado. Confirme o link enviado ao seu e-mail antes de acessar."
        );
        setLoading(false);
        return;
      }

      window.location.replace(data.redirectTo || "/dashboard");
    } catch {
      setErrorMsg("Erro de rede ao conectar com o servidor de inicialização.");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-[#263445]">
          Configuração inicial da plataforma
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#607286]">
          Cadastre o proprietário principal do Enterprise CMDB para iniciar a administração da plataforma.
        </p>
      </div>

      {errorMsg && <FeedbackBanner variant="error" message={errorMsg} />}

      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        <div className="space-y-1">
          <label htmlFor="setup-name" className="block text-xs font-semibold text-[#263445]">
            Nome completo
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]" />
            <input
              id="setup-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nome completo do proprietário"
              className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2196F3]/20"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="setup-email" className="block text-xs font-semibold text-[#263445]">
            E-mail
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]" />
            <input
              id="setup-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="proprietario@empresa.com.br"
              className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2196F3]/20"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="setup-password" className="block text-xs font-semibold text-[#263445]">
            Senha
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]" />
            <input
              id="setup-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres fortes"
              className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-10 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2196F3]/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#8291A5] hover:bg-[#E3F2FD] hover:text-[#1976D2] cursor-pointer"
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <div className="flex items-center justify-between pt-1">
            <div className="flex flex-1 gap-1 pr-3">
              {[1, 2, 3, 4].map((step) => (
                <div
                  key={step}
                  className={`h-1.5 flex-1 rounded-full ${
                    strength.score >= step ? strength.color : "bg-[#E3EAF2]"
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] font-medium text-[#607286]">{strength.label}</span>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="setup-confirm" className="block text-xs font-semibold text-[#263445]">
            Confirmar senha
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]" />
            <input
              id="setup-confirm"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repita a senha"
              className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2196F3]/20"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="setup-secret" className="block text-xs font-semibold text-[#263445]">
            Código de inicialização da plataforma
          </label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]" />
            <input
              id="setup-secret"
              type="password"
              required
              autoComplete="off"
              value={setupSecret}
              onChange={(e) => setSetupSecret(e.target.value)}
              placeholder="Código configurado no servidor"
              className="h-10 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-3 text-sm text-[#263445] focus:border-[#2196F3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2196F3]/20"
            />
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={loading}
          className="w-full mt-2"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Inicializando plataforma...
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4" />
              Concluir Cadastro do Platform Owner
            </>
          )}
        </Button>
      </form>
    </div>
  );
}
