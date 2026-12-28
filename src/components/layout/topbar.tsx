"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  Check,
  ChevronDown,
  GitBranch,
  HelpCircle,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getPageTitle } from "@/lib/constants";
import { DEMO_NOTIFICATIONS } from "@/lib/mock-data";
import { AccessScope, AuthenticatedContext } from "@/lib/auth/session";
import { signOutAction, switchActiveScopeAction } from "@/lib/auth/actions";
import { ROLE_LABELS } from "@/lib/permissions";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface TopbarProps {
  onOpenMobileMenu: () => void;
  authContext: AuthenticatedContext;
  canAccessAi?: boolean;
}

export function Topbar({
  onOpenMobileMenu,
  authContext,
  canAccessAi = false,
}: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const pageTitle = getPageTitle(pathname);

  const [searchQuery, setSearchQuery] = useState("");
  const [showOrgMenu, setShowOrgMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [orgError, setOrgError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const unreadCount = DEMO_NOTIFICATIONS.filter((n) => n.unread).length;
  const activeOrg = authContext.activeOrganization;
  const activeBranch = authContext.activeBranch;
  const roleLabel =
    authContext.activeScope === "platform"
      ? "Platform Owner"
      : activeBranch
        ? activeBranch.roleName
        : activeOrg
          ? activeOrg.roleName || ROLE_LABELS[activeOrg.role]
          : "Sem vínculo";

  const scopeLabel =
    authContext.activeScope === "platform"
      ? "Super Admin"
      : activeBranch
        ? `${activeBranch.organizationName} • ${activeBranch.name}`
        : activeOrg?.name || "Selecionar ambiente";

  const closeAllMenus = () => {
    setShowOrgMenu(false);
    setShowNotifications(false);
    setShowProfileMenu(false);
  };

  function handleSelectScope(
    scope: AccessScope,
    organizationId?: string,
    branchId?: string
  ) {
    setOrgError(null);
    startTransition(async () => {
      const result = await switchActiveScopeAction({
        scope,
        organizationId,
        branchId,
      });
      if (!result.ok) {
        setOrgError(result.error);
        return;
      }
      setShowOrgMenu(false);
      router.push(scope === "platform" ? "/super-admin" : "/dashboard");
      router.refresh();
    });
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E3EAF2] bg-white px-4 sm:px-6">
      {/* Left: Mobile Menu Trigger + Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E3EAF2] text-[#263445] hover:bg-[#F5F9FF] lg:hidden cursor-pointer"
          aria-label="Abrir menu de navegação"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-base sm:text-lg font-semibold text-[#263445]">
            {pageTitle}
          </h1>
        </div>
      </div>

      {/* Center: Global Search */}
      <div className="hidden xl:flex flex-1 max-w-sm">
        <div className="relative w-full">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8291A5]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Pesquisar ativos, CIs, incidentes..."
            aria-label="Pesquisa global"
            className="h-9 w-full rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] pl-9 pr-4 text-sm text-[#263445] placeholder:text-[#8291A5] focus:border-[#2196F3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2196F3]/20 transition-all"
          />
        </div>
      </div>

      {/* Right: Org Selector + Actions + User Profile */}
      <div className="flex items-center gap-2 sm:gap-2.5 relative">
        {/* Scope / Organization / Branch Selector */}
        {(authContext.user.isPlatformOwner ||
          authContext.organizations.length > 0 ||
          authContext.branches.length > 0) && (
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                const next = !showOrgMenu;
                closeAllMenus();
                setShowOrgMenu(next);
              }}
              disabled={isPending}
              className="flex items-center gap-2 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] px-2.5 py-1.5 text-xs font-medium text-[#263445] hover:border-[#64B5F6] hover:bg-[#E3F2FD]/50 transition-colors cursor-pointer"
              aria-label="Selecionar ambiente ativo"
            >
              {authContext.activeScope === "platform" ? (
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#1976D2]" />
              ) : authContext.activeScope === "branch" ? (
                <GitBranch className="h-4 w-4 shrink-0 text-[#2196F3]" />
              ) : (
                <Building2 className="h-4 w-4 shrink-0 text-[#2196F3]" />
              )}
              <span className="max-w-[140px] sm:max-w-[200px] truncate font-semibold">
                {scopeLabel}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#8291A5]" />
            </button>

            {showOrgMenu && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl border border-[#E3EAF2] bg-white p-2.5 shadow-lg z-50">
                <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#8291A5] border-b border-[#E3EAF2]">
                  Ambientes autorizados
                </p>

                {orgError && (
                  <p className="mt-2 rounded-lg bg-[#FFEBEE] px-2.5 py-1.5 text-xs text-[#C62828]">
                    {orgError}
                  </p>
                )}

                <ul className="mt-2 space-y-1 max-h-72 overflow-y-auto">
                  {authContext.user.isPlatformOwner && (
                    <li>
                      <button
                        type="button"
                        onClick={() => handleSelectScope("platform")}
                        disabled={isPending}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                          authContext.activeScope === "platform"
                            ? "bg-[#E3F2FD] text-[#1976D2] font-semibold"
                            : "text-[#263445] hover:bg-[#F5F9FF]"
                        )}
                      >
                        <div className="min-w-0">
                          <p className="truncate">Super Admin (Plataforma)</p>
                          <p className="text-[11px] font-normal text-[#8291A5]">
                            Acesso global irrestrito
                          </p>
                        </div>
                        {authContext.activeScope === "platform" && (
                          <Check className="h-4 w-4 shrink-0 text-[#1976D2]" />
                        )}
                      </button>
                    </li>
                  )}

                  {authContext.organizations.map((org) => {
                    const selected =
                      authContext.activeScope === "organization" &&
                      activeOrg?.id === org.id;
                    return (
                      <li key={`org-${org.id}`}>
                        <button
                          type="button"
                          onClick={() => handleSelectScope("organization", org.id)}
                          disabled={isPending}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                            selected
                              ? "bg-[#E3F2FD] text-[#1976D2] font-semibold"
                              : "text-[#263445] hover:bg-[#F5F9FF]"
                          )}
                        >
                          <div className="min-w-0">
                            <p className="truncate">{org.name}</p>
                            <p className="text-[11px] font-normal text-[#8291A5]">
                              Organização • {org.roleName}
                            </p>
                          </div>
                          {selected && (
                            <Check className="h-4 w-4 shrink-0 text-[#1976D2]" />
                          )}
                        </button>
                      </li>
                    );
                  })}

                  {authContext.branches.map((br) => {
                    const selected =
                      authContext.activeScope === "branch" &&
                      activeBranch?.id === br.id;
                    return (
                      <li key={`branch-${br.id}`}>
                        <button
                          type="button"
                          onClick={() =>
                            handleSelectScope("branch", br.organizationId, br.id)
                          }
                          disabled={isPending}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                            selected
                              ? "bg-[#E3F2FD] text-[#1976D2] font-semibold"
                              : "text-[#263445] hover:bg-[#F5F9FF]"
                          )}
                        >
                          <div className="min-w-0">
                            <p className="truncate">
                              {br.organizationName} • {br.name}
                            </p>
                            <p className="text-[11px] font-normal text-[#8291A5]">
                              Filial • {br.roleName}
                            </p>
                          </div>
                          {selected && (
                            <Check className="h-4 w-4 shrink-0 text-[#1976D2]" />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* AI Assistant Shortcut (authorized users only) */}
        {canAccessAi && (
          <Link
            href="/ai"
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors",
              pathname === "/ai" || pathname.startsWith("/ai/")
                ? "border-[#2196F3] bg-[#E3F2FD] text-[#1976D2]"
                : "border-[#E3EAF2] bg-white text-[#263445] hover:bg-[#F5F9FF] hover:border-[#64B5F6]"
            )}
            title="Assistente de IA"
            aria-label="Assistente de IA"
          >
            <Sparkles className="h-4 w-4 text-[#2196F3]" />
            <span className="hidden xl:inline">Assistente de IA</span>
          </Link>
        )}

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              const next = !showNotifications;
              closeAllMenus();
              setShowNotifications(next);
            }}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E3EAF2] bg-white text-[#263445] hover:bg-[#F5F9FF] hover:border-[#64B5F6] transition-colors cursor-pointer"
            aria-label="Notificações"
            title="Notificações"
          >
            <Bell className="h-[18px] w-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-[#2196F3]" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#E3EAF2] bg-white p-3 shadow-lg z-50">
              <div className="flex items-center justify-between pb-2 border-b border-[#E3EAF2]">
                <span className="text-sm font-semibold text-[#263445]">
                  Notificações (Demo)
                </span>
                <Badge variant="primary">{unreadCount} novas</Badge>
              </div>
              <ul className="mt-2 space-y-2">
                {DEMO_NOTIFICATIONS.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-lg bg-[#F5F9FF] p-2.5 text-xs border border-[#E3EAF2]/80"
                  >
                    <p className="font-medium text-[#263445]">{item.title}</p>
                    <p className="mt-1 text-[11px] text-[#8291A5]">{item.time}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Help Center */}
        <Link
          href="/help"
          onClick={closeAllMenus}
          className={cn(
            "inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors",
            pathname === "/help" || pathname.startsWith("/help/")
              ? "border-[#2196F3] bg-[#E3F2FD] text-[#1976D2]"
              : "border-[#E3EAF2] bg-white text-[#263445] hover:bg-[#F5F9FF] hover:border-[#64B5F6]"
          )}
          aria-label="Central de Ajuda"
          title="Central de Ajuda"
        >
          <HelpCircle className="h-[18px] w-[18px]" />
        </Link>

        {/* User Avatar & Profile Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              const next = !showProfileMenu;
              closeAllMenus();
              setShowProfileMenu(next);
            }}
            className="flex items-center gap-2 rounded-xl border border-[#E3EAF2] bg-white py-1 pl-1.5 pr-2.5 hover:bg-[#F5F9FF] hover:border-[#64B5F6] transition-colors cursor-pointer"
            aria-label="Menu de perfil"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2196F3] text-xs font-semibold text-white">
              {authContext.user.initials}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-semibold leading-none text-[#263445]">
                {authContext.user.fullName}
              </p>
              <p className="mt-0.5 text-[11px] leading-none text-[#8291A5]">
                {authContext.user.isPlatformOwner ? "Platform Owner • " : ""}
                {roleLabel}
              </p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-[#8291A5]" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#E3EAF2] bg-white p-3 shadow-lg z-50">
              <div className="border-b border-[#E3EAF2] pb-2.5">
                <p className="text-sm font-semibold text-[#263445]">
                  {authContext.user.fullName}
                </p>
                <p className="truncate text-xs text-[#8291A5]">
                  {authContext.user.email}
                </p>
              </div>
              <div className="mt-2.5 space-y-1.5 text-xs text-[#263445]">
                {activeOrg && (
                  <div className="flex items-center gap-2 rounded-lg bg-[#F5F9FF] px-2.5 py-2">
                    <Building2 className="h-4 w-4 shrink-0 text-[#2196F3]" />
                    <span className="truncate">{activeOrg.name}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[#8291A5]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#2196F3]" />
                  <span>Papel: {roleLabel}</span>
                </div>
                {authContext.user.isPlatformOwner && (
                  <div className="flex items-center gap-2 rounded-lg bg-[#E3F2FD] px-2.5 py-1.5 text-[11px] font-semibold text-[#1976D2]">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    <span>Platform Owner (Global)</span>
                  </div>
                )}
              </div>

              <form action={signOutAction} className="mt-3 border-t border-[#E3EAF2] pt-2.5">
                <button
                  type="submit"
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#C62828] hover:bg-[#FFEBEE] transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  Sair da plataforma
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
