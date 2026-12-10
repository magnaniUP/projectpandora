"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { recordAuditLog } from "@/lib/audit";
import { tryGetPublicAppUrl } from "@/lib/env";
import { OrganizationStatus } from "@/types/database";

export interface OrganizationFormPayload {
  name: string;
  slug: string;
  legalName?: string;
  taxId?: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  status?: OrganizationStatus;
  ownerEmail?: string;
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function createOrganizationAction(payload: OrganizationFormPayload) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.activeOrganization) {
    return { ok: false as const, error: "Sessão inválida ou sem organização ativa." };
  }

  if (!hasPermission(ctx.activeOrganization.role, "org:manage")) {
    return {
      ok: false as const,
      error: "Apenas proprietários (owner) podem cadastrar novas organizações.",
    };
  }

  const name = payload.name.trim();
  const slug = payload.slug.trim().toLowerCase();

  if (!name || name.length < 2) {
    return { ok: false as const, error: "Informe um nome válido para a organização." };
  }
  if (!slug || !SLUG_REGEX.test(slug)) {
    return {
      ok: false as const,
      error: "Identificador (slug) inválido. Use apenas letras minúsculas, números e hífens.",
    };
  }

  const ownerEmail = payload.ownerEmail?.trim().toLowerCase() || "";
  if (ownerEmail && !ownerEmail.includes("@")) {
    return {
      ok: false as const,
      error: "Informe um e-mail válido para o proprietário inicial.",
    };
  }

  // Se foi informado um e-mail de proprietário independente (diferente do usuário atual),
  // cria a organização isolada e gera um convite exclusivo de owner para esse e-mail.
  if (ownerEmail && ownerEmail !== ctx.user.email.toLowerCase()) {
    const admin = createSupabaseAdminClient();
    const { data: createdOrg, error: orgErr } = await admin
      .from("organizations")
      .insert({
        name,
        slug,
        legal_name: payload.legalName?.trim() || null,
        tax_id: payload.taxId?.trim() || null,
        email: payload.email?.trim() || null,
        phone: payload.phone?.trim() || null,
        website: payload.website?.trim() || null,
        address: payload.address?.trim() || null,
        city: payload.city?.trim() || null,
        state: payload.state?.trim() || null,
        country: payload.country?.trim() || "Brasil",
        status: payload.status ?? "active",
      })
      .select("id")
      .single();

    if (orgErr || !createdOrg) {
      const msg = orgErr?.message?.toLowerCase() ?? "";
      return {
        ok: false as const,
        error:
          msg.includes("duplicate") || msg.includes("unique")
            ? "Já existe uma organização com este identificador (slug)."
            : "Não foi possível criar a organização.",
      };
    }

    await admin
      .from("organization_settings")
      .insert({ organization_id: createdOrg.id });

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    ).toISOString();

    await admin.from("organization_invitations").insert({
      organization_id: createdOrg.id,
      email: ownerEmail,
      role: "owner",
      token_hash: tokenHash,
      invited_by: ctx.user.id,
      status: "pending",
      expires_at: expiresAt,
    });

    await admin.from("audit_logs").insert({
      organization_id: createdOrg.id,
      user_id: ctx.user.id,
      action: "CREATE_ORGANIZATION",
      entity_type: "organization",
      entity_id: createdOrg.id,
      description: `Organização "${name}" criada com proprietário independente (${ownerEmail}).`,
      metadata: { name, slug, ownerEmail },
    });

    revalidatePath("/organizations");
    revalidatePath("/", "layout");
    const invitePath = `/invite/accept?token=${rawToken}`;
    const appUrl = tryGetPublicAppUrl();
    return {
      ok: true as const,
      organizationId: createdOrg.id,
      ownerInvitePath: invitePath,
      ownerInviteUrl: appUrl.ok ? `${appUrl.url}${invitePath}` : null,
      urlConfigError: appUrl.ok ? null : appUrl.error,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: orgId, error } = await supabase.rpc(
    "create_organization_with_owner",
    {
      p_name: name,
      p_slug: slug,
      p_legal_name: payload.legalName?.trim() || null,
      p_tax_id: payload.taxId?.trim() || null,
      p_email: payload.email?.trim() || null,
      p_phone: payload.phone?.trim() || null,
      p_website: payload.website?.trim() || null,
      p_address: payload.address?.trim() || null,
      p_city: payload.city?.trim() || null,
      p_state: payload.state?.trim() || null,
      p_country: payload.country?.trim() || "Brasil",
      p_status: payload.status ?? "active",
    }
  );

  if (error || !orgId) {
    const msg = error?.message?.toLowerCase() ?? "";
    if (msg.includes("duplicate") || msg.includes("unique")) {
      return {
        ok: false as const,
        error: "Já existe uma organização com este identificador (slug).",
      };
    }
    return {
      ok: false as const,
      error: error?.message || "Não foi possível criar a organização.",
    };
  }

  revalidatePath("/organizations");
  revalidatePath("/", "layout");
  return { ok: true as const, organizationId: orgId };
}

export async function updateOrganizationAction(
  organizationId: string,
  payload: OrganizationFormPayload
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return { ok: false as const, error: "Usuário não autenticado." };
  }

  const supabase = await createSupabaseServerClient();

  const { data: membership } = await supabase
    .from("organization_members")
    .select("role, status, organizations (id, status, name)")
    .eq("organization_id", organizationId)
    .eq("user_id", ctx.user.id)
    .eq("status", "active")
    .maybeSingle();

  if (!membership || !hasPermission(membership.role, "org:update")) {
    return {
      ok: false as const,
      error: "Você não possui permissão para editar esta organização.",
    };
  }

  const orgRecord = Array.isArray(membership.organizations)
    ? membership.organizations[0]
    : membership.organizations;

  if (orgRecord?.status !== "active") {
    return {
      ok: false as const,
      error: "Organização inativa ou suspensa não permite alterações cadastrais. Reative-a primeiro.",
    };
  }

  const name = payload.name.trim();
  const slug = payload.slug.trim().toLowerCase();

  if (!name || name.length < 2) {
    return { ok: false as const, error: "Informe um nome válido para a organização." };
  }
  if (!slug || !SLUG_REGEX.test(slug)) {
    return {
      ok: false as const,
      error: "Identificador (slug) inválido. Use letras minúsculas, números e hífens.",
    };
  }

  const { error } = await supabase
    .from("organizations")
    .update({
      name,
      slug,
      legal_name: payload.legalName?.trim() || null,
      tax_id: payload.taxId?.trim() || null,
      email: payload.email?.trim() || null,
      phone: payload.phone?.trim() || null,
      website: payload.website?.trim() || null,
      address: payload.address?.trim() || null,
      city: payload.city?.trim() || null,
      state: payload.state?.trim() || null,
      country: payload.country?.trim() || "Brasil",
    })
    .eq("id", organizationId);

  if (error) {
    return {
      ok: false as const,
      error: error.message.includes("unique")
        ? "Identificador (slug) já utilizado por outra organização."
        : "Não foi possível atualizar os dados da organização.",
    };
  }

  await recordAuditLog({
    organizationId,
    userId: ctx.user.id,
    action: "UPDATE_ORGANIZATION",
    entityType: "organization",
    entityId: organizationId,
    description: `Dados cadastrais da organização "${name}" atualizados.`,
    metadata: { name, slug },
  });

  revalidatePath("/organizations");
  revalidatePath(`/organizations/${organizationId}`);
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function toggleOrganizationStatusAction(
  organizationId: string,
  nextStatus: "active" | "inactive"
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return { ok: false as const, error: "Usuário não autenticado." };
  }

  const supabase = await createSupabaseServerClient();

  const { data: membership } = await supabase
    .from("organization_members")
    .select("role, status, organizations (name)")
    .eq("organization_id", organizationId)
    .eq("user_id", ctx.user.id)
    .eq("status", "active")
    .maybeSingle();

  if (!membership || !hasPermission(membership.role, "org:manage")) {
    return {
      ok: false as const,
      error: "Apenas proprietários (owner) podem ativar ou desativar organizações.",
    };
  }

  const { error } = await supabase
    .from("organizations")
    .update({ status: nextStatus })
    .eq("id", organizationId);

  if (error) {
    return {
      ok: false as const,
      error: "Não foi possível alterar o status da organização.",
    };
  }

  const orgInfo = Array.isArray(membership.organizations)
    ? membership.organizations[0]
    : membership.organizations;

  await recordAuditLog({
    organizationId,
    userId: ctx.user.id,
    action:
      nextStatus === "active"
        ? "ACTIVATE_ORGANIZATION"
        : "DEACTIVATE_ORGANIZATION",
    entityType: "organization",
    entityId: organizationId,
    description: `Organização "${orgInfo?.name ?? organizationId}" alterada para status ${nextStatus}.`,
    metadata: { status: nextStatus },
  });

  revalidatePath("/organizations");
  revalidatePath(`/organizations/${organizationId}`);
  revalidatePath("/", "layout");
  return { ok: true as const };
}
