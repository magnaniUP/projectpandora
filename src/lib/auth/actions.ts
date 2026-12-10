"use server";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import { ACTIVE_ORG_COOKIE_NAME } from "./session";

export async function switchActiveOrganizationAction(organizationId: string) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // Valida no banco (com RLS) se o usuário realmente pertence à organização solicitada
  const { data: membership, error: memberError } = await supabase
    .from("organization_members")
    .select("organization_id, organizations!inner(id, status)")
    .eq("user_id", user.id)
    .eq("organization_id", organizationId)
    .eq("status", "active")
    .maybeSingle();

  if (memberError || !membership) {
    return {
      ok: false as const,
      error: "Você não possui acesso autorizado a esta organização.",
    };
  }

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_ORG_COOKIE_NAME, organizationId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
  });

  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();

  const cookieStore = await cookies();
  cookieStore.delete(ACTIVE_ORG_COOKIE_NAME);

  redirect("/login");
}

export async function acceptInvitationAction(rawToken: string) {
  const token = rawToken.trim();
  if (!token) {
    return { ok: false as const, error: "Token de convite inválido." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false as const,
      error: "Faça login para aceitar o convite.",
    };
  }

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const { data: organizationId, error } = await supabase.rpc(
    "accept_organization_invitation",
    { p_token_hash: tokenHash }
  );

  if (error || !organizationId) {
    return {
      ok: false as const,
      error:
        error?.message ||
        "Não foi possível validar este convite. Verifique se ele pertence ao seu e-mail ou se expirou.",
    };
  }

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_ORG_COOKIE_NAME, organizationId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
  });

  revalidatePath("/", "layout");
  return { ok: true as const, organizationId };
}

export async function registerAndAcceptInvitationAction(input: {
  token: string;
  fullName: string;
  password: string;
}) {
  const token = input.token.trim();
  const fullName = input.fullName.trim();
  const password = input.password;

  if (!token) {
    return { ok: false as const, error: "Token de convite inválido." };
  }
  if (fullName.length < 2) {
    return { ok: false as const, error: "Informe seu nome completo." };
  }
  if (password.length < 8) {
    return {
      ok: false as const,
      error: "A senha deve conter pelo menos 8 caracteres.",
    };
  }

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const admin = createSupabaseAdminClient();

  const { data: invite, error: inviteError } = await admin
    .from("organization_invitations")
    .select("id, organization_id, email, role, status, expires_at")
    .eq("token_hash", tokenHash)
    .eq("status", "pending")
    .maybeSingle();

  if (inviteError || !invite) {
    return {
      ok: false as const,
      error: "Convite inválido, cancelado ou já utilizado.",
    };
  }

  if (new Date(invite.expires_at).getTime() < Date.now()) {
    await admin
      .from("organization_invitations")
      .update({ status: "expired" })
      .eq("id", invite.id);
    return { ok: false as const, error: "Este convite expirou." };
  }

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: invite.email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (createErr || !created.user) {
    const msg = createErr?.message?.toLowerCase() ?? "";
    if (msg.includes("already") || msg.includes("exists") || msg.includes("registered")) {
      return {
        ok: false as const,
        error:
          "Já existe uma conta cadastrada com este e-mail. Use a aba 'Já tenho conta' para entrar e aceitar o convite.",
      };
    }
    return {
      ok: false as const,
      error: "Não foi possível criar sua conta para este convite.",
    };
  }

  const userId = created.user.id;

  await admin.from("profiles").upsert({
    id: userId,
    full_name: fullName,
    email: invite.email.toLowerCase(),
    status: "active",
  });

  const { error: memberErr } = await admin
    .from("organization_members")
    .upsert(
      {
        organization_id: invite.organization_id,
        user_id: userId,
        role: invite.role,
        status: "active",
      },
      { onConflict: "organization_id,user_id" }
    );

  if (memberErr) {
    return {
      ok: false as const,
      error: "Conta criada, mas não foi possível vincular à organização.",
    };
  }

  await admin
    .from("organization_invitations")
    .update({ status: "accepted", accepted_at: new Date().toISOString() })
    .eq("id", invite.id);

  await admin.from("audit_logs").insert({
    organization_id: invite.organization_id,
    user_id: userId,
    action: "ACCEPT_INVITATION",
    entity_type: "organization_invitation",
    entity_id: invite.id,
    description: `Usuário ${invite.email} criou conta e aceitou convite como ${invite.role}.`,
    metadata: { email: invite.email, role: invite.role },
  });

  return { ok: true as const, email: invite.email };
}
