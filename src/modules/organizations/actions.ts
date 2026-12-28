"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import { getAuthenticatedContext, hasContextPermission } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit";
import { tryGetPublicAppUrl } from "@/lib/env";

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
  status?: "active" | "suspended";
  adminEmail?: string;
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function createOrganizationAction(payload: OrganizationFormPayload) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { ok: false as const, error: "Sessão inválida." };

  if (!ctx.user.isPlatformOwner) {
    return {
      ok: false as const,
      error: "Apenas o Platform Owner pode criar novas organizações.",
    };
  }

  const name = payload.name.trim();
  const slug = payload.slug.trim().toLowerCase();

  if (name.length < 2) {
    return { ok: false as const, error: "Informe um nome válido para a organização." };
  }
  if (!SLUG_REGEX.test(slug)) {
    return {
      ok: false as const,
      error: "Slug inválido. Use apenas letras minúsculas, números e hífens.",
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const { data: createdOrg, error: orgErr } = await supabase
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
      created_by: ctx.user.id,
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

  await supabase
    .from("organization_settings")
    .insert({ organization_id: createdOrg.id });

  let inviteUrl: string | null = null;
  const adminEmail = payload.adminEmail?.trim().toLowerCase() || "";
  if (adminEmail && adminEmail.includes("@")) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const admin = createSupabaseAdminClient() as any;
    const { data: orgAdminRole } = await admin
      .from("roles")
      .select("id")
      .eq("code", "org_admin")
      .single();

    if (orgAdminRole?.id) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

      await admin.from("invitations").insert({
        email: adminEmail,
        organization_id: createdOrg.id,
        branch_id: null,
        target_type: "organization_member",
        role_id: orgAdminRole.id,
        token_hash: tokenHash,
        invited_by: ctx.user.id,
        status: "pending",
        expires_at: expiresAt,
      });

      const appUrlRes = tryGetPublicAppUrl();
      const invitePath = `/invite/accept?token=${rawToken}`;
      inviteUrl = appUrlRes.ok ? `${appUrlRes.url}${invitePath}` : invitePath;
    }
  }

  await recordAuditLog({
    organizationId: createdOrg.id,
    userId: ctx.user.id,
    actorType: "platform_owner",
    action: "CREATE_ORGANIZATION",
    entityType: "organizations",
    entityId: createdOrg.id,
    newValues: { name, slug, adminEmail: adminEmail || null },
  });

  revalidatePath("/organizations");
  revalidatePath("/super-admin");
  return { ok: true as const, id: createdOrg.id, inviteUrl };
}

export async function updateOrganizationAction(
  id: string,
  payload: Partial<OrganizationFormPayload>
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { ok: false as const, error: "Sessão inválida." };

  const canEdit =
    ctx.user.isPlatformOwner ||
    (ctx.activeScope === "organization" &&
      ctx.activeOrganization?.id === id &&
      hasContextPermission(ctx, "organizations.edit"));

  if (!canEdit) {
    return { ok: false as const, error: "Sem permissão para editar esta organização." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const updateData: Record<string, unknown> = {};
  if (payload.name !== undefined) updateData.name = payload.name.trim();
  if (payload.legalName !== undefined) updateData.legal_name = payload.legalName.trim() || null;
  if (payload.taxId !== undefined) updateData.tax_id = payload.taxId.trim() || null;
  if (payload.email !== undefined) updateData.email = payload.email.trim() || null;
  if (payload.phone !== undefined) updateData.phone = payload.phone.trim() || null;
  if (payload.website !== undefined) updateData.website = payload.website.trim() || null;
  if (payload.address !== undefined) updateData.address = payload.address.trim() || null;
  if (payload.city !== undefined) updateData.city = payload.city.trim() || null;
  if (payload.state !== undefined) updateData.state = payload.state.trim() || null;
  if (payload.country !== undefined) updateData.country = payload.country.trim() || "Brasil";

  if (payload.status !== undefined) {
    if (!ctx.user.isPlatformOwner) {
      return {
        ok: false as const,
        error: "Apenas o Platform Owner pode suspender ou reativar uma organização.",
      };
    }
    updateData.status = payload.status;
  }

  const { error } = await supabase
    .from("organizations")
    .update(updateData)
    .eq("id", id);

  if (error) {
    return { ok: false as const, error: "Não foi possível atualizar a organização." };
  }

  await recordAuditLog({
    organizationId: id,
    userId: ctx.user.id,
    actorType: ctx.user.isPlatformOwner ? "platform_owner" : "organization_member",
    action: "UPDATE_ORGANIZATION",
    entityType: "organizations",
    entityId: id,
    newValues: updateData as Record<string, string | null>,
  });

  revalidatePath("/organizations");
  revalidatePath(`/organizations/${id}`);
  revalidatePath("/super-admin");
  return { ok: true as const };
}

export async function softDeleteOrganizationAction(id: string) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !ctx.user.isPlatformOwner) {
    return {
      ok: false as const,
      error: "Apenas o Platform Owner pode excluir organizações.",
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const { error } = await supabase
    .from("organizations")
    .update({ status: "deleted", deleted_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    return { ok: false as const, error: "Não foi possível excluir a organização." };
  }

  await recordAuditLog({
    organizationId: id,
    userId: ctx.user.id,
    actorType: "platform_owner",
    action: "DELETE_ORGANIZATION",
    entityType: "organizations",
    entityId: id,
  });

  revalidatePath("/organizations");
  revalidatePath("/super-admin");
  return { ok: true as const };
}
