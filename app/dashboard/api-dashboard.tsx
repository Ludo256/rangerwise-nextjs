import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { UserPreferencesMenu } from "@/app/components/auth/user-preferences-menu";
import { NavRailList } from "@/app/components/dashboard/nav-rail-list";
import { OrganizationSwitcher } from "@/app/components/organizations/organization-switcher";
import { OrganizationMembers } from "@/app/components/organizations/organization-members";
import { OrganizationRoles } from "@/app/components/organizations/organization-roles";
import { Brand } from "@/app/components/shared/brand";
import { TrailManager } from "@/app/components/trails/trail-manager";
import { getCurrentProfile } from "@/src/lib/account";
import { backendApi } from "@/src/lib/backend-api";
import { translations } from "@/src/lib/translations";
import { catalogPath, isTrailSection, type ManagedItem, type TrailSection } from "@/src/lib/trail-management";

type ModuleIconName = "trails" | "access-points" | "roads" | "timeline" | "displays" | "organization";
type Module = {
  id: string;
  name: keyof typeof translations.en;
  description: keyof typeof translations.en;
  icon: ModuleIconName;
};
type CatalogPage = { items: ManagedItem[]; nextCursor: string | null };

const modules: Module[] = [
  { id: "trails", name: "trails", description: "trailsDescription", icon: "trails" },
  { id: "access-points", name: "accessPoints", description: "accessPointsDescription", icon: "access-points" },
  { id: "roads", name: "roads", description: "roadsDescription", icon: "roads" },
  { id: "timeline", name: "timeline", description: "timelineDescription", icon: "timeline" },
  { id: "displays", name: "displays", description: "displaysDescription", icon: "displays" },
  { id: "organization", name: "organization", description: "organizationDescription", icon: "organization" },
];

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

function ModuleIcon({ icon }: { icon: ModuleIconName }) {
  const mask = `url(/icons/modules/${icon}.svg)`;
  return <span aria-hidden="true" className="module-icon h-6 w-6" style={{ maskImage: mask, WebkitMaskImage: mask }} />;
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

  return (
    <div className="flex h-dvh min-h-0 flex-col bg-stone-50 text-stone-900">
      <header className="relative z-20 flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-stone-200 bg-white px-5 py-4 shadow-sm shadow-emerald-950/5 sm:px-8">
        <Brand />
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          {selected && <OrganizationSwitcher organizations={organizations} selected={selected} label={text.park} switchLabel={text.switchPark} hrefForOrganization={switchHref} />}
          {profile && <UserPreferencesMenu userName={profile.displayName} />}
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        <nav aria-label={text.workspaceModules} className="max-h-[35dvh] shrink-0 overflow-y-auto border-b border-stone-200 bg-white sm:max-h-none sm:w-28 sm:border-r sm:border-b-0">
          <NavRailList>
            {modules.map((item) => (
              <li key={item.id} className="min-w-0">
                <Link href={moduleHref(item.id)} aria-current={item.id === selectedModule.id ? "page" : undefined}
                  className="nav-rail-link group flex min-h-18 flex-col items-center gap-1 rounded-xl px-1 py-1 text-center text-[11px] leading-tight font-medium text-stone-600 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:min-h-20 sm:text-xs">
                  <span className={`nav-rail-pill flex h-8 w-14 items-center justify-center rounded-full transition ${item.id === selectedModule.id ? "bg-emerald-100 text-emerald-900" : "text-stone-600 group-hover:bg-emerald-100"}`}><ModuleIcon icon={item.icon} /></span>
                  <span className={item.id === selectedModule.id ? "font-semibold text-emerald-900" : ""}>{text[item.name]}</span>
                </Link>
              </li>
            ))}
          </NavRailList>
        </nav>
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