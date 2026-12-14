// @vitest-environment node
import { describe, expect, test, vi } from "vitest";
import { bootstrapOrganization, loadBootstrapData } from "../scripts/bootstrap-database.mjs";

async function fixture() {
  const data = await loadBootstrapData();
  const saved = [];
  const updates = new Map();
  const options = new Map();
  const auth = { api: {
    signUpEmail: vi.fn(async () => ({ user: { id: "owner" } })),
    signInEmail: vi.fn(async () => ({ user: { id: "owner" } })),
  } };
  const services = {
    createOrganization: vi.fn(async () => ({ status: "success", organizationId: "organization" })),
    changeTrailOption: vi.fn(async (_actor, change) => {
      const id = `option-${options.size}`;
      options.set(id, { id, en: change.en, fr: change.fr, type: change.type });
      return { status: "success", id };
    }),
    getTrailOptions: vi.fn(async (_actor, _tenant, type) => ({
      status: "success", options: [...options.values()].filter((option) => option.type === type),
    })),
    changeTrail: vi.fn(async (_actor, change) => {
      const id = `trail-${saved.length}`;
      saved.push({ ...change, id });
      return { status: "success", trailId: id };
    }),
    createTrailConditionUpdate: vi.fn(async (_actor, _tenant, ids, statusId, _operation, tagIds) => {
      updates.set(ids[0], [{ statusId, conditionTags: tagIds.map((id) => options.get(id)) }]);
      return { status: "success", count: 1 };
    }),
    getOrganizationView: vi.fn(async () => ({
      selected: { isOwner: true, name: data.organization.name, languages: data.organization.targetLanguages },
    })),
    getTrails: vi.fn(async () => ({ status: "success", trails: saved })),
    getTrailConditionUpdateData: vi.fn(async (_actor, _tenant, id) => ({ updates: updates.get(id) })),
  };
  return { data, auth, services, options };
}

describe("database bootstrap", () => {
  test("loads the bilingual dataset and validates its references", async () => {
    const data = await loadBootstrapData();
    expect(data.trails).toHaveLength(40);
    expect(data.conditions).toHaveLength(40);
    expect(data.statuses).toHaveLength(2);
    expect(data.tags).toHaveLength(7);
  });

  test("creates the owner and imports all data through services with conservative defaults", async () => {
    const { data, auth, services } = await fixture();
    const password = "test-password";
    expect(await bootstrapOrganization(data, password, auth, services)).toEqual({
      organizationId: "organization", ownerId: "owner", trailCount: 40,
    });
    expect(auth.api.signUpEmail).toHaveBeenCalledWith({
      body: { email: "ludovic.ldoucet.dev@gmail.com", password, name: "Ludovic" },
    });
    expect(services.changeTrailOption).toHaveBeenCalledTimes(9);
    expect(services.changeTrail).toHaveBeenCalledTimes(40);
    expect(services.createTrailConditionUpdate).toHaveBeenCalledTimes(40);
    expect(services.changeTrail.mock.calls.every(([, change]) =>
      !change.isPublic && !change.dogsAllowed && change.parentId === null)).toBe(true);
    const closed = services.createTrailConditionUpdate.mock.calls[17];
    expect(closed[3]).toBe("option-1");
    expect(closed[4]).toBe("replace");
    expect(closed[5]).toEqual(["option-8"]);
  });

  test("stops when a service rejects creation", async () => {
    const { data, auth, services } = await fixture();
    services.changeTrailOption.mockResolvedValueOnce({ status: "forbidden" });
    await expect(bootstrapOrganization(data, "test-password", auth, services))
      .rejects.toThrow("Creating status poor failed: forbidden");
    expect(services.changeTrail).not.toHaveBeenCalled();
  });

  test("reuses matching starter options and keeps unrelated starter options", async () => {
    const { data, auth, services, options } = await fixture();
    const matching = data.tags[0];
    options.set("starter-match", { id: "starter-match", ...matching.name, type: "condition" });
    options.set("starter-extra", { id: "starter-extra", en: "Other", fr: "Autre", type: "status" });
    await bootstrapOrganization(data, "test-password", auth, services);
    expect(services.changeTrailOption).toHaveBeenCalledTimes(8);
    expect(services.changeTrailOption.mock.calls.some(([, change]) =>
      change.type === "condition" && change.en === matching.name.en)).toBe(false);
    expect(services.createTrailConditionUpdate.mock.calls.some((call) => call[5].includes("starter-match"))).toBe(true);
  });

  test("rejects incorrect persisted condition data", async () => {
    const { data, auth, services } = await fixture();
    services.getTrailConditionUpdateData.mockResolvedValue({ updates: [] });
    await expect(bootstrapOrganization(data, "test-password", auth, services))
      .rejects.toThrow("Bootstrap condition verification failed");
  });

  test("rejects incorrect persisted option translations", async () => {
    const { data, auth, services } = await fixture();
    services.getTrailOptions.mockResolvedValue({ status: "success", options: [] });
    await expect(bootstrapOrganization(data, "test-password", auth, services))
      .rejects.toThrow("Bootstrap status option verification failed");
  });

  test("does not create an organization when owner sign-in fails", async () => {
    const { data, auth, services } = await fixture();
    auth.api.signInEmail.mockRejectedValue(new Error("Sign-in failed"));
    await expect(bootstrapOrganization(data, "test-password", auth, services)).rejects.toThrow("Sign-in failed");
    expect(services.createOrganization).not.toHaveBeenCalled();
  });
});
