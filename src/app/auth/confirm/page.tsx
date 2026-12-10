import Link from "next/link";
import { type EmailOtpType } from "@supabase/supabase-js";
import { AlertCircle, CheckCircle2, Layers3 } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";

interface ConfirmPageProps {
  searchParams: Promise<{
    token_hash?: string;
    type?: string;
    next?: string;
  }>;
}

export default async function AuthConfirmPage({ searchParams }: ConfirmPageProps) {
  const params = await searchParams;
  const tokenHash = params.token_hash;
  const type = params.type as EmailOtpType | undefined;
  const nextPath =
    params.next && params.next.startsWith("/") && !params.next.startsWith("//")
      ? params.next
      : "/dashboard";

  let confirmed = false;
  let errorMessage =
    "O link de confirmação é inválido ou expirou. Solicite um novo link ou tente entrar novamente.";

  if (tokenHash && type) {
    try {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.auth.verifyOtp({
        type,
        token_hash: tokenHash,
      });

      if (!error) {
        confirmed = true;
      } else {
        errorMessage =
          error.message.toLowerCase().includes("expired")
            ? "Este link de confirmação expirou. Solicite um novo envio."
            : "Não foi possível validar o token de confirmação.";
      }
    } catch {
      errorMessage = "Erro ao processar a confirmação de e-mail.";
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#F5F9FF] via-[#E3F2FD]/60 to-[#F5F9FF] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#E3EAF2] bg-white p-8 text-center shadow-[0_12px_36px_rgba(33,150,243,0.12)]">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#2196F3] text-white">
          <Layers3 className="h-6 w-6" />
        </div>

        {confirmed ? (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E8F5E9] text-[#2E7D32]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-[#263445]">
              E-mail confirmado com sucesso
            </h1>
            <p className="mt-2 text-sm text-[#8291A5]">
              Sua conta foi verificada. Você já pode continuar para a plataforma Enterprise CMDB.
            </p>
            <div className="mt-6">
              <Link href={type === "recovery" ? "/reset-password" : nextPath}>
                <Button className="w-full">
                  {type === "recovery" ? "Redefinir senha" : "Acessar plataforma"}
                </Button>
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFEBEE] text-[#C62828]">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-[#263445]">
              Falha na confirmação
            </h1>
            <p className="mt-2 text-sm text-[#8291A5]">{errorMessage}</p>
            <div className="mt-6 flex flex-col gap-2">
              <Link href="/login">
                <Button className="w-full">Voltar ao login</Button>
              </Link>
              <Link href="/forgot-password">
                <Button variant="outline" className="w-full">
                  Solicitar recuperação de senha
                </Button>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
