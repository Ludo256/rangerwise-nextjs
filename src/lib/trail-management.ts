const catalogPaths = {
  trails: "trails",
  activities: "activities",
  statuses: "trail-statuses",
  tags: "condition-tags",
};

export type TrailSection = keyof typeof catalogPaths;

export type ManagedItem = {
  id: string;
  revisionId: string;
  name: Record<string, string>;
};

export type PublishedItemRef = Pick<ManagedItem, "id" | "revisionId">;

export type MutationResult =
  { status: "submitted" | "invalid" | "unauthenticated" | "forbidden" | "conflict" | "failed" };

export function isTrailSection(section: string): section is TrailSection {
  return Object.hasOwn(catalogPaths, section);
}

export function catalogPath(organizationId: string, section: TrailSection, id?: string) {
  return `/organizations/${encodeURIComponent(organizationId)}/${catalogPaths[section]}${id ? `/${encodeURIComponent(id)}` : ""}`;
}
