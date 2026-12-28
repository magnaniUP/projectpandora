"use server";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import {
  ACTIVE_BRANCH_COOKIE_NAME,
  ACTIVE_ORG_COOKIE_NAME,
  ACTIVE_SCOPE_COOKIE_NAME,
  AccessScope,
} from "./session";

export async function switchActiveScopeAction(input: {
  scope: AccessScope;
  organizationId?: string;
  branchId?: string;
}) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = supabase as any;
  const cookieStore = await cookies();
  const cookieOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
  };

  if (input.scope === "platform") {
    const { data: owner } = await sb
      .from("platform_owners")
      .select("id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle();

    if (!owner) {
      return { ok: false as const, error: "Acesso exclusivo ao Platform Owner." };
    }

    cookieStore.set(ACTIVE_SCOPE_COOKIE_NAME, "platform", cookieOpts);
    cookieStore.delete(ACTIVE_ORG_COOKIE_NAME);
    cookieStore.delete(ACTIVE_BRANCH_COOKIE_NAME);
    revalidatePath("/", "layout");
    return { ok: true as const };
  }

  if (input.scope === "organization" && input.organizationId) {
    const { data: owner } = await sb
      .from("platform_owners")
      .select("id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle();

    if (owner) {
      const { data: orgRow } = await sb
        .from("organizations")
        .select("id, deleted_at")
        .eq("id", input.organizationId)
        .is("deleted_at", null)
        .maybeSingle();

      if (!orgRow) {
        return { ok: false as const, error: "Organização não encontrada." };
      }

      cookieStore.set(ACTIVE_SCOPE_COOKIE_NAME, "organization", cookieOpts);
      cookieStore.set(ACTIVE_ORG_COOKIE_NAME, input.organizationId, cookieOpts);
      cookieStore.delete(ACTIVE_BRANCH_COOKIE_NAME);
      revalidatePath("/", "layout");
      return { ok: true as const };
    }

    const { data: membership } = await sb
      .from("organization_members")
      .select("organization_id, organizations!inner(id, status, deleted_at)")
      .eq("user_id", user.id)
      .eq("organization_id", input.organizationId)
      .eq("status", "active")
      .maybeSingle();

    const org = Array.isArray(membership?.organizations)
      ? membership.organizations[0]
      : membership?.organizations;

    if (!membership || !org || org.status !== "active" || org.deleted_at) {
      return {
        ok: false as const,
        error: "Você não possui acesso autorizado a esta organização.",
      };
    }

    cookieStore.set(ACTIVE_SCOPE_COOKIE_NAME, "organization", cookieOpts);
    cookieStore.set(ACTIVE_ORG_COOKIE_NAME, input.organizationId, cookieOpts);
    cookieStore.delete(ACTIVE_BRANCH_COOKIE_NAME);
    revalidatePath("/", "layout");
    return { ok: true as const };
  }

  if (input.scope === "branch" && input.branchId) {
    const { data: owner } = await sb
      .from("platform_owners")
      .select("id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle();

    if (owner) {
      const { data: brRow } = await sb
        .from("branches")
        .select("id, organization_id, deleted_at")
        .eq("id", input.branchId)
        .is("deleted_at", null)
        .maybeSingle();

      if (!brRow) {
        return { ok: false as const, error: "Filial não encontrada." };
      }

      cookieStore.set(ACTIVE_SCOPE_COOKIE_NAME, "branch", cookieOpts);
      cookieStore.set(ACTIVE_ORG_COOKIE_NAME, brRow.organization_id, cookieOpts);
      cookieStore.set(ACTIVE_BRANCH_COOKIE_NAME, input.branchId, cookieOpts);
      revalidatePath("/", "layout");
      return { ok: true as const };
    }

    const { data: bm } = await sb
      .from("branch_members")
      .select(
        "branch_id, organization_id, branches!inner(id, status, deleted_at, organizations!inner(status, deleted_at))"
      )
      .eq("user_id", user.id)
      .eq("branch_id", input.branchId)
      .eq("status", "active")
      .maybeSingle();

    const br = Array.isArray(bm?.branches) ? bm.branches[0] : bm?.branches;
    const org = br
      ? Array.isArray(br.organizations)
        ? br.organizations[0]
        : br.organizations
      : null;

    if (
      !bm ||
      !br ||
      br.status !== "active" ||
      br.deleted_at ||
      !org ||
      org.status !== "active" ||
      org.deleted_at
    ) {
      return {
        ok: false as const,
        error: "Você não possui acesso autorizado a esta filial.",
      };
    }

    cookieStore.set(ACTIVE_SCOPE_COOKIE_NAME, "branch", cookieOpts);
    cookieStore.set(ACTIVE_ORG_COOKIE_NAME, bm.organization_id, cookieOpts);
    cookieStore.set(ACTIVE_BRANCH_COOKIE_NAME, input.branchId, cookieOpts);
    revalidatePath("/", "layout");
    return { ok: true as const };
  }

  return { ok: false as const, error: "Escopo inválido." };
}

export async function switchActiveOrganizationAction(organizationId: string) {
  return switchActiveScopeAction({ scope: "organization", organizationId });
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();

  const cookieStore = await cookies();
  cookieStore.delete(ACTIVE_SCOPE_COOKIE_NAME);
  cookieStore.delete(ACTIVE_ORG_COOKIE_NAME);
  cookieStore.delete(ACTIVE_BRANCH_COOKIE_NAME);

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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: rows, error } = await (supabase as any).rpc("accept_invitation", {
    p_token_hash: tokenHash,
  });

  const accepted = Array.isArray(rows) ? rows[0] : rows;
  if (error || !accepted?.organization_id) {
    return {
      ok: false as const,
      error:
        error?.message ||
        "Não foi possível validar este convite. Verifique se ele pertence ao seu e-mail ou se expirou.",
    };
  }

  const cookieStore = await cookies();
  const cookieOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
  };

  cookieStore.set(ACTIVE_ORG_COOKIE_NAME, accepted.organization_id, cookieOpts);
  if (accepted.branch_id) {
    cookieStore.set(ACTIVE_SCOPE_COOKIE_NAME, "branch", cookieOpts);
    cookieStore.set(ACTIVE_BRANCH_COOKIE_NAME, accepted.branch_id, cookieOpts);
  } else {
    cookieStore.set(ACTIVE_SCOPE_COOKIE_NAME, "organization", cookieOpts);
    cookieStore.delete(ACTIVE_BRANCH_COOKIE_NAME);
  }

  revalidatePath("/", "layout");
  return { ok: true as const, organizationId: accepted.organization_id };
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createSupabaseAdminClient() as any;

  const { data: invite, error: inviteError } = await admin
    .from("invitations")
    .select("id, organization_id, branch_id, target_type, email, role_id, status, expires_at")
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
      .from("invitations")
      .update({ status: "expired" })
      .eq("id", invite.id);
    return { ok: false as const, error: "Este convite expirou." };
  }

  const { data: createdUser, error: createError } =
    await admin.auth.admin.createUser({
      email: invite.email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

  if (createError || !createdUser.user) {
    const alreadyExists =
      createError?.message?.toLowerCase().includes("already") ||
      createError?.message?.toLowerCase().includes("registered");

    return {
      ok: false as const,
      error: alreadyExists
        ? "Já existe uma conta cadastrada com este e-mail. Faça login e abra o link do convite."
        : "Não foi possível criar sua conta.",
    };
  }

  const userId = createdUser.user.id;

  await admin.from("profiles").upsert({
    id: userId,
    email: invite.email.toLowerCase(),
    full_name: fullName,
    status: "active",
  });

  if (invite.target_type === "organization_member") {
    const { data: om } = await admin
      .from("organization_members")
      .upsert(
        {
          organization_id: invite.organization_id,
          user_id: userId,
          status: "active",
        },
        { onConflict: "organization_id,user_id" }
      )
      .select("id")
      .single();

    if (om?.id) {
      const { data: existingRole } = await admin
        .from("member_roles")
        .select("id")
        .eq("organization_member_id", om.id)
        .eq("role_id", invite.role_id)
        .maybeSingle();

      if (!existingRole) {
        await admin.from("member_roles").insert({
          member_type: "organization",
          organization_member_id: om.id,
          role_id: invite.role_id,
        });
      }
    }
  } else if (invite.branch_id) {
    const { data: bm } = await admin
      .from("branch_members")
      .upsert(
        {
          organization_id: invite.organization_id,
          branch_id: invite.branch_id,
          user_id: userId,
          status: "active",
        },
        { onConflict: "branch_id,user_id" }
      )
      .select("id")
      .single();

    if (bm?.id) {
      const { data: existingRole } = await admin
        .from("member_roles")
        .select("id")
        .eq("branch_member_id", bm.id)
        .eq("role_id", invite.role_id)
        .maybeSingle();

      if (!existingRole) {
        await admin.from("member_roles").insert({
          member_type: "branch",
          branch_member_id: bm.id,
          role_id: invite.role_id,
        });
      }
    }
  }

  await admin
    .from("invitations")
    .update({
      status: "accepted",
      accepted_by: userId,
      accepted_at: new Date().toISOString(),
    })
    .eq("id", invite.id);

  const supabase = await createSupabaseServerClient();
  await supabase.auth.signInWithPassword({
    email: invite.email,
    password,
  });

  const cookieStore = await cookies();
  const cookieOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
  };
  cookieStore.set(ACTIVE_ORG_COOKIE_NAME, invite.organization_id, cookieOpts);
  if (invite.branch_id) {
    cookieStore.set(ACTIVE_SCOPE_COOKIE_NAME, "branch", cookieOpts);
    cookieStore.set(ACTIVE_BRANCH_COOKIE_NAME, invite.branch_id, cookieOpts);
  } else {
    cookieStore.set(ACTIVE_SCOPE_COOKIE_NAME, "organization", cookieOpts);
  }

  revalidatePath("/", "layout");
  return { ok: true as const, email: invite.email as string };
}
