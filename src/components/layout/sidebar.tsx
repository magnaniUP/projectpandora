"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { NAV_SECTIONS, PLATFORM_NAME, PLATFORM_TAGLINE } from "@/lib/constants";
import { AccessScope } from "@/lib/auth/session";
import { hasGranularPermission, Permission } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { NavIcon } from "./nav-icon";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  branding?: {
    platformName?: string;
    orgDisplayName?: string;
    logoUrl?: string | null;
    primaryColor?: string;
  };
  canAccessAi?: boolean;
  activeScope?: AccessScope;
  effectivePermissions?: string[];
  isPlatformOwner?: boolean;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  branding,
  canAccessAi = false,
  activeScope = "branch",
  effectivePermissions = [],
  isPlatformOwner = false,
}: SidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return pathname === "/" || pathname === "/dashboard";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#263445]/40 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Navegação principal"
        style={
          branding?.primaryColor && branding.primaryColor !== "#2196F3"
            ? {
                background: `linear-gradient(to bottom, ${branding.primaryColor}, #1976D2)`,
              }
            : undefined
        }
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col bg-gradient-to-b from-[#2196F3] to-[#1976D2] text-white shadow-lg transition-all duration-200 ease-in-out",
          collapsed ? "lg:w-[76px]" : "lg:w-64",
          mobileOpen ? "translate-x-0 w-64" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between gap-2 border-b border-white/15 px-3.5">
          <Link
            href="/dashboard"
            onClick={onCloseMobile}
            className="flex min-w-0 flex-1 items-center gap-3 overflow-hidden"
          >
            {branding?.logoUrl ? (
              <>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white text-[#1976D2] shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={branding.logoUrl}
                    alt={branding.orgDisplayName || PLATFORM_NAME}
                    className="h-full w-full object-contain p-0.5"
                  />
                </div>
                {(!collapsed || mobileOpen) && (
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold tracking-tight text-white">
                      {branding?.orgDisplayName || branding?.platformName || PLATFORM_NAME}
                    </p>
                    <p className="truncate text-[11px] font-medium text-[#E3F2FD]/90">
                      {PLATFORM_TAGLINE}
                    </p>
                  </div>
                )}
              </>
            ) : !collapsed || mobileOpen ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src="/pandora-logo-white.png"
                alt="Pandora Enterprise"
                className="h-auto w-[164px] max-w-full shrink-0 object-contain"
              />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src="/pandora-icon-white.png"
                alt="Pandora Enterprise"
                className="mx-auto h-7 w-auto shrink-0 object-contain"
              />
            )}
          </Link>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-white/90 hover:bg-white/15 lg:hidden cursor-pointer"
            aria-label="Fechar menu"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Desktop collapse button */}
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25 transition-colors cursor-pointer"
            aria-label={collapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
            title={collapsed ? "Expandir menu" : "Recolher menu"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Navigation Sections (Gerado dinamicamente pelo escopo e permissões RBAC) */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {NAV_SECTIONS.map((section) => {
            const visibleItems = section.items.filter((item) => {
              if (item.id === "ai" && !canAccessAi && !isPlatformOwner) return false;
              if (item.scopes && !item.scopes.includes(activeScope)) return false;
              if (
                item.permission &&
                !hasGranularPermission(
                  effectivePermissions,
                  item.permission as Permission,
                  isPlatformOwner
                )
              ) {
                return false;
              }
              return true;
            });

            if (visibleItems.length === 0) return null;

            return (
              <div key={section.title}>
                {(!collapsed || mobileOpen) && (
                  <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#E3F2FD]/80">
                    {section.title}
                  </p>
                )}
                <ul className="space-y-1">
                  {visibleItems.map((item) => {
                    const active = isActive(item.href);
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={onCloseMobile}
                        title={collapsed && !mobileOpen ? item.label : undefined}
                        className={cn(
                          "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150",
                          active
                            ? "bg-white text-[#1976D2] shadow-sm"
                            : "text-white/90 hover:bg-white/15 hover:text-white",
                          collapsed && !mobileOpen && "justify-center px-2"
                        )}
                      >
                        <NavIcon
                          name={item.icon}
                          className={cn(
                            "h-[18px] w-[18px] shrink-0 transition-colors",
                            active
                              ? "text-[#1976D2]"
                              : "text-[#E3F2FD] group-hover:text-white"
                          )}
                        />
                        {(!collapsed || mobileOpen) && (
                          <>
                            <span className="flex-1 truncate">{item.label}</span>
                            {item.badge && (
                              <span
                                className={cn(
                                  "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                  active
                                    ? "bg-[#E3F2FD] text-[#1976D2]"
                                    : "bg-white/20 text-white"
                                )}
                              >
                                {item.badge}
                              </span>
                            )}
                          </>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
            );
          })}
        </nav>

        {/* Footer Environment Tag */}
        <div className="border-t border-white/15 p-3">
          {!collapsed || mobileOpen ? (
            <div className="rounded-xl bg-white/10 px-3 py-2.5 text-xs">
              <p className="font-semibold text-white">Pandora Enterprise</p>
              <p className="mt-0.5 text-[11px] text-[#E3F2FD]/85">
                Plataforma ITSM &amp; CMDB
              </p>
            </div>
          ) : (
            <div
              className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-[10px] font-bold text-white"
              title="Pandora Enterprise — Plataforma ITSM & CMDB"
            >
              PE
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
