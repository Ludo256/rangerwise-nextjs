"use server";

import { submitProposal } from "@/src/lib/submit-proposal";
import { catalogPath, isTrailSection, type MutationResult, type PublishedItemRef, type TrailSection } from "@/src/lib/trail-management";

export async function saveTrailItem(input: {
  organizationId: string;
  section: TrailSection;
  item?: PublishedItemRef;
  names: Record<string, string>;
}): Promise<MutationResult> {
  if (!input?.organizationId || !isTrailSection(input.section) ||
      !input.names || typeof input.names !== "object" || Array.isArray(input.names) ||
      !Object.keys(input.names).length ||
      Object.values(input.names).some((name) => typeof name !== "string" || !name.trim() || name.trim().length > 200) ||
      (input.item && (!input.item.id || !input.item.revisionId))) {
    return { status: "invalid" };
  }

  const { organizationId, section, item } = input;
  const name = Object.fromEntries(Object.entries(input.names).map(([locale, value]) => [locale, value.trim()]));
  return submitProposal(catalogPath(organizationId, section, item?.id), {
    method: item ? "PATCH" : "POST",
    body: JSON.stringify({
      ...(item ? { expectedBaseRevisionId: item.revisionId } : {}),
      content: { name },
    }),
  });
}

export async function deleteTrailItem(organizationId: string, section: TrailSection, item: PublishedItemRef): Promise<MutationResult> {
  if (!organizationId || !isTrailSection(section) || !item?.id || !item.revisionId) {
    return { status: "invalid" };
  }
  return submitProposal(catalogPath(organizationId, section, item.id), {
    method: "DELETE",
    body: JSON.stringify({ expectedBaseRevisionId: item.revisionId }),
  });
}
