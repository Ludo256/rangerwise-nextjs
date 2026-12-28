"use server";

import { backendApi } from "@/src/lib/backend-api";
import { proposalFailure, submitProposal } from "@/src/lib/submit-proposal";
import type { RoleContent } from "@/src/lib/role-management";
import type { MutationResult, PublishedItemRef } from "@/src/lib/trail-management";

export async function proposeOrganizationRole(
  organizationId: string,
  target: PublishedItemRef | null,
  content: RoleContent | null,
  publish = false,
): Promise<MutationResult | { status: "published" }> {
  if (typeof organizationId !== "string" || !organizationId ||
      (target !== null && (typeof target?.id !== "string" || !target.id ||
        typeof target.revisionId !== "string" || !target.revisionId)) ||
      (content === null ? target === null : !content || typeof content !== "object") ||
      typeof publish !== "boolean") {
    return { status: "invalid" };
  }
  const base = `/organizations/${encodeURIComponent(organizationId)}`;
  if (publish) {
    try {
      const result = await backendApi<{ items: { kind: string; approvalStatus: string; publishedId: string | null }[] }>(`${base}/batch`, {
        method: "POST",
        body: JSON.stringify({
          publish: true,
          operations: [{
            kind: "role",
            operation: content === null ? "DELETE" : target ? "UPDATE" : "CREATE",
            ...(target && { entityId: target.id, expectedBaseRevisionId: target.revisionId }),
            ...(content && { content }),
          }],
        }),
      });
      const item = result?.items?.[0];
      return item?.kind === "role" && item.approvalStatus === "APPROVED" && (content === null || item.publishedId)
        ? { status: "published" } : { status: "failed" };
    } catch (error) {
      return proposalFailure(error);
    }
  }
  const path = `${base}/roles`;
  return submitProposal(target ? `${path}/${encodeURIComponent(target.id)}` : path, {
    method: content === null ? "DELETE" : target ? "PATCH" : "POST",
    body: JSON.stringify({
      ...(target && { expectedBaseRevisionId: target.revisionId }),
      ...(content && { content }),
    }),
  });
}
