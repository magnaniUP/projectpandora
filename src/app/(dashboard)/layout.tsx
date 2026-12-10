import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkUserAiAuthorization } from "@/modules/ai/service";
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

  if (!authContext.activeOrganization) {
    return (
      <PendingAccessScreen
        fullName={authContext.user.fullName}
        userEmail={authContext.user.email}
      />
    );
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: orgSettings }, { data: platSettings }, aiAuth] = await Promise.all([
    supabase
      .from("organization_settings")
      .select("display_name, logo_url, primary_color")
      .eq("organization_id", authContext.activeOrganization.id)
      .maybeSingle(),
    supabase
      .from("platform_settings")
      .select("platform_display_name")
      .eq("id", "global")
      .maybeSingle(),
    checkUserAiAuthorization(
      authContext.activeOrganization.id,
      authContext.user.id,
      authContext.activeOrganization.role
    ),
  ]);

  const branding = {
    platformName: platSettings?.platform_display_name ?? undefined,
    orgDisplayName: orgSettings?.display_name ?? undefined,
    logoUrl: orgSettings?.logo_url ?? null,
    primaryColor: orgSettings?.primary_color ?? undefined,
  };

  return (
    <DashboardLayout
      authContext={authContext}
      branding={branding}
      canAccessAi={aiAuth.authorized}
    >
      {children}
    </DashboardLayout>
  );
}
