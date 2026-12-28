import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AuthenticatedContext, hasContextPermission } from "@/lib/auth/session";
import {
  InvitationStatus,
  OrganizationRole,
  OrganizationStatus,
} from "@/types/database";

export interface RoleDistributionEntry {
  role: OrganizationRole;
  count: number;
  percentage: number;
}

export interface InvitationSummary {
  total: number;
  pending: number;
  accepted: number;
  expired: number;
  revoked: number;
}

export interface AuditActivityEntry {
  id: string;
  action: string;
  entityType: string;
  description: string;
  actorName: string;
  createdAt: string;
}

export interface IntegratedDashboardData {
  organization: {
    id: string;
    name: string;
    slug: string;
    status: OrganizationStatus;
    createdAt: string;
  };
  metrics: {
    totalMembers: number;
    activeMembers: number;
    suspendedMembers: number;
  };
  roleDistribution: RoleDistributionEntry[];
  canManageInvitations: boolean;
  invitationSummary: InvitationSummary | null;
  canReadAudit: boolean;
  recentActivities: AuditActivityEntry[] | null;
  queryError: string | null;
}

const ROLE_ORDER: OrganizationRole[] = [
  "owner",
  "admin",
  "manager",
  "technician",
  "analyst",
  "viewer",
];

function mapRoleCode(code?: string): OrganizationRole {
  if (code === "org_admin" || code === "branch_admin") return "admin";
  if (code === "org_asset_manager" || code === "branch_manager") return "manager";
  if (code === "branch_technician") return "technician";
  if (code === "org_auditor" || code === "branch_analyst") return "analyst";
  return "viewer";
}

export async function getIntegratedDashboardData(
  ctx: AuthenticatedContext
): Promise<IntegratedDashboardData> {
  const activeOrg = ctx.activeOrganization;
  if (!activeOrg) {
    throw new Error("Organização ativa não encontrada.");
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const canManageInvitations = hasContextPermission(ctx, "users.create") || hasContextPermission(ctx, "users.manage");
  const canReadAudit = hasContextPermission(ctx, "audit.view");

  try {
    const [orgResult, orgMembersRes, branchMembersRes, invitationsResult, auditResult] =
      await Promise.all([
        supabase
          .from("organizations")
          .select("id, name, slug, status, created_at")
          .eq("id", activeOrg.id)
          .single(),
        ctx.activeScope === "branch"
          ? Promise.resolve({ data: [], error: null })
          : supabase
              .from("organization_members")
              .select("id, status, member_roles(roles(code))")
              .eq("organization_id", activeOrg.id),
        ctx.activeBranch
          ? supabase
              .from("branch_members")
              .select("id, status, member_roles(roles(code))")
              .eq("branch_id", ctx.activeBranch.id)
          : supabase
              .from("branch_members")
              .select("id, status, member_roles(roles(code))")
              .eq("organization_id", activeOrg.id),
        canManageInvitations
          ? supabase
              .from("invitations")
              .select("id, status, expires_at")
              .eq("organization_id", activeOrg.id)
          : Promise.resolve({ data: null, error: null }),
        canReadAudit
          ? supabase
              .from("audit_logs")
              .select(
                "id, action, module, metadata, created_at, profiles(full_name, email)"
              )
              .eq("organization_id", activeOrg.id)
              .order("created_at", { ascending: false })
              .limit(8)
          : Promise.resolve({ data: null, error: null }),
      ]);

    if (orgResult.error || !orgResult.data) {
      return {
        organization: {
          id: activeOrg.id,
          name: activeOrg.name,
          slug: activeOrg.slug,
          status: "active",
          createdAt: new Date().toISOString(),
        },
        metrics: { totalMembers: 0, activeMembers: 0, suspendedMembers: 0 },
        roleDistribution: [],
        canManageInvitations,
        invitationSummary: null,
        canReadAudit,
        recentActivities: null,
        queryError: "Não foi possível carregar os dados da organização ativa.",
      };
    }

    const allMembers = [
      ...(orgMembersRes.data ?? []),
      ...(branchMembersRes.data ?? []),
    ];

    const totalMembers = allMembers.length;
    const activeMembers = allMembers.filter((m) => m.status === "active").length;
    const suspendedMembers = allMembers.filter((m) => m.status === "suspended").length;

    const counts: Record<OrganizationRole, number> = {
      owner: 0,
      admin: 0,
      manager: 0,
      technician: 0,
      analyst: 0,
      viewer: 0,
    };

    for (const m of allMembers) {
      if (m.status === "active") {
        const mr = Array.isArray(m.member_roles) ? m.member_roles[0] : m.member_roles;
        const rObj = mr ? (Array.isArray(mr.roles) ? mr.roles[0] : mr.roles) : null;
        const mapped = mapRoleCode(rObj?.code);
        counts[mapped] += 1;
      }
    }

    const roleDistribution: RoleDistributionEntry[] = ROLE_ORDER.map((role) => ({
      role,
      count: counts[role],
      percentage:
        activeMembers > 0 ? Math.round((counts[role] / activeMembers) * 100) : 0,
    })).filter((entry) => entry.count > 0);

    let invitationSummary: InvitationSummary | null = null;
    if (canManageInvitations && invitationsResult.data) {
      const countsByStatus: Record<InvitationStatus, number> = {
        pending: 0,
        accepted: 0,
        expired: 0,
        revoked: 0,
      };
      const now = Date.now();
      for (const inv of invitationsResult.data) {
        if (inv.status === "pending" && new Date(inv.expires_at).getTime() < now) {
          countsByStatus.expired += 1;
        } else {
          countsByStatus[inv.status as InvitationStatus] += 1;
        }
      }
      invitationSummary = {
        total: invitationsResult.data.length,
        ...countsByStatus,
      };
    }

    let recentActivities: AuditActivityEntry[] | null = null;
    if (canReadAudit && auditResult.data) {
      recentActivities = auditResult.data.map((log: Record<string, unknown>) => {
        const actor = Array.isArray(log.profiles) ? log.profiles[0] : log.profiles;
        const meta = (log.metadata as Record<string, unknown>) ?? {};
        return {
          id: String(log.id),
          action: String(log.action),
          entityType: String(log.module ?? ""),
          description: String(meta.description ?? `${log.action} em ${log.module}`),
          actorName:
            (actor as Record<string, string>)?.full_name ||
            (actor as Record<string, string>)?.email ||
            "Sistema",
          createdAt: String(log.created_at),
        };
      });
    }

    return {
      organization: {
        id: orgResult.data.id,
        name: orgResult.data.name,
        slug: orgResult.data.slug,
        status: orgResult.data.status === "deleted" ? "inactive" : orgResult.data.status,
        createdAt: orgResult.data.created_at,
      },
      metrics: {
        totalMembers,
        activeMembers,
        suspendedMembers,
      },
      roleDistribution,
      canManageInvitations,
      invitationSummary,
      canReadAudit,
      recentActivities,
      queryError: null,
    };
  } catch {
    return {
      organization: {
        id: activeOrg.id,
        name: activeOrg.name,
        slug: activeOrg.slug,
        status: "active",
        createdAt: new Date().toISOString(),
      },
      metrics: { totalMembers: 0, activeMembers: 0, suspendedMembers: 0 },
      roleDistribution: [],
      canManageInvitations,
      invitationSummary: null,
      canReadAudit,
      recentActivities: null,
      queryError: "Erro ao consultar indicadores integrados no servidor.",
    };
  }
}
