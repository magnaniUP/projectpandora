import crypto from "node:crypto";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import { ROLE_LABELS } from "@/lib/permissions";
import { AcceptInviteCard } from "@/components/auth/accept-invite-card";
import { InvitedOnboardingCard } from "@/components/auth/invited-onboarding-card";
import { Button } from "@/components/ui/button";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

interface InviteAcceptPageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function InviteAcceptPage({
  searchParams,
}: InviteAcceptPageProps) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <div className="space-y-4">
        <FeedbackBanner
          variant="error"
          title="Convite inválido"
          message="Nenhum token de convite foi informado na URL."
        />
        <Link href="/login" className="block">
          <Button variant="outline" className="w-full">
            Ir para o login
          </Button>
        </Link>
      </div>
    );
  }

  const tokenHash = crypto
    .createHash("sha256")
    .update(token.trim())
    .digest("hex");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createSupabaseAdminClient() as any;
  const { data: invite } = await admin
    .from("invitations")
    .select(
      "id, email, target_type, status, expires_at, organizations (name), branches (name), roles (code, name)"
    )
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (!invite || invite.status !== "pending") {
    return (
      <div className="space-y-4">
        <FeedbackBanner
          variant="error"
          title="Convite indisponível"
          message="Este convite é inválido, foi cancelado ou já foi utilizado."
        />
        <Link href="/login" className="block">
          <Button variant="outline" className="w-full">
            Ir para o login
          </Button>
        </Link>
      </div>
    );
  }

  if (new Date(invite.expires_at).getTime() < Date.now()) {
    return (
      <div className="space-y-4">
        <FeedbackBanner
          variant="error"
          title="Convite expirado"
          message="O prazo deste convite expirou. Solicite ao administrador o reenvio do convite."
        />
        <Link href="/login" className="block">
          <Button variant="outline" className="w-full">
            Ir para o login
          </Button>
        </Link>
      </div>
    );
  }

  const org = Array.isArray(invite.organizations)
    ? invite.organizations[0]
    : invite.organizations;
  const branch = Array.isArray(invite.branches)
    ? invite.branches[0]
    : invite.branches;
  const roleObj = Array.isArray(invite.roles)
    ? invite.roles[0]
    : invite.roles;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#2196F3]">
          <MailCheck className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#263445]">
            Convite de Organização
          </h2>
          <p className="mt-1 text-xs text-[#8291A5]">
            A validação de organização, papel e expiração ocorre diretamente no servidor.
          </p>
        </div>
      </div>

      {user ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3 text-xs text-[#263445]">
            Conectado como <strong>{user.email}</strong>.
          </div>
          <AcceptInviteCard token={token} />
        </div>
      ) : (
        <InvitedOnboardingCard
          token={token}
          invitedEmail={invite.email}
          organizationName={
            branch?.name ? `${org?.name || "Organização"} • ${branch.name}` : org?.name || "Organização"
          }
          roleLabel={roleObj?.name || ROLE_LABELS[roleObj?.code || ""] || "Membro"}
        />
      )}
    </div>
  );
}
