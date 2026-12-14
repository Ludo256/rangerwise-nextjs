import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import { optionIntegrationFixture } from "./helpers/trail-options.integration";
import { getMocks } from "./helpers/option-action-mocks";
import { changeTrail } from "@/src/services/trails/trails";
import { changeUsage, changeUsageAssignment, getUsageData } from "@/src/services/trails/trail-usages";
import * as usageCollection from "@/app/api/trails/usages/route";
import * as usageItem from "@/app/api/trails/usages/[id]/route";
import * as usageAssignments from "@/app/api/trails/[id]/usages/route";
import { updateUsage } from "@/app/actions/trails/usages";
import { changeCustomRole } from "@/src/services/roles";
import { getOrganizationView } from "@/src/services/organizations";
import { permissionKeys, type Permissions } from "@/src/lib/role-permissions";

describe.skipIf(!process.env.TEST_DATABASE_URL && !process.env.CI)("trail usage services", () => {
  const fixture = optionIntegrationFixture("status");
  const mocks = getMocks();
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0L1 1"/></svg>';

  test("manages options and assignments with permission and translation checks", async () => {
    await fixture.db`update organizations set target_languages = ARRAY['en', 'fr'] where id = ${fixture.tenantId}`;
    const option = { kind: "save" as const, tenantId: fixture.tenantId, id: null, en: "Hiking", fr: "Randonnée", icon: svg, removeIcon: false };
    expect(await changeUsage("member", option)).toEqual({ status: "forbidden" });
    expect(await changeUsage("owner", { ...option, fr: "" })).toEqual({ status: "invalid" });
    expect(await changeUsage("owner", { ...option, icon: "<svg><script/></svg>" })).toEqual({ status: "invalid" });
    expect(await changeUsage("owner", option)).toMatchObject({ status: "success" });
    const list = await getUsageData("owner", fixture.tenantId, "options");
    if (list.status !== "success") throw new Error("Usage list unavailable");
    expect(list.usages).toHaveLength(1);
    expect(list.usages[0]).toMatchObject({ en: "Hiking", fr: "Randonnée", iconSvg: svg });
    const usageId = list.usages[0].id;
    expect(await changeUsage("owner", { ...option, id: usageId, icon: null, en: "Walking" })).toEqual({ status: "success" });
    expect((await fixture.db`select icon_svg from trail_usages where id = ${usageId}`)[0].icon_svg).toBe(svg);

    const trail = await changeTrail("owner", { kind: "save", tenantId: fixture.tenantId, id: null, parentId: null,
      en: "Trail", fr: "Sentier", difficulty: "easy", dogsAllowed: false, isPublic: false });
    if (!trail.trailId) throw new Error("Trail not created");
    const assignment = { tenantId: fixture.tenantId, trailId: trail.trailId, usageId, kind: "add" as const, en: "", fr: "" };
    expect(await changeUsageAssignment("member", assignment)).toEqual({ status: "forbidden" });
    expect(await changeUsageAssignment("owner", { ...assignment, usageId: randomUUID() })).toEqual({ status: "conflict" });
    expect(await changeUsageAssignment("owner", { ...assignment, en: "No snow" })).toEqual({ status: "invalid" });
    expect(await changeUsageAssignment("owner", assignment)).toEqual({ status: "success" });
    expect(await changeUsageAssignment("owner", { ...assignment, kind: "save", en: "No snow", fr: "Sans neige" })).toEqual({ status: "success" });
    expect(await changeUsageAssignment("owner", assignment)).toEqual({ status: "conflict" });
    const data = await getUsageData("owner", fixture.tenantId, "trails");
    if (data.status !== "success") throw new Error("Assignment list unavailable");
    expect(data.assignments).toEqual([{ trailId: trail.trailId, usageId, commentEn: "No snow", commentFr: "Sans neige" }]);
    expect(await changeUsage("owner", { kind: "delete", tenantId: fixture.tenantId, id: usageId })).toEqual({ status: "conflict" });
    expect(await changeUsageAssignment("owner", { ...assignment, kind: "remove" })).toEqual({ status: "success" });
    expect(await changeUsage("owner", { kind: "delete", tenantId: fixture.tenantId, id: usageId })).toEqual({ status: "success" });
  });

  test("exposes authenticated option and assignment routes", async () => {
    const request = (url: string, method: string, body?: object) => new Request(url, {
      method, ...(body ? { headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}),
    });
    const collectionUrl = `http://localhost/api/trails/usages?tenantId=${fixture.tenantId}`;
    mocks.getSession.mockResolvedValue(null);
    expect((await usageCollection.GET(request(collectionUrl, "GET"))).status).toBe(401);
    mocks.getSession.mockResolvedValue({ user: { id: "member" } });
    expect((await usageCollection.GET(request(collectionUrl, "GET"))).status).toBe(403);
    mocks.getSession.mockResolvedValue({ user: { id: "owner" } });
    const created = await usageCollection.POST(request(collectionUrl, "POST", { tenantId: fixture.tenantId, en: "Skiing", fr: "Ski", iconSvg: svg }));
    expect(created.status).toBe(201);
    const { id } = await created.json();
    const usageContext = { params: Promise.resolve({ id }) };
    expect((await usageItem.GET(request(collectionUrl, "GET"), usageContext)).status).toBe(200);
    expect((await usageItem.PUT(request(collectionUrl, "PUT", { tenantId: fixture.tenantId, en: "Ski", fr: "Ski", iconSvg: "<script/>" }), usageContext)).status).toBe(400);

    const trail = await changeTrail("owner", { kind: "save", tenantId: fixture.tenantId, id: null, parentId: null,
      en: "Other", fr: "Autre", difficulty: "easy", dogsAllowed: false, isPublic: false });
    if (!trail.trailId) throw new Error("Trail not created");
    const trailContext = { params: Promise.resolve({ id: trail.trailId }) };
    const url = `http://localhost/api/trails/${trail.trailId}/usages?tenantId=${fixture.tenantId}&usageId=${id}`;
    const body = { tenantId: fixture.tenantId, usageId: id, en: "Snow", fr: "Neige" };
    expect((await usageAssignments.POST(request(url, "POST", body), trailContext)).status).toBe(201);
    expect((await usageAssignments.POST(request(url, "POST", body), trailContext)).status).toBe(409);
    const read = await usageAssignments.GET(request(url, "GET"), trailContext);
    expect((await read.json()).assignments).toMatchObject([{ usageId: id, commentEn: "Snow", usage: { en: "Skiing" } }]);
    expect((await usageItem.DELETE(request(collectionUrl, "DELETE"), usageContext)).status).toBe(409);
    expect((await usageAssignments.PUT(request(url, "PUT", { ...body, en: "Ice", fr: "Glace" }), trailContext)).status).toBe(200);
    expect((await usageAssignments.DELETE(request(url, "DELETE"), trailContext)).status).toBe(200);
    expect((await usageItem.DELETE(request(collectionUrl, "DELETE"), usageContext)).status).toBe(200);
  });

  test("accepts SVG uploads and permits usage managers without trail permissions", async () => {
    await fixture.db`update roles set trail_usages_create = 'any', trail_usages_update = 'any',
      trail_usages_delete = 'any' where id = ${fixture.customRoleId}`;
    mocks.requireSession.mockResolvedValue({ user: { id: "member" } });
    const form = (filename: string, type: string, content: string) => {
      const data = new FormData();
      data.set("kind", "save");
      data.set("tenantId", fixture.tenantId);
      data.set("id", "");
      data.set("en", "Cycling");
      data.set("fr", "Vélo");
      data.set("icon", new File([content], filename, { type }));
      return data;
    };
    expect(await updateUsage({ status: "idle" }, form("icon.svg", "image/svg+xml", svg))).toMatchObject({ status: "success" });
    expect(await updateUsage({ status: "idle" }, form("icon.png", "image/png", svg))).toEqual({ status: "invalid" });
    expect(await updateUsage({ status: "idle" }, form("icon.svg", "image/svg+xml", '<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>'))).toEqual({ status: "invalid" });
    const options = await getUsageData("member", fixture.tenantId, "options");
    expect(options.status).toBe("success");
    const view = await getOrganizationView("member", fixture.tenantId);
    expect(view.selected?.permissions.trail_usages_read).toBe("any");
    expect(await getUsageData("member", fixture.tenantId, "trails")).toEqual({ status: "forbidden" });
  });

  test("allows configuring usage permissions on a custom role", async () => {
    const permissions = Object.fromEntries(permissionKeys.map((key) => [key, "none"])) as Permissions;
    permissions.trail_usages_create = "any";
    permissions.trail_usages_read = "any";
    expect(await changeCustomRole("owner", {
      kind: "save", tenantId: fixture.tenantId, id: fixture.customRoleId,
      en: "Staff", fr: "Personnel", permissions,
    })).toEqual({ status: "success" });
    const [role] = await fixture.db`select trail_usages_create, trail_usages_read from roles where id = ${fixture.customRoleId}`;
    expect(role).toMatchObject({ trail_usages_create: "any", trail_usages_read: "any" });
  });
});
