import "server-only";
import { backendApi } from "@/src/lib/backend-api";

export type Member = {
  id: string;
  displayName: string;
  email: string | null;
  roleId: string;
  status: "ACTIVE" | "INACTIVE";
};

export type MemberRole = {
  id: string;
  name: Record<string, string>;
  hierarchyIndex: number;
};

export function membersPath(organizationId: string) {
  return `/organizations/${encodeURIComponent(organizationId)}/members`;
}

export async function readAllPages<T>(path: string) {
  const items: T[] = [];
  const seen = new Set<string>();
  let after: string | null = null;
  do {
    const query = new URLSearchParams({ limit: "100" });
    if (after) query.set("after", after);
    const page: { items: T[]; nextCursor: string | null } = await backendApi(`${path}?${query}`);
    if (!Array.isArray(page?.items) || (page.nextCursor !== null &&
        (typeof page.nextCursor !== "string" || !page.nextCursor || seen.has(page.nextCursor)))) {
      throw new Error("Invalid organization page response");
    }
    items.push(...page.items);
    after = page.nextCursor;
    if (after) seen.add(after);
  } while (after);
  return items;
}
