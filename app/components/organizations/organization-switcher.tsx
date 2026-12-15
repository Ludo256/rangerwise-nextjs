import Link from "next/link";

type Organization = { id: string; name: string };

export function OrganizationSwitcher({
  organizations,
  selected,
  label,
  switchLabel,
  hrefForOrganization,
}: {
  organizations: Organization[];
  selected: Organization;
  label: string;
  switchLabel: string;
  hrefForOrganization: (id: string) => string;
}) {
  return (
    <div className="min-w-0 max-w-full">
      {organizations.length > 1 ? (
        <details key={selected.id} className="relative">
          <summary aria-label={`${switchLabel}: ${selected.name}`} className="flex max-w-full cursor-pointer list-none items-center gap-2 rounded-lg border border-stone-400 bg-stone-50 px-3 py-2 text-sm text-stone-900 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 [&::-webkit-details-marker]:hidden">
            <span className="text-stone-500">{label}</span>
            <span className="max-w-40 truncate font-semibold sm:max-w-56">{selected.name}</span>
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0 text-stone-500">
              <path d="m5 7.5 5 5 5-5" />
            </svg>
          </summary>
          <nav aria-label={switchLabel} className="absolute right-0 z-30 mt-2 max-h-64 w-64 max-w-[calc(100vw-3rem)] overflow-y-auto rounded-xl border border-stone-200 bg-white p-1 shadow-lg">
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
        <div className="flex max-w-full items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm">
          <span className="text-stone-500">{label}</span>
          <span className="max-w-40 truncate font-semibold sm:max-w-56">{selected.name}</span>
        </div>
      )}
    </div>
  );
}
