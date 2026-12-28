"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext, hasContextPermission } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit";
import { tryGetPublicAppUrl } from "@/lib/env";

const INVITE_TTL_DAYS = 7;

export async function createScopedInvitationAction(input: {
  email: string;
  organizationId: string;
  branchId?: string | null;
  targetType: "organization_member" | "branch_member";
  roleId: string;
  permissionOverrides?: Array<{ permissionCode: string; effect: "allow" | "deny" }>;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { ok: false as const, error: "Usuário não autenticado." };

  const email = input.email.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    return { ok: false as const, error: "Informe um e-mail válido." };
  }

  if (input.targetType === "branch_member" && !input.branchId) {
    return { ok: false as const, error: "Selecione a filial para o usuário de filial." };
  }
  if (input.targetType === "organization_member" && input.branchId) {
    return { ok: false as const, error: "Usuário da organização não pode estar vinculado a uma filial." };
  }

  if (
    !ctx.user.isPlatformOwner &&
    !hasContextPermission(ctx, "users.create") &&
    !hasContextPermission(ctx, "users.manage")
  ) {
    return { ok: false as const, error: "Sem permissão para convidar usuários." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const { data: invitation, error } = await supabase
    .from("invitations")
    .insert({
      email,
      organization_id: input.organizationId,
      branch_id: input.targetType === "branch_member" ? input.branchId : null,
      target_type: input.targetType,
      role_id: input.roleId,
      permission_overrides: (input.permissionOverrides ?? []).map((o) => ({
        permission_code: o.permissionCode,
        effect: o.effect,
      })),
      token_hash: tokenHash,
      invited_by: ctx.user.id,
      status: "pending",
      expires_at: expiresAt,
    })
    .select("id")
    .single();

  if (error || !invitation) {
    return { ok: false as const, error: error?.message || "Não foi possível criar o convite." };
  }

  await recordAuditLog({
    organizationId: input.organizationId,
    branchId: input.branchId ?? null,
    userId: ctx.user.id,
    actorType: ctx.user.isPlatformOwner
      ? "platform_owner"
      : ctx.activeScope === "organization"
        ? "organization_member"
        : "branch_member",
    action: "SEND_INVITATION",
    entityType: "invitations",
    entityId: invitation.id,
    newValues: { email, targetType: input.targetType, roleId: input.roleId },
  });

  revalidatePath("/users");
  const invitePath = `/invite/accept?token=${rawToken}`;
  const appUrlRes = tryGetPublicAppUrl();
  return {
    ok: true as const,
    invitationId: invitation.id,
    inviteUrl: appUrlRes.ok ? `${appUrlRes.url}${invitePath}` : invitePath,
  };
}

export async function updateScopedMemberStatusAction(input: {
  memberId: string;
  memberType: "organization" | "branch";
  organizationId: string;
  branchId?: string | null;
  status: "active" | "suspended";
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { ok: false as const, error: "Sessão inválida." };

  if (
    !ctx.user.isPlatformOwner &&
    !hasContextPermission(ctx, "users.edit") &&
    !hasContextPermission(ctx, "users.manage")
  ) {
    return { ok: false as const, error: "Sem permissão para alterar status de usuários." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const table = input.memberType === "organization" ? "organization_members" : "branch_members";

  const { error } = await supabase
    .from(table)
    .update({ status: input.status })
    .eq("id", input.memberId);

  if (error) {
    return { ok: false as const, error: "Não foi possível atualizar o status do usuário." };
  }

  await recordAuditLog({
    organizationId: input.organizationId,
    branchId: input.branchId ?? null,
    userId: ctx.user.id,
    actorType: ctx.user.isPlatformOwner
      ? "platform_owner"
      : ctx.activeScope === "organization"
        ? "organization_member"
        : "branch_member",
    action: input.status === "suspended" ? "SUSPEND_USER" : "REACTIVATE_USER",
    entityType: table,
    entityId: input.memberId,
    newValues: { status: input.status },
  });

  revalidatePath("/users");
  return { ok: true as const };
}

export async function updateScopedMemberRoleAction(input: {
  memberId: string;
  memberType: "organization" | "branch";
  organizationId: string;
  branchId?: string | null;
  roleId: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { ok: false as const, error: "Sessão inválida." };

  if (!ctx.user.isPlatformOwner && !hasContextPermission(ctx, "users.manage")) {
    return { ok: false as const, error: "Sem permissão para alterar perfis." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const fkCol = input.memberType === "organization" ? "organization_member_id" : "branch_member_id";

  await supabase.from("member_roles").delete().eq(fkCol, input.memberId);

  const { error } = await supabase.from("member_roles").insert({
    member_type: input.memberType,
    [fkCol]: input.memberId,
    role_id: input.roleId,
    assigned_by: ctx.user.id,
  });

  if (error) {
    return { ok: false as const, error: error.message || "Não foi possível atualizar o perfil." };
  }

  await recordAuditLog({
    organizationId: input.organizationId,
    branchId: input.branchId ?? null,
    userId: ctx.user.id,
    actorType: ctx.user.isPlatformOwner
      ? "platform_owner"
      : ctx.activeScope === "organization"
        ? "organization_member"
        : "branch_member",
    action: "UPDATE_MEMBER_ROLE",
    entityType: "member_roles",
    entityId: input.memberId,
    newValues: { roleId: input.roleId },
  });

  revalidatePath("/users");
  return { ok: true as const };
}

export async function setMemberPermissionOverrideAction(input: {
  memberId: string;
  memberType: "organization" | "branch";
  organizationId: string;
  branchId?: string | null;
  permissionId: string;
  effect: "allow" | "deny" | "inherit";
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { ok: false as const, error: "Sessão inválida." };

  if (!ctx.user.isPlatformOwner && !hasContextPermission(ctx, "users.manage")) {
    return { ok: false as const, error: "Sem permissão para configurar permissões individuais." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const fkCol = input.memberType === "organization" ? "organization_member_id" : "branch_member_id";

  if (input.effect === "inherit") {
    await supabase
      .from("member_permission_overrides")
      .delete()
      .eq(fkCol, input.memberId)
      .eq("permission_id", input.permissionId);
  } else {
    await supabase
      .from("member_permission_overrides")
      .delete()
      .eq(fkCol, input.memberId)
      .eq("permission_id", input.permissionId);

    const { error } = await supabase.from("member_permission_overrides").insert({
      member_type: input.memberType,
      [fkCol]: input.memberId,
      permission_id: input.permissionId,
      effect: input.effect,
      assigned_by: ctx.user.id,
    });

    if (error) {
      return { ok: false as const, error: error.message || "Falha ao salvar permissão." };
    }
  }

  await recordAuditLog({
    organizationId: input.organizationId,
    branchId: input.branchId ?? null,
    userId: ctx.user.id,
    actorType: ctx.user.isPlatformOwner
      ? "platform_owner"
      : ctx.activeScope === "organization"
        ? "organization_member"
        : "branch_member",
    action: "UPDATE_PERMISSION_OVERRIDE",
    entityType: "member_permission_overrides",
    entityId: input.memberId,
    newValues: { permissionId: input.permissionId, effect: input.effect },
  });

  revalidatePath("/users");
  return { ok: true as const };
}

export async function revokeScopedInvitationAction(invitationId: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { ok: false as const, error: "Sessão inválida." };

  if (
    !ctx.user.isPlatformOwner &&
    !hasContextPermission(ctx, "users.delete") &&
    !hasContextPermission(ctx, "users.manage")
  ) {
    return { ok: false as const, error: "Sem permissão para revogar convites." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const { error } = await supabase
    .from("invitations")
    .update({ status: "revoked" })
    .eq("id", invitationId);

  if (error) {
    return { ok: false as const, error: "Não foi possível revogar o convite." };
  }

  revalidatePath("/users");
  return { ok: true as const };
}
