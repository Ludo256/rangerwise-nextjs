import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/app/actions/auth";
import { UserPreferencesMenu } from "@/app/components/auth/user-preferences-menu";
import { NavRailList } from "@/app/components/dashboard/nav-rail-list";
import { OrganizationSwitcher } from "@/app/components/organizations/organization-switcher";
import { Brand } from "@/app/components/shared/brand";
import { backendApi } from "@/src/lib/backend-api";
import { translations } from "@/src/lib/translations";

type ModuleIconName = "trails" | "access-points" | "roads" | "timeline" | "displays" | "organization";
type Module = {
  id: string;
  name: keyof typeof translations.en;
  description: keyof typeof translations.en;
  icon: ModuleIconName;
};
type ApiRecord = Record<string, unknown>;
type Organization = { id: string; name: string };

const modules: Module[] = [
  { id: "trails", name: "trails", description: "trailsDescription", icon: "trails" },
  { id: "access-points", name: "accessPoints", description: "accessPointsDescription", icon: "access-points" },
  { id: "roads", name: "roads", description: "roadsDescription", icon: "roads" },
  { id: "timeline", name: "timeline", description: "timelineDescription", icon: "timeline" },
  { id: "displays", name: "displays", description: "displaysDescription", icon: "displays" },
  { id: "organization", name: "organization", description: "organizationDescription", icon: "organization" },
];

function asRecord(value: unknown): ApiRecord | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as ApiRecord
    : null;
}

function rows(value: unknown, collection: string): ApiRecord[] {
  if (Array.isArray(value)) return value.map(asRecord).filter((item): item is ApiRecord => item !== null);
  const record = asRecord(value);
  if (!record) return [];
  for (const key of [collection, "items", "results", "data"]) {
    if (Array.isArray(record[key])) return rows(record[key], collection);
  }
  return [];
}

function localized(value: unknown) {
  if (typeof value === "string") return value;
  const record = asRecord(value);
  if (!record) return "";
  const candidate = record.en ?? record.fr ?? Object.values(record)[0];
  return typeof candidate === "string" ? candidate : "";
}

function ModuleIcon({ icon }: { icon: ModuleIconName }) {
  const mask = `url(/icons/modules/${icon}.svg)`;
  return <span aria-hidden="true" className="module-icon h-6 w-6" style={{ maskImage: mask, WebkitMaskImage: mask }} />;
}

export async function ApiDashboard({ searchParams }: { searchParams: PageProps<"/dashboard">["searchParams"] }) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) redirect("/login");

  const params = await searchParams;
  const selectedModule = modules.find((item) => item.id === (params.module ?? "trails"));
  if (!selectedModule) notFound();
  const text = translations.en;
  const section = typeof params.section === "string" ? params.section : "trails";
  if (selectedModule.id === "trails" && !["trails", "conditions-reports", "report-options", "usage-options"].includes(section)) notFound();

  let organizations: Organization[] = [];
  let organizationsFailed = false;
  try {
    organizations = rows(await backendApi<unknown>("/organizations"), "organizations")
      .map((item) => ({ id: String(item.id ?? item.organizationId ?? ""), name: localized(item.name) }))
      .filter((item) => item.id && item.name);
  } catch {
    organizationsFailed = true;
  }

  const selected = organizations.find((item) => item.id === params.organization) ?? organizations[0];
  let trails: ApiRecord[] = [];
  let trailsFailed = false;
  if (selected && selectedModule.id === "trails" && section === "trails") {
    try {
      trails = rows(await backendApi<unknown>(`/organizations/${encodeURIComponent(selected.id)}/trails?limit=100`), "trails");
    } catch {
      trailsFailed = true;
    }
  }

  const moduleHref = (id: string) => `/dashboard?${new URLSearchParams({ module: id, ...(selected ? { organization: selected.id } : {}) })}`;
  const switchHref = (id: string) => {
    const query = new URLSearchParams({ module: selectedModule.id, organization: id, switchOrganization: "1" });
    if (selectedModule.id === "trails") query.set("section", section);
    return `/dashboard?${query}`;
  };
  const trailSections = [
    ["trails", text.trails],
    ["usage-options", text.trailUsageTab],
    ["conditions-reports", text.trailConditionUpdatesTab],
    ["report-options", text.trailOptionsTab],
  ] as const;

  return (
    <div className="flex h-dvh min-h-0 flex-col bg-stone-50 text-stone-900">
      <header className="relative z-20 flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-stone-200 bg-white px-5 py-4 shadow-sm shadow-emerald-950/5 sm:px-8">
        <Brand />
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          {selected && <OrganizationSwitcher organizations={organizations} selected={selected} label={text.park} switchLabel={text.switchPark} hrefForOrganization={switchHref} />}
          <UserPreferencesMenu userName={user.name || user.email} />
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
            {organizationsFailed ? (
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
                {section === "trails" ? trailsFailed ? (
                  <p role="alert" className="mt-4 text-sm text-red-800">{text.connectionError}</p>
                ) : trails.length ? (
                  <ul className="mt-5 divide-y divide-stone-200 border-y border-stone-200">
                    {trails.map((trail, index) => {
                      const profile = asRecord(trail.profile);
                      const name = localized(trail.name ?? profile?.name) || text.trails;
                      const id = String(trail.id ?? trail.trailId ?? index);
                      return <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-4"><span className="font-medium">{name}</span><span className="text-sm text-stone-500">{String(profile?.difficulty ?? trail.difficulty ?? "")}</span></li>;
                    })}
                  </ul>
                ) : <p className="mt-5 text-stone-600">{text.trailEmpty}</p> : (
                  <p className="mt-5 max-w-2xl text-stone-600">{text.comingSoon}</p>
                )}
              </>
            ) : selectedModule.id === "organization" ? (
              <div className="mt-5 max-w-2xl border-t border-stone-200 pt-4">
                <h2 className="font-semibold">{selected.name}</h2>
                <p className="mt-2 text-sm text-stone-600">{text.organizationDescription}</p>
                <p className="mt-4 text-sm text-stone-500">{text.comingSoon}</p>
              </div>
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