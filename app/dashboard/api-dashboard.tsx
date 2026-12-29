import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DashboardSideNav } from "@/app/components/dashboard/dashboard-side-nav";
import { OrganizationSwitcher } from "@/app/components/organizations/organization-switcher";
import { OrganizationMembers } from "@/app/components/organizations/organization-members";
import { OrganizationRoles } from "@/app/components/organizations/organization-roles";
import { TrailManager } from "@/app/components/trails/trail-manager";
import { getCurrentProfile } from "@/src/lib/account";
import { backendApi } from "@/src/lib/backend-api";
import { translations } from "@/src/lib/translations";
import { catalogPath, isTrailSection, type ManagedItem, type TrailSection } from "@/src/lib/trail-management";

type ModuleIconName = "trail" | "access-point" | "road" | "timeline-clock" | "monitor" | "building-2" | "clipboard-chart-column" | "campground" | "area" | "map";
type Module = {
  id: string;
  name: keyof typeof translations.en;
  description: keyof typeof translations.en;
  icon: ModuleIconName;
};
type ModuleGroup = { label: keyof typeof translations.en; ids: string[] };
type CatalogPage = { items: ManagedItem[]; nextCursor: string | null };
type HeaderIconName = "search" | "bell" | "circle-help" | "chevron-right";

const modules: Module[] = [
  { id: "reports", name: "reports", description: "reportsDescription", icon: "clipboard-chart-column" },
  { id: "timeline", name: "timeline", description: "timelineDescription", icon: "timeline-clock" },
  { id: "trails", name: "trails", description: "trailsDescription", icon: "trail" },
  { id: "access-points", name: "accessPoints", description: "accessPointsDescription", icon: "access-point" },
  { id: "roads", name: "roads", description: "roadsDescription", icon: "road" },
  { id: "campgrounds", name: "campgrounds", description: "campgroundsDescription", icon: "campground" },
  { id: "areas", name: "areas", description: "areasDescription", icon: "area" },
  { id: "displays", name: "displays", description: "displaysDescription", icon: "monitor" },
  { id: "map", name: "map", description: "mapDescription", icon: "map" },
  { id: "organization", name: "organization", description: "organizationDescription", icon: "building-2" },
];

const moduleGroups: ModuleGroup[] = [
  { label: "workspace", ids: ["reports", "timeline"] },
  { label: "park", ids: ["trails", "access-points", "roads", "campgrounds", "areas"] },
  { label: "communication", ids: ["displays", "map"] },
];

function HeaderIcon({ icon }: { icon: HeaderIconName }) {
  const mask = `url(/icons/${icon}.svg)`;
  const size = icon === "chevron-right" ? "h-4 w-4 text-stone-400" : "h-5 w-5";
  return <span aria-hidden="true" className={`module-icon shrink-0 ${size}`} style={{ maskImage: mask, WebkitMaskImage: mask }} />;
}

async function loadCatalogPage(organizationId: string, section: TrailSection, after: string | null) {
  const query = new URLSearchParams({ limit: "100" });
  if (after) query.set("after", after);
  const page = await backendApi<CatalogPage>(`${catalogPath(organizationId, section)}?${query}`);
  if (!Array.isArray(page?.items) ||
      !page.items.every((item) => typeof item?.id === "string" && typeof item.revisionId === "string" &&
        item.name && typeof item.name === "object" && !Array.isArray(item.name) &&
        Object.values(item.name).every((name) => typeof name === "string")) ||
      (page.nextCursor !== null && (typeof page.nextCursor !== "string" || !page.nextCursor))) {
    throw new Error("Invalid published catalog response");
  }
  return { items: page.items.map(({ id, revisionId, name }) => ({ id, revisionId, name })), nextCursor: page.nextCursor };
}

async function countCatalog(organizationId: string, section: TrailSection, firstPage: CatalogPage) {
  let page = firstPage;
  let count = page.items.length;
  const seen = new Set<string>();
  while (page.nextCursor) {
    if (seen.has(page.nextCursor)) throw new Error("Repeated catalog cursor");
    seen.add(page.nextCursor);
    page = await loadCatalogPage(organizationId, section, page.nextCursor);
    count += page.items.length;
  }
  return count;
}

export async function ApiDashboard({ searchParams }: { searchParams: PageProps<"/dashboard">["searchParams"] }) {
  const params = await searchParams;
  const selectedModule = modules.find((item) => item.id === (params.module ?? "trails"));
  if (!selectedModule) notFound();
  const text = translations.en;
  const section = typeof params.section === "string" ? params.section : "trails";
  const organizationSection = section === "roles" ? "roles" : "members";
  const managedSection = isTrailSection(section) ? section : null;
  const cursor = typeof params.cursor === "string" && params.cursor ? params.cursor : null;
  if (selectedModule.id === "trails" && !managedSection && !["conditions-reports", "report-options", "usage-options"].includes(section)) notFound();

  let profile: Awaited<ReturnType<typeof getCurrentProfile>> | undefined;
  try {
    profile = await getCurrentProfile();
  } catch {
    profile = undefined;
  }
  if (profile === null) redirect("/login");

  const organizations = profile?.organizations.map(({ organizationId, name, languages, slug }) => ({
    id: organizationId,
    name: name.en ?? name[languages[0]] ?? Object.values(name)[0] ?? slug,
    languages,
  })) ?? [];
  const selected = organizations.find((item) => item.id === params.organization) ?? organizations[0];
  const membership = profile?.organizations.find(({ organizationId }) => organizationId === selected?.id);
  let catalog: CatalogPage | undefined;
  let totalCount: number | null = null;
  if (selected && selectedModule.id === "trails" && managedSection) {
    try {
      catalog = await loadCatalogPage(selected.id, managedSection, cursor);
    } catch {
      catalog = undefined;
    }
    if (catalog) {
      try {
        const firstPage = cursor ? await loadCatalogPage(selected.id, managedSection, null) : catalog;
        totalCount = await countCatalog(selected.id, managedSection, firstPage);
      } catch {
        totalCount = null;
      }
    }
  }

  const moduleHref = (id: string) => `/dashboard?${new URLSearchParams({ module: id, ...(selected ? { organization: selected.id } : {}) })}`;
  const switchHref = (id: string) => {
    const query = new URLSearchParams({ module: selectedModule.id, organization: id, switchOrganization: "1" });
    if (selectedModule.id === "trails") query.set("section", section);
    if (selectedModule.id === "organization") query.set("section", organizationSection);
    return `/dashboard?${query}`;
  };
  const trailSections = [
    ["trails", text.trails],
    ["activities", text.manageActivities],
    ["statuses", text.manageStatuses],
    ["tags", text.manageTags],
    ["conditions-reports", text.trailConditionUpdatesTab],
  ] as const;
  const catalogHref = (organization: string, after?: string) =>
    `/dashboard?${new URLSearchParams({ module: "trails", organization, section, ...(after ? { cursor: after } : {}) })}`;
  const navigationGroups = moduleGroups.map((group) => ({
    label: group.label,
    items: group.ids.map((id) => {
      const item = modules.find((module) => module.id === id);
      if (!item) throw new Error(`Unknown dashboard module: ${id}`);
      return { id: item.id, label: item.name, icon: item.icon, href: moduleHref(item.id) };
    }),
  }));
  const organizationHref = moduleHref("organization");
  const breadcrumbGroup = moduleGroups.find((group) => group.ids.includes(selectedModule.id));
  const trailCrumbSection = selectedModule.id === "trails" ? trailSections.find(([id]) => id === section) : undefined;
  const breadcrumbItems: { label: string; href?: string }[] = [];
  if (breadcrumbGroup) {
    breadcrumbItems.push({
      label: text[breadcrumbGroup.label],
      ...(selectedModule.id !== breadcrumbGroup.ids[0] ? { href: moduleHref(breadcrumbGroup.ids[0]) } : {}),
    });
    if (trailCrumbSection && trailCrumbSection[0] !== "trails") {
      breadcrumbItems.push({ label: text.trails, href: moduleHref("trails") });
      breadcrumbItems.push({ label: trailCrumbSection[1] });
    } else {
      breadcrumbItems.push({ label: text[selectedModule.name] });
    }
  } else {
    breadcrumbItems.push({
      label: text.organization,
      ...(organizationSection === "roles" ? { href: organizationHref } : {}),
    });
    breadcrumbItems.push({ label: organizationSection === "roles" ? text.rolesHeading : text.memberHeading });
  }

  return (
    <div className="flex h-dvh min-h-0 flex-col bg-stone-50 text-stone-900 sm:flex-row">
      <DashboardSideNav
        groups={navigationGroups}
        activeModuleId={selectedModule.id}
        organizationHref={organizationHref}
        parkSwitcher={selected && (
          <OrganizationSwitcher
            organizations={organizations}
            selected={selected}
            label={text.park}
            switchLabel={text.switchPark}
            hrefForOrganization={switchHref}
            variant="sidebar"
          />
        )}
        userName={profile?.displayName}
      />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="relative z-20 flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-stone-200 bg-white px-4 sm:px-8">
          <nav aria-label={text.breadcrumb} className="min-w-0 overflow-hidden">
            <ol className="flex items-center gap-2 text-sm">
              {breadcrumbItems.map((item, index) => (
                <li key={`${item.label}-${index}`} className="flex min-w-0 items-center gap-2">
                  {index > 0 && <HeaderIcon icon="chevron-right" />}
                  {item.href ? (
                    <Link href={item.href} className="truncate text-stone-500 hover:text-emerald-800">{item.label}</Link>
                  ) : (
                    <span aria-current={index === breadcrumbItems.length - 1 ? "page" : undefined} className={`truncate ${index === breadcrumbItems.length - 1 ? "font-semibold text-stone-900" : "text-stone-500"}`}>{item.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <label className="flex h-9 w-32 items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-2.5 text-stone-500 sm:w-44 sm:px-3">
              <HeaderIcon icon="search" />
              <input
                type="search"
                aria-label={text.searchPark}
                placeholder={text.searchPark}
                readOnly
                title={text.comingSoon}
                className="min-w-0 flex-1 bg-transparent text-xs text-stone-700 outline-none placeholder:text-stone-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:text-sm"
              />
            </label>
            <button type="button" disabled title={text.comingSoon} aria-label={`${text.notifications}: ${text.comingSoon}`} className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-600">
              <HeaderIcon icon="bell" />
            </button>
            <button type="button" disabled title={text.comingSoon} aria-label={`${text.aboutRangerWise}: ${text.comingSoon}`} className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-600">
              <HeaderIcon icon="circle-help" />
            </button>
          </div>
        </header>
        <main tabIndex={0} className="mx-auto min-h-0 w-full max-w-6xl min-w-0 flex-1 overflow-y-auto px-5 py-8 sm:px-10 sm:py-12">
          <section aria-labelledby="module-heading">
            <h1 id="module-heading" className="text-2xl font-semibold tracking-tight">{text[selectedModule.name]}</h1>
            {!profile ? (
              <p role="alert" className="mt-4 text-sm text-red-800">{text.connectionError}</p>
            ) : !selected ? (
              <div className="mt-4 max-w-xl">
                <p className="text-stone-600">{text.noOrganizations}</p>
                <Link href="/onboarding" className="mt-4 inline-flex rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white">{text.createOrganization}</Link>
              </div>
            ) : selectedModule.id === "trails" ? (
              <>
                <nav aria-label={text.trailSections} className="mt-5 flex flex-wrap gap-2 border-b border-stone-200 pb-3">
                  {trailSections.map(([id, label]) => (
                    <Link key={id} href={`/dashboard?module=trails&organization=${selected.id}&section=${id}`} aria-current={section === id ? "page" : undefined}
                      className={`trail-section-tab relative rounded-t-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-stone-100 ${section === id ? "text-emerald-900" : "text-stone-600"}`}>{label}</Link>
                  ))}
                </nav>
                {managedSection ? !catalog ? (
                  <p role="alert" className="mt-4 text-sm text-red-800">{text.connectionError}</p>
                ) : (
                  <TrailManager
                    key={`${selected.id}-${section}-${cursor ?? ""}`}
                    organizationId={selected.id}
                    section={managedSection}
                    items={catalog.items}
                    requiredLocales={selected.languages}
                    totalCount={totalCount}
                    nextHref={catalog.nextCursor ? catalogHref(selected.id, catalog.nextCursor) : null}
                    firstHref={cursor ? catalogHref(selected.id) : null}
                  />
                ) : (
                  <p className="mt-5 max-w-2xl text-stone-600">{text.comingSoon}</p>
                )}
              </>
            ) : selectedModule.id === "organization" && membership ? (
              <>
                <nav aria-label={text.organizationSections} className="mt-5 flex flex-wrap gap-2 border-b border-stone-200 pb-3">
                  {([["members", text.memberHeading], ["roles", text.rolesHeading]] as const).map(([id, label]) => (
                    <Link key={id} href={`/dashboard?${new URLSearchParams({ module: "organization", organization: selected.id, section: id })}`}
                      aria-current={organizationSection === id ? "page" : undefined}
                      className={`trail-section-tab relative rounded-t-lg px-3 py-2 text-sm font-medium hover:bg-stone-100 ${organizationSection === id ? "text-emerald-900" : "text-stone-600"}`}>{label}</Link>
                  ))}
                </nav>
                {organizationSection === "roles"
                  ? <OrganizationRoles key={membership.organizationId} organization={membership} />
                  : <OrganizationMembers key={membership.organizationId} organization={membership} />}
              </>
            ) : (
              <div className="mt-5 max-w-2xl border-t border-stone-200 pt-4">
                <p className="text-stone-600">{text[selectedModule.description]}</p>
                <p className="mt-4 text-sm text-stone-500">{text.comingSoon}</p>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}