import "server-only";
import { backendApi, BackendApiError } from "@/src/lib/backend-api";
import type { MutationResult } from "@/src/lib/trail-management";

export function proposalFailure(error: unknown): MutationResult {
  if (error instanceof BackendApiError) {
    if (error.status === 401) return { status: "unauthenticated" };
    if (error.status === 403) return { status: "forbidden" };
    if (error.status === 409) return { status: "conflict" };
    if (error.status === 400 || error.status === 422) return { status: "invalid" };
  }
  return { status: "failed" };
}

export async function submitProposal(path: string, options: RequestInit): Promise<MutationResult> {
  try {
    const response = await backendApi<{ approvalStatus: string }>(path, options);
    return { status: response?.approvalStatus === "DRAFT" ? "submitted" : "failed" };
  } catch (error) {
    return proposalFailure(error);
  }
}
