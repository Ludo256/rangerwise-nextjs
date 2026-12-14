import { PgDialect } from "drizzle-orm/pg-core";
import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getDb: vi.fn() }));
vi.mock("@/src/db", () => ({ getDb: mocks.getDb }));

import { createOrganization } from "@/src/services/organizations";
import { isSafeSvgIcon } from "@/src/lib/svg-icon";

beforeEach(() => vi.resetAllMocks());

describe("create organization", () => {
  test("returns the same ID passed to the creation transaction", async () => {
    const execute = vi.fn().mockResolvedValue([])
      .mockResolvedValueOnce([]).mockResolvedValueOnce([]).mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: "created" }])
      .mockResolvedValueOnce([{ id: "admin-name" }, { id: "staff-name" }])
      .mockResolvedValueOnce([{ id: "admin-role" }]).mockResolvedValueOnce([{ id: "staff-role" }])
      .mockResolvedValueOnce(Array(3).fill({ id: "name" }))
      .mockResolvedValueOnce(Array(3).fill({ id: "status" }))
      .mockResolvedValueOnce(Array(10).fill({ id: "name" }))
      .mockResolvedValueOnce(Array(10).fill({ id: "tag" }))
      .mockResolvedValueOnce(Array(6).fill({ id: "usage" }));
    mocks.getDb.mockReturnValue({ transaction: (run: (tx: { execute: typeof execute }) => unknown) => run({ execute }) });
    const result = await createOrganization("owner", " Mountain ", ["fr"]);
    expect(result.status).toBe("success");
    if (result.status !== "success") throw new Error("Expected successful creation");
    const query = new PgDialect().sqlToQuery(execute.mock.calls[1][0]);
    expect(query.params).toEqual([result.organizationId, "Mountain"]);
    const update = new PgDialect().sqlToQuery(execute.mock.calls[3][0]);
    expect(update.params).toEqual(["fr", result.organizationId]);
    const usages = new PgDialect().sqlToQuery(execute.mock.calls[11][0]).params;
    expect(usages).toHaveLength(24);
    for (let index = 0; index < usages.length; index += 4) {
      expect(usages[index]).toBe(result.organizationId);
      expect(usages[index + 1]).toBeTruthy();
      expect(usages[index + 2]).toBeTruthy();
      expect(isSafeSvgIcon(usages[index + 3] as string)).toBe(true);
    }
    expect(execute).toHaveBeenCalledTimes(12);
  });

  test("rejects invalid names without accessing the database", async () => {
    expect(await createOrganization("owner", " ", ["en"])).toEqual({ status: "invalid" });
    expect(await createOrganization("owner", "x".repeat(121), ["en"])).toEqual({ status: "invalid" });
    expect(mocks.getDb).not.toHaveBeenCalled();
  });

  test.each([{ languages: [] }, { languages: ["es"] }, { languages: ["en", "en"] }])("rejects invalid language choices $languages", async ({ languages }) => {
    expect(await createOrganization("owner", "Mountain", languages)).toEqual({ status: "invalidLanguages" });
    expect(mocks.getDb).not.toHaveBeenCalled();
  });

  test("fails if the language update does not affect the new organization", async () => {
    const execute = vi.fn().mockResolvedValue([]);
    mocks.getDb.mockReturnValue({ transaction: (run: (tx: { execute: typeof execute }) => unknown) => run({ execute }) });
    await expect(createOrganization("owner", "Mountain", ["en"])).rejects.toThrow("languages could not be saved");
  });
});
