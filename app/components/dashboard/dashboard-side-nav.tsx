"use client";

import Link from "next/link";
import { useState } from "react";
import type { ReactNode } from "react";
import { UserPreferencesMenu } from "@/app/components/auth/user-preferences-menu";
import { Brand } from "@/app/components/shared/brand";
import { useLocale } from "@/app/components/shared/locale-provider";
import { translations } from "@/src/lib/translations";

type ModuleIconName = "trail" | "access-point" | "road" | "timeline-clock" | "monitor" | "building-2" | "clipboard-chart-column" | "campground" | "area" | "map";
type NavigationItem = {
  id: string;
  label: keyof typeof translations.en;
  icon: ModuleIconName;
  href: string;
};
type NavigationGroup = {
  label: keyof typeof translations.en;
  items: NavigationItem[];
};

function ModuleIcon({ icon }: { icon: ModuleIconName }) {
  const mask = `url(/icons/${icon}.svg)`;
  return <span aria-hidden="true" className="module-icon h-5 w-5 shrink-0" style={{ maskImage: mask, WebkitMaskImage: mask }} />;
}

export function DashboardSideNav({
  groups,
  activeModuleId,
  organizationHref,
  parkSwitcher,
  userName,
}: {
  groups: NavigationGroup[];
  activeModuleId: string;
  organizationHref: string;
  parkSwitcher: ReactNode;
  userName?: string;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const locale = useLocale();
  const text = translations[locale];

  return (
    <aside className="dashboard-sidenav relative z-30 flex max-h-[38dvh] w-full shrink-0 flex-col border-b border-emerald-950 bg-emerald-900 text-white sm:h-dvh sm:w-64 sm:max-h-none sm:border-r sm:border-b-0" data-collapsed={collapsed}>
      <div className="flex shrink-0 items-center justify-between gap-2 px-4 py-4">
        <Link href="/dashboard" aria-label={text.brand} className="sidenav-brand min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-200">
          <Brand appearance="dark" />
        </Link>
        <button
          type="button"
          aria-label={collapsed ? text.expandNavigation : text.collapseNavigation}
          aria-expanded={!collapsed}
          aria-controls="dashboard-module-navigation"
          onClick={() => setCollapsed((value) => !value)}
          className="sidenav-toggle flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-emerald-100 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
        >
          <span
            aria-hidden="true"
            className="module-icon h-5 w-5"
            style={{
              maskImage: `url(/icons/chevron-${collapsed ? "right" : "left"}.svg)`,
              WebkitMaskImage: `url(/icons/chevron-${collapsed ? "right" : "left"}.svg)`,
            }}
          />
        </button>
      </div>
      <div className="sidenav-park-switcher px-3 pb-3">{parkSwitcher}</div>
      <nav id="dashboard-module-navigation" aria-label={text.workspaceModules} className="flex min-h-0 flex-1 flex-col px-3">
        <div className="min-h-0 flex-1 overflow-y-auto pb-2">
          <div className="space-y-5">
            {groups.map((group) => (
              <section key={group.label} aria-label={text[group.label]}>
                <h2 className="sidenav-group-label mb-1 px-3 text-[11px] font-semibold tracking-wide text-emerald-100/70">{text[group.label]}</h2>
                <ul className="space-y-1">
                  {group.items.map((item) => {
                    const active = item.id === activeModuleId;
                    return (
                      <li key={item.id}>
                        <Link
                          href={item.href}
                          aria-label={collapsed ? text[item.label] : undefined}
                          aria-current={active ? "page" : undefined}
                          title={collapsed ? text[item.label] : undefined}
                          className={`sidenav-link group flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200 ${active ? "bg-emerald-200 text-emerald-950" : "text-emerald-50 hover:bg-white/10"}`}
                        >
                          <span className={`sidenav-icon-box flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${active ? "text-emerald-950" : "text-emerald-100"}`}>
                            <ModuleIcon icon={item.icon} />
                          </span>
                          <span className="sidenav-link-label min-w-0 truncate">{text[item.label]}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </div>
        <div className="sidenav-footer shrink-0 border-t border-emerald-700/70 py-3">
          <Link
            href={organizationHref}
            aria-label={collapsed ? text.organization : undefined}
            aria-current={activeModuleId === "organization" ? "page" : undefined}
            title={collapsed ? text.organization : undefined}
            className={`sidenav-link group flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200 ${activeModuleId === "organization" ? "bg-emerald-200 text-emerald-950" : "text-emerald-50 hover:bg-white/10"}`}
          >
            <span className="sidenav-icon-box flex h-8 w-8 shrink-0 items-center justify-center rounded-md">
              <ModuleIcon icon="building-2" />
            </span>
            <span className="sidenav-footer-label min-w-0 truncate">{text.organization}</span>
          </Link>
        </div>
      </nav>
      <div className="shrink-0 px-3 pb-3">
        <div className="mt-1">
          <UserPreferencesMenu userName={userName} variant="sidebar" collapsed={collapsed} />
        </div>
      </div>
    </aside>
  );
}
