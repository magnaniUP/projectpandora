"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedContext, hasContextPermission } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function createBranchAction(input: {
  organizationId: string;
  name: string;
  slug: string;
  code?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { ok: false as const, error: "Sessão expirada." };

  if (
    !ctx.user.isPlatformOwner &&
    (ctx.activeScope !== "organization" ||
      ctx.activeOrganization?.id !== input.organizationId ||
      !hasContextPermission(ctx, "branches.create"))
  ) {
    return { ok: false as const, error: "Sem permissão para criar filiais nesta organização." };
  }

  const name = input.name.trim();
  const slug = input.slug.trim().toLowerCase();
  if (name.length < 2) return { ok: false as const, error: "Nome da filial obrigatório." };
  if (!SLUG_REGEX.test(slug)) {
    return { ok: false as const, error: "Slug inválido. Use apenas letras minúsculas, números e hífens." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const { data, error } = await supabase
    .from("branches")
    .insert({
      organization_id: input.organizationId,
      name,
      slug,
      code: input.code?.trim() || null,
      email: input.email?.trim() || null,
      phone: input.phone?.trim() || null,
      address: input.address?.trim() || null,
      city: input.city?.trim() || null,
      state: input.state?.trim() || null,
      country: input.country?.trim() || "Brasil",
      status: "active",
      created_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false as const,
      error: error?.message?.includes("unique")
        ? "Já existe uma filial com este slug nesta organização."
        : "Não foi possível criar a filial.",
    };
  }

  await recordAuditLog({
    organizationId: input.organizationId,
    branchId: data.id,
    userId: ctx.user.id,
    actorType: ctx.user.isPlatformOwner ? "platform_owner" : "organization_member",
    action: "CREATE_BRANCH",
    entityType: "branches",
    entityId: data.id,
    newValues: { name, slug },
  });

  revalidatePath("/branches");
  revalidatePath("/organizations");
  revalidatePath("/super-admin");
  return { ok: true as const, id: data.id };
}

export async function updateBranchStatusAction(input: {
  branchId: string;
  organizationId: string;
  status: "active" | "suspended";
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { ok: false as const, error: "Sessão expirada." };

  if (
    !ctx.user.isPlatformOwner &&
    (ctx.activeScope !== "organization" ||
      ctx.activeOrganization?.id !== input.organizationId ||
      !hasContextPermission(ctx, "branches.edit"))
  ) {
    return { ok: false as const, error: "Sem permissão para alterar o status desta filial." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const { error } = await supabase
    .from("branches")
    .update({ status: input.status })
    .eq("id", input.branchId)
    .eq("organization_id", input.organizationId);

  if (error) {
    return { ok: false as const, error: "Não foi possível atualizar o status da filial." };
  }

  await recordAuditLog({
    organizationId: input.organizationId,
    branchId: input.branchId,
    userId: ctx.user.id,
    actorType: ctx.user.isPlatformOwner ? "platform_owner" : "organization_member",
    action: input.status === "suspended" ? "SUSPEND_BRANCH" : "REACTIVATE_BRANCH",
    entityType: "branches",
    entityId: input.branchId,
    newValues: { status: input.status },
  });

  revalidatePath("/branches");
  revalidatePath("/super-admin");
  return { ok: true as const };
}

export async function softDeleteBranchAction(input: {
  branchId: string;
  organizationId: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { ok: false as const, error: "Sessão expirada." };

  if (
    !ctx.user.isPlatformOwner &&
    (ctx.activeScope !== "organization" ||
      ctx.activeOrganization?.id !== input.organizationId ||
      !hasContextPermission(ctx, "branches.delete"))
  ) {
    return { ok: false as const, error: "Sem permissão para excluir esta filial." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const { error } = await supabase
    .from("branches")
    .update({ status: "deleted", deleted_at: new Date().toISOString() })
    .eq("id", input.branchId)
    .eq("organization_id", input.organizationId);

  if (error) {
    return { ok: false as const, error: "Não foi possível excluir a filial." };
  }

  await recordAuditLog({
    organizationId: input.organizationId,
    branchId: input.branchId,
    userId: ctx.user.id,
    actorType: ctx.user.isPlatformOwner ? "platform_owner" : "organization_member",
    action: "DELETE_BRANCH",
    entityType: "branches",
    entityId: input.branchId,
  });

  revalidatePath("/branches");
  revalidatePath("/super-admin");
  return { ok: true as const };
}

export async function createDepartmentAction(input: {
  organizationId: string;
  branchId: string;
  name: string;
  code?: string;
  description?: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { ok: false as const, error: "Sessão expirada." };

  if (!hasContextPermission(ctx, "departments.create")) {
    return { ok: false as const, error: "Sem permissão para criar departamentos." };
  }

  const name = input.name.trim();
  if (name.length < 2) return { ok: false as const, error: "Nome do departamento obrigatório." };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const { data, error } = await supabase
    .from("departments")
    .insert({
      organization_id: input.organizationId,
      branch_id: input.branchId,
      name,
      code: input.code?.trim() || null,
      description: input.description?.trim() || null,
      status: "active",
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false as const, error: "Não foi possível criar o departamento." };
  }

  await recordAuditLog({
    organizationId: input.organizationId,
    branchId: input.branchId,
    userId: ctx.user.id,
    actorType: ctx.user.isPlatformOwner
      ? "platform_owner"
      : ctx.activeScope === "organization"
        ? "organization_member"
        : "branch_member",
    action: "CREATE_DEPARTMENT",
    entityType: "departments",
    entityId: data.id,
    newValues: { name },
  });

  revalidatePath("/branches");
  return { ok: true as const, id: data.id };
}
