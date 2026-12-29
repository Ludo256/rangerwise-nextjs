import Image from "next/image";
import Link from "next/link";

type Organization = { id: string; name: string };

export function OrganizationSwitcher({
  organizations,
  selected,
  label,
  switchLabel,
  hrefForOrganization,
  variant = "default",
}: {
  organizations: Organization[];
  selected: Organization;
  label: string;
  switchLabel: string;
  hrefForOrganization: (id: string) => string;
  variant?: "default" | "sidebar";
}) {
  const inSidebar = variant === "sidebar";
  const summaryClass = inSidebar
    ? "sidenav-park-summary flex w-full max-w-full cursor-pointer list-none items-center gap-2 rounded-lg border border-emerald-700 bg-emerald-950/30 px-3 py-2 text-sm text-emerald-50 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200 [&::-webkit-details-marker]:hidden"
    : "flex max-w-full cursor-pointer list-none items-center gap-2 rounded-lg border border-stone-400 bg-stone-50 px-3 py-2 text-sm text-stone-900 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 [&::-webkit-details-marker]:hidden";

  return (
    <div className="min-w-0 max-w-full">
      {organizations.length > 1 ? (
        <details key={selected.id} className={`relative ${inSidebar ? "sidenav-park-details" : ""}`}>
          <summary aria-label={`${switchLabel}: ${selected.name}`} title={inSidebar ? `${label}: ${selected.name}` : undefined} className={summaryClass}>
            {inSidebar && (
              <span
                aria-hidden="true"
                className="module-icon h-5 w-5 shrink-0 text-emerald-200"
                style={{ maskImage: "url(/icons/mountain.svg)", WebkitMaskImage: "url(/icons/mountain.svg)" }}
              />
            )}
            <span className={`sidenav-park-label ${inSidebar ? "text-emerald-100/80" : "text-stone-500"}`}>{label}</span>
            <span className={`sidenav-park-name min-w-0 truncate font-semibold ${inSidebar ? "flex-1" : "max-w-40 sm:max-w-56"}`}>{selected.name}</span>
            {inSidebar ? (
              <span
                aria-hidden="true"
                className="sidenav-park-chevron module-icon h-4 w-4 shrink-0 text-emerald-100"
                style={{ maskImage: "url(/icons/chevron-down.svg)", WebkitMaskImage: "url(/icons/chevron-down.svg)" }}
              />
            ) : (
              <Image src="/icons/chevron-down.svg" alt="" aria-hidden="true" width={20} height={20} className="h-4 w-4 shrink-0" />
            )}
          </summary>
          <nav aria-label={switchLabel} className={`absolute z-50 mt-2 max-h-64 overflow-y-auto rounded-xl border border-stone-200 bg-white p-1 shadow-lg ${inSidebar ? "sidenav-park-menu left-0 w-full min-w-56" : "right-0 w-64 max-w-[calc(100vw-3rem)]"}`}>
            {organizations.map((organization) => (
              <Link key={organization.id}
                href={hrefForOrganization(organization.id)}
                aria-current={organization.id === selected.id ? "true" : undefined}
                className={`block rounded-lg px-3 py-2 text-sm break-words hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-emerald-700 ${organization.id === selected.id ? "bg-emerald-50 font-semibold text-emerald-900" : "text-stone-700"}`}>
                {organization.name}
              </Link>
            ))}
          </nav>
        </details>
      ) : (
        <div
          role="group"
          aria-label={`${label}: ${selected.name}`}
          title={inSidebar ? `${label}: ${selected.name}` : undefined}
          className={inSidebar
            ? "sidenav-park-summary flex max-w-full items-center gap-2 rounded-lg border border-emerald-700 bg-emerald-950/30 px-3 py-2 text-sm text-emerald-50"
            : "flex max-w-full items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm"}
        >
          {inSidebar && (
            <span
              aria-hidden="true"
              className="module-icon h-5 w-5 shrink-0 text-emerald-200"
              style={{ maskImage: "url(/icons/mountain.svg)", WebkitMaskImage: "url(/icons/mountain.svg)" }}
            />
          )}
          <span className={`sidenav-park-label ${inSidebar ? "text-emerald-100/80" : "text-stone-500"}`}>{label}</span>
          <span className={`sidenav-park-name min-w-0 truncate font-semibold ${inSidebar ? "flex-1" : "max-w-40 sm:max-w-56"}`}>{selected.name}</span>
        </div>
      )}
    </div>
  );
}
