import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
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

export async function getIntegratedDashboardData(
  ctx: AuthenticatedContext
): Promise<IntegratedDashboardData> {
  const activeOrg = ctx.activeOrganization;
  if (!activeOrg) {
    throw new Error("Organização ativa não encontrada.");
  }

  const supabase = await createSupabaseServerClient();
  const canManageInvitations = hasPermission(activeOrg.role, "invitations:manage");
  const canReadAudit = hasPermission(activeOrg.role, "audit:read");

  try {
    const [orgResult, membersResult, invitationsResult, auditResult] =
      await Promise.all([
        supabase
          .from("organizations")
          .select("id, name, slug, status, created_at")
          .eq("id", activeOrg.id)
          .single(),
        supabase
          .from("organization_members")
          .select("id, role, status")
          .eq("organization_id", activeOrg.id),
        canManageInvitations
          ? supabase
              .from("organization_invitations")
              .select("id, status, expires_at")
              .eq("organization_id", activeOrg.id)
          : Promise.resolve({ data: null, error: null }),
        canReadAudit
          ? supabase
              .from("audit_logs")
              .select(
                "id, action, entity_type, description, created_at, profiles (full_name, email)"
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

    const members = membersResult.data ?? [];
    const totalMembers = members.length;
    const activeMembersList = members.filter((m) => m.status === "active");
    const activeMembers = activeMembersList.length;
    const suspendedMembers = members.filter((m) => m.status === "suspended").length;

    const roleCounts = new Map<OrganizationRole, number>();
    for (const m of activeMembersList) {
      roleCounts.set(m.role, (roleCounts.get(m.role) ?? 0) + 1);
    }

    const roleDistribution: RoleDistributionEntry[] = ROLE_ORDER.filter(
      (role) => (roleCounts.get(role) ?? 0) > 0
    ).map((role) => {
      const count = roleCounts.get(role) ?? 0;
      return {
        role,
        count,
        percentage: activeMembers > 0 ? Math.round((count / activeMembers) * 100) : 0,
      };
    });

    let invitationSummary: InvitationSummary | null = null;
    if (canManageInvitations && invitationsResult.data) {
      const now = Date.now();
      let pending = 0;
      let accepted = 0;
      let expired = 0;
      let revoked = 0;

      for (const inv of invitationsResult.data) {
        const effective: InvitationStatus =
          inv.status === "pending" && new Date(inv.expires_at).getTime() < now
            ? "expired"
            : inv.status;
        if (effective === "pending") pending += 1;
        else if (effective === "accepted") accepted += 1;
        else if (effective === "expired") expired += 1;
        else if (effective === "revoked") revoked += 1;
      }

      invitationSummary = {
        total: invitationsResult.data.length,
        pending,
        accepted,
        expired,
        revoked,
      };
    }

    let recentActivities: AuditActivityEntry[] | null = null;
    if (canReadAudit && auditResult.data) {
      recentActivities = auditResult.data.map((row) => {
        const profile = Array.isArray(row.profiles)
          ? row.profiles[0]
          : row.profiles;
        return {
          id: row.id,
          action: row.action,
          entityType: row.entity_type,
          description: row.description || row.action,
          actorName:
            profile?.full_name ||
            profile?.email?.split("@")[0] ||
            "Sistema",
          createdAt: row.created_at,
        };
      });
    }

    const hasPartialError =
      Boolean(membersResult.error) ||
      Boolean(invitationsResult.error) ||
      Boolean(auditResult.error);

    return {
      organization: {
        id: orgResult.data.id,
        name: orgResult.data.name,
        slug: orgResult.data.slug,
        status: orgResult.data.status,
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
      queryError: hasPartialError
        ? "Alguns indicadores não puderam ser carregados completamente."
        : null,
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
      queryError: "Erro ao consultar os dados do Dashboard.",
    };
  }
}
