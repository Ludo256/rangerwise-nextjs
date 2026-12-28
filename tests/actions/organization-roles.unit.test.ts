import { beforeEach, expect, test, vi } from "vitest";
import { proposeOrganizationRole } from "@/app/actions/organization-roles";

const mocks = vi.hoisted(() => ({ backendApi: vi.fn() }));
vi.mock(import("@/src/lib/backend-api"), async (importOriginal) => ({
  ...await importOriginal(),
  backendApi: mocks.backendApi,
}));

beforeEach(() => vi.resetAllMocks());

test("publishes a role deletion through the batch endpoint", async () => {
  mocks.backendApi.mockResolvedValue({ items: [{ kind: "role", approvalStatus: "APPROVED", publishedId: null }] });
  expect(await proposeOrganizationRole("park", { id: "ranger", revisionId: "published" }, null, true)).toEqual({ status: "published" });
  expect(mocks.backendApi).toHaveBeenCalledExactlyOnceWith("/organizations/park/batch", {
    method: "POST",
    body: JSON.stringify({
      publish: true,
      operations: [{ kind: "role", operation: "DELETE", entityId: "ranger", expectedBaseRevisionId: "published" }],
    }),
  });
});
