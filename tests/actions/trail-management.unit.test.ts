import { beforeEach, describe, expect, test, vi } from "vitest";
import { deleteTrailItem, saveTrailItem } from "@/app/actions/trail-management";
import { BackendApiError } from "@/src/lib/backend-api";

const mocks = vi.hoisted(() => ({ backendApi: vi.fn() }));
vi.mock(import("@/src/lib/backend-api"), async (importOriginal) => ({
  ...await importOriginal(),
  backendApi: mocks.backendApi,
}));

const item = { id: "cedar-loop", revisionId: "published-version" };
beforeEach(() => {
  vi.resetAllMocks();
  mocks.backendApi.mockResolvedValue({ approvalStatus: "DRAFT" });
});

describe("trail management API actions", () => {
  test.each([
    ["trails", "trails"],
    ["activities", "activities"],
    ["statuses", "trail-statuses"],
    ["tags", "condition-tags"],
  ] as const)("proposes a new %s item using its resource endpoint", async (section, resource) => {
    expect(await saveTrailItem({ organizationId: "park", section, names: { en: " New ", fr: "Nouveau" } })).toEqual({ status: "submitted" });
    expect(mocks.backendApi).toHaveBeenCalledExactlyOnceWith(`/organizations/park/${resource}`, {
      method: "POST",
      body: JSON.stringify({ content: { name: { en: "New", fr: "Nouveau" } } }),
    });
  });

  test("only patches the name and uses the version the user edited", async () => {
    expect(await saveTrailItem({ organizationId: "park", section: "trails", item, names: { en: "Cedar Loop" } })).toEqual({ status: "submitted" });
    expect(mocks.backendApi).toHaveBeenCalledExactlyOnceWith("/organizations/park/trails/cedar-loop", {
      method: "PATCH",
      body: JSON.stringify({ expectedBaseRevisionId: "published-version", content: { name: { en: "Cedar Loop" } } }),
    });
  });

  test("submits deletion against the published version without calling any approval endpoint", async () => {
    expect(await deleteTrailItem("park", "activities", item)).toEqual({ status: "submitted" });
    expect(mocks.backendApi).toHaveBeenCalledExactlyOnceWith("/organizations/park/activities/cedar-loop", {
      method: "DELETE",
      body: JSON.stringify({ expectedBaseRevisionId: "published-version" }),
    });
  });

  test("surfaces draft conflicts and unexpected submission responses", async () => {
    mocks.backendApi.mockRejectedValueOnce(new BackendApiError("Draft exists", 409, undefined));
    expect(await deleteTrailItem("park", "statuses", item)).toEqual({ status: "conflict" });
    mocks.backendApi.mockResolvedValueOnce({});
    expect(await deleteTrailItem("park", "statuses", item)).toEqual({ status: "failed" });
  });

  test("distinguishes an expired session from missing permissions", async () => {
    mocks.backendApi
      .mockRejectedValueOnce(new BackendApiError("Unauthenticated", 401, undefined))
      .mockRejectedValueOnce(new BackendApiError("Forbidden", 403, undefined));

    expect(await deleteTrailItem("park", "statuses", item)).toEqual({ status: "unauthenticated" });
    expect(await deleteTrailItem("park", "statuses", item)).toEqual({ status: "forbidden" });
  });
});
