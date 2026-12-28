"use client";

import { cn } from "@/lib/utils";
import { useDisclosure } from "@/hooks/use-disclosure";
import { AuthenticatedContext } from "@/lib/auth/session";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export interface OrgBrandingProps {
  platformName?: string;
  orgDisplayName?: string;
  logoUrl?: string | null;
  primaryColor?: string;
}

interface DashboardLayoutProps {
  children: React.ReactNode;
  authContext: AuthenticatedContext;
  branding?: OrgBrandingProps;
  canAccessAi?: boolean;
}

export function DashboardLayout({
  children,
  authContext,
  branding,
  canAccessAi = false,
}: DashboardLayoutProps) {
  const sidebarCollapse = useDisclosure(false);
  const mobileDrawer = useDisclosure(false);

  return (
    <div className="min-h-screen bg-[#F5F9FF] text-[#263445]">
      <Sidebar
        collapsed={sidebarCollapse.isOpen}
        onToggleCollapse={sidebarCollapse.toggle}
        mobileOpen={mobileDrawer.isOpen}
        onCloseMobile={mobileDrawer.close}
        branding={branding}
        canAccessAi={canAccessAi}
        activeScope={authContext.activeScope}
        effectivePermissions={authContext.effectivePermissions}
        isPlatformOwner={authContext.user.isPlatformOwner}
      />

      <div
        className={cn(
          "flex min-h-screen flex-col transition-all duration-200 ease-in-out",
          sidebarCollapse.isOpen ? "lg:pl-[76px]" : "lg:pl-64"
        )}
      >
        <Topbar
          onOpenMobileMenu={mobileDrawer.open}
          authContext={authContext}
          canAccessAi={canAccessAi}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
