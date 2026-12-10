"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { canManageTargetRole, hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";
import { tryGetPublicAppUrl } from "@/lib/env";
import { OrganizationRole } from "@/types/database";

const INVITE_TTL_DAYS = 7;

async function getActorOrgMembership(organizationId: string, userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("organization_members")
    .select("role, status, organizations (status)")
    .eq("organization_id", organizationId)
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();

  if (!data) return null;
  const org = Array.isArray(data.organizations)
    ? data.organizations[0]
    : data.organizations;

  return {
    role: data.role,
    orgStatus: org?.status ?? "inactive",
  };
}

export async function createInvitationAction(input: {
  organizationId: string;
  email: string;
  role: OrganizationRole;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return { ok: false as const, error: "Usuário não autenticado." };
  }

  const email = input.email.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    return { ok: false as const, error: "Informe um endereço de e-mail válido." };
  }

  const actor = await getActorOrgMembership(input.organizationId, ctx.user.id);
  if (!actor || !hasPermission(actor.role, "invitations:manage")) {
    return {
      ok: false as const,
      error: "Você não tem permissão para convidar usuários nesta organização.",
    };
  }

  if (actor.orgStatus !== "active") {
    return {
      ok: false as const,
      error: "Não é possível enviar convites para uma organização inativa ou suspensa.",
    };
  }

  if (!canManageTargetRole(actor.role, input.role)) {
    return {
      ok: false as const,
      error: "Apenas proprietários (owner) podem convidar outro proprietário.",
    };
  }

  const supabase = await createSupabaseServerClient();

  // Evita convite duplicado pendente e válido
  const { data: existingInvites } = await supabase
    .from("organization_invitations")
    .select("id, expires_at")
    .eq("organization_id", input.organizationId)
    .ilike("email", email)
    .eq("status", "pending");

  const hasActivePending = (existingInvites ?? []).some(
    (inv) => new Date(inv.expires_at).getTime() > Date.now()
  );

  if (hasActivePending) {
    return {
      ok: false as const,
      error: "Já existe um convite pendente e válido para este e-mail nesta organização.",
    };
  }

  // Verifica se o e-mail já é membro ativo na organização
  const { data: existingMembers } = await supabase
    .from("organization_members")
    .select("id, status, profiles!inner(email)")
    .eq("organization_id", input.organizationId);

  const alreadyMember = (existingMembers ?? []).some((m) => {
    const profile = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
    return profile?.email?.toLowerCase() === email && m.status === "active";
  });

  if (alreadyMember) {
    return {
      ok: false as const,
      error: "Este usuário já é membro ativo desta organização.",
    };
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(
    Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data: invitation, error } = await supabase
    .from("organization_invitations")
    .insert({
      organization_id: input.organizationId,
      email,
      role: input.role,
      token_hash: tokenHash,
      invited_by: ctx.user.id,
      status: "pending",
      expires_at: expiresAt,
    })
    .select("id")
    .single();

  if (error || !invitation) {
    return {
      ok: false as const,
      error: "Não foi possível registrar o convite.",
    };
  }

  await recordAuditLog({
    organizationId: input.organizationId,
    userId: ctx.user.id,
    action: "SEND_INVITATION",
    entityType: "organization_invitation",
    entityId: invitation.id,
    description: `Convite criado para ${email} com função ${input.role}.`,
    metadata: { email, role: input.role },
  });

  revalidatePath("/users");
  const invitePath = `/invite/accept?token=${rawToken}`;
  const appUrl = tryGetPublicAppUrl();
  return {
    ok: true as const,
    invitePath,
    inviteUrl: appUrl.ok ? `${appUrl.url}${invitePath}` : null,
    urlConfigError: appUrl.ok ? null : appUrl.error,
  };
}

export async function resendInvitationAction(invitationId: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return { ok: false as const, error: "Usuário não autenticado." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: invite } = await supabase
    .from("organization_invitations")
    .select("id, organization_id, email, role, status")
    .eq("id", invitationId)
    .maybeSingle();

  if (!invite) {
    return { ok: false as const, error: "Convite não encontrado ou sem acesso." };
  }

  const actor = await getActorOrgMembership(invite.organization_id, ctx.user.id);
  if (!actor || !hasPermission(actor.role, "invitations:manage")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  if (actor.orgStatus !== "active") {
    return {
      ok: false as const,
      error: "Organização inativa ou suspensa.",
    };
  }

  if (invite.status === "accepted") {
    return {
      ok: false as const,
      error: "Este convite já foi aceito e não pode ser reenviado.",
    };
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(
    Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  const { error } = await supabase
    .from("organization_invitations")
    .update({
      token_hash: tokenHash,
      status: "pending",
      expires_at: expiresAt,
    })
    .eq("id", invite.id);

  if (error) {
    return { ok: false as const, error: "Não foi possível renovar o convite." };
  }

  await recordAuditLog({
    organizationId: invite.organization_id,
    userId: ctx.user.id,
    action: "RESEND_INVITATION",
    entityType: "organization_invitation",
    entityId: invite.id,
    description: `Convite renovado para ${invite.email}.`,
    metadata: { email: invite.email, role: invite.role },
  });

  revalidatePath("/users");
  const invitePath = `/invite/accept?token=${rawToken}`;
  const appUrl = tryGetPublicAppUrl();
  return {
    ok: true as const,
    invitePath,
    inviteUrl: appUrl.ok ? `${appUrl.url}${invitePath}` : null,
    urlConfigError: appUrl.ok ? null : appUrl.error,
  };
}

export async function revokeInvitationAction(invitationId: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return { ok: false as const, error: "Usuário não autenticado." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: invite } = await supabase
    .from("organization_invitations")
    .select("id, organization_id, email, status")
    .eq("id", invitationId)
    .maybeSingle();

  if (!invite) {
    return { ok: false as const, error: "Convite não encontrado." };
  }

  const actor = await getActorOrgMembership(invite.organization_id, ctx.user.id);
  if (!actor || !hasPermission(actor.role, "invitations:manage")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  if (invite.status !== "pending") {
    return {
      ok: false as const,
      error: "Apenas convites pendentes podem ser cancelados.",
    };
  }

  const { error } = await supabase
    .from("organization_invitations")
    .update({ status: "revoked" })
    .eq("id", invite.id);

  if (error) {
    return { ok: false as const, error: "Não foi possível cancelar o convite." };
  }

  await recordAuditLog({
    organizationId: invite.organization_id,
    userId: ctx.user.id,
    action: "REVOKE_INVITATION",
    entityType: "organization_invitation",
    entityId: invite.id,
    description: `Convite cancelado para ${invite.email}.`,
    metadata: { email: invite.email },
  });

  revalidatePath("/users");
  return { ok: true as const };
}

export async function updateMemberRoleAction(
  memberId: string,
  nextRole: OrganizationRole
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return { ok: false as const, error: "Usuário não autenticado." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: target } = await supabase
    .from("organization_members")
    .select("id, organization_id, user_id, role, status")
    .eq("id", memberId)
    .maybeSingle();

  if (!target) {
    return { ok: false as const, error: "Membro não encontrado." };
  }

  if (target.user_id === ctx.user.id) {
    return {
      ok: false as const,
      error: "Você não pode alterar o próprio papel na organização.",
    };
  }

  const actor = await getActorOrgMembership(target.organization_id, ctx.user.id);
  if (!actor || !hasPermission(actor.role, "members:manage")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  if (actor.orgStatus !== "active") {
    return {
      ok: false as const,
      error: "Organização inativa ou suspensa não permite alteração de membros.",
    };
  }

  if (
    !canManageTargetRole(actor.role, target.role) ||
    !canManageTargetRole(actor.role, nextRole)
  ) {
    return {
      ok: false as const,
      error: "Apenas proprietários (owner) podem gerenciar funções de owner.",
    };
  }

  const { error } = await supabase
    .from("organization_members")
    .update({ role: nextRole })
    .eq("id", target.id);

  if (error) {
    return {
      ok: false as const,
      error: error.message || "Não foi possível alterar a função do membro.",
    };
  }

  await recordAuditLog({
    organizationId: target.organization_id,
    userId: ctx.user.id,
    action: "UPDATE_MEMBER_ROLE",
    entityType: "organization_member",
    entityId: target.id,
    description: `Função alterada de ${target.role} para ${nextRole}.`,
    metadata: {
      targetUserId: target.user_id,
      previousRole: target.role,
      nextRole,
    },
  });

  revalidatePath("/users");
  revalidatePath(`/users/${target.user_id}`);
  revalidatePath(`/organizations/${target.organization_id}`);
  return { ok: true as const };
}

export async function toggleMemberStatusAction(
  memberId: string,
  nextStatus: "active" | "suspended"
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return { ok: false as const, error: "Usuário não autenticado." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: target } = await supabase
    .from("organization_members")
    .select("id, organization_id, user_id, role, status")
    .eq("id", memberId)
    .maybeSingle();

  if (!target) {
    return { ok: false as const, error: "Membro não encontrado." };
  }

  if (target.user_id === ctx.user.id) {
    return {
      ok: false as const,
      error: "Você não pode suspender sua própria associação.",
    };
  }

  const actor = await getActorOrgMembership(target.organization_id, ctx.user.id);
  if (!actor || !hasPermission(actor.role, "members:manage")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  if (actor.orgStatus !== "active") {
    return {
      ok: false as const,
      error: "Organização inativa ou suspensa não permite alteração de membros.",
    };
  }

  if (!canManageTargetRole(actor.role, target.role)) {
    return {
      ok: false as const,
      error: "Apenas proprietários (owner) podem alterar o status de outro owner.",
    };
  }

  const { error } = await supabase
    .from("organization_members")
    .update({ status: nextStatus })
    .eq("id", target.id);

  if (error) {
    return {
      ok: false as const,
      error: error.message || "Não foi possível atualizar o status do membro.",
    };
  }

  await recordAuditLog({
    organizationId: target.organization_id,
    userId: ctx.user.id,
    action: nextStatus === "active" ? "REACTIVATE_MEMBER" : "SUSPEND_MEMBER",
    entityType: "organization_member",
    entityId: target.id,
    description: `Associação do membro alterada para ${nextStatus}.`,
    metadata: { targetUserId: target.user_id, status: nextStatus },
  });

  revalidatePath("/users");
  revalidatePath(`/users/${target.user_id}`);
  revalidatePath(`/organizations/${target.organization_id}`);
  return { ok: true as const };
}

export async function removeMemberAction(memberId: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return { ok: false as const, error: "Usuário não autenticado." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: target } = await supabase
    .from("organization_members")
    .select("id, organization_id, user_id, role")
    .eq("id", memberId)
    .maybeSingle();

  if (!target) {
    return { ok: false as const, error: "Membro não encontrado." };
  }

  const actor = await getActorOrgMembership(target.organization_id, ctx.user.id);
  if (!actor || !hasPermission(actor.role, "members:manage")) {
    return { ok: false as const, error: "Permissão insuficiente." };
  }

  if (actor.orgStatus !== "active") {
    return {
      ok: false as const,
      error: "Organização inativa ou suspensa não permite remoção de membros.",
    };
  }

  if (!canManageTargetRole(actor.role, target.role)) {
    return {
      ok: false as const,
      error: "Apenas proprietários (owner) podem remover outro owner.",
    };
  }

  // Remove apenas o vínculo com a organização (preserva auth.users e profiles)
  const { error } = await supabase
    .from("organization_members")
    .delete()
    .eq("id", target.id);

  if (error) {
    return {
      ok: false as const,
      error: error.message || "Não foi possível remover o membro da organização.",
    };
  }

  await recordAuditLog({
    organizationId: target.organization_id,
    userId: ctx.user.id,
    action: "REMOVE_MEMBER",
    entityType: "organization_member",
    entityId: target.id,
    description: `Membro removido da organização (identidade global preservada).`,
    metadata: { removedUserId: target.user_id, previousRole: target.role },
  });

  revalidatePath("/users");
  revalidatePath(`/users/${target.user_id}`);
  revalidatePath(`/organizations/${target.organization_id}`);
  revalidatePath("/", "layout");
  return { ok: true as const };
}
