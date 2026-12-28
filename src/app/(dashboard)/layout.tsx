import { redirect } from "next/navigation";
import { getAuthenticatedContext, hasContextPermission } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { PendingAccessScreen } from "@/components/auth/pending-access";

export const dynamic = "force-dynamic";

export default async function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authContext = await getAuthenticatedContext();

  if (!authContext) {
    redirect("/login");
  }

  // Somente usuários sem nenhum vínculo (nem Owner, nem Organização, nem Filial) veem PendingAccessScreen
  if (
    !authContext.user.isPlatformOwner &&
    !authContext.activeOrganization &&
    !authContext.activeBranch
  ) {
    return (
      <PendingAccessScreen
        fullName={authContext.user.fullName}
        userEmail={authContext.user.email}
      />
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createSupabaseServerClient()) as any;
  const orgId = authContext.activeOrganization?.id ?? null;

  const [{ data: orgSettings }, { data: platSettings }] = await Promise.all([
    orgId
      ? supabase
          .from("organization_settings")
          .select("display_name, logo_url, primary_color")
          .eq("organization_id", orgId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("platform_settings")
      .select("platform_display_name")
      .eq("id", "global")
      .maybeSingle(),
  ]);

  const branding = {
    platformName: platSettings?.platform_display_name ?? undefined,
    orgDisplayName: orgSettings?.display_name ?? undefined,
    logoUrl: orgSettings?.logo_url ?? null,
    primaryColor: orgSettings?.primary_color ?? undefined,
  };

  const canAccessAi = hasContextPermission(authContext, "ai.view");

  return (
    <DashboardLayout
      authContext={authContext}
      branding={branding}
      canAccessAi={canAccessAi}
    >
      {children}
    </DashboardLayout>
  );
}
