import { afterEach, describe, expect, test, vi } from "vitest";
import { getMocks } from "../trails/helpers/option-action-mocks";
import { optionIntegrationFixture } from "../trails/helpers/trail-options.integration";
import { updateCustomRole, updateOrganization } from "@/app/actions/organizations";
import { permissionKeys } from "@/src/lib/role-permissions";
import { setRolePermissions } from "./role-permissions-form";

afterEach(() => vi.unstubAllEnvs());

describe.skipIf(!process.env.TEST_DATABASE_URL && !process.env.CI)("permission delegation", () => {
  const mocks = getMocks();
  const fixture = optionIntegrationFixture("status", true);

  test("role creation and editing require every requested permission, including administrative permissions", async () => {
    const { db, tenantId, customRoleId } = fixture;
    await db`update roles set roles_create = 'any', roles_update = 'any', roles_delete = 'any',
      trails_create = 'any' where id = ${customRoleId}`;
    mocks.requireSession.mockResolvedValue({ user: { id: "member" } });
    const form = new FormData();
    form.set("kind", "roleSave"); form.set("tenantId", tenantId);
    form.set("en", "Delegated"); form.set("fr", "Délégué");
    setRolePermissions(form, { trails_create: "any", trails_delete: "any" });
    expect(await updateCustomRole({ status: "idle" }, form)).toEqual({ status: "forbidden" });
    expect(await db`select id from multilingual_texts where en = 'Delegated'`).toHaveLength(0);
    setRolePermissions(form, { trails_create: "any" });
    expect(await updateCustomRole({ status: "idle" }, form)).toEqual({ status: "success" });
    const [role] = await db`select r.id, r.name_id from roles r join multilingual_texts n on n.id = r.name_id where n.en = 'Delegated'`;
    form.set("id", role.id);
    for (const key of permissionKeys.filter((key) => key !== "trails_create")) {
      form.set("en", "Delegated");
      setRolePermissions(form, { trails_create: "any", [key]: "any" });
      expect(await updateCustomRole({ status: "idle" }, form), key).toEqual(
        ["trails_read", "roles_read", "roles_create", "roles_update", "roles_delete"].includes(key)
          ? { status: "success" } : { status: "forbidden" },
      );
    }
    const [name] = await db`select en from multilingual_texts where id = ${role.name_id}`;
    expect(name.en).toBe("Delegated");
    mocks.requireSession.mockResolvedValue({ user: { id: "owner" } });
    for (const key of permissionKeys) form.set(key, "any");
    expect(await updateCustomRole({ status: "idle" }, form)).toEqual({ status: "success" });
  });

  test("assignments and invitations reject roles beyond the actor's permissions", async () => {
    vi.stubEnv("BETTER_AUTH_URL", "https://example.test");
    const { db, tenantId, customRoleId } = fixture;
    await db`insert into "user" (id, name, email) values ('target', 'Target', 'target@example.test')`;
    await db`insert into organization_memberships (tenant_id, user_id) values (${tenantId}, 'target')`;
    await db`update roles set roles_assign = 'any', organization_members_create = 'any',
      trails_create = 'any' where id = ${customRoleId}`;
    const [name] = await db`insert into multilingual_texts (tenant_id, en) values (${tenantId}, 'Elevated') returning id`;
    const [role] = await db`insert into roles (tenant_id, name_id, trails_create, trails_delete)
      values (${tenantId}, ${name.id}, 'any', 'any') returning id`;
    const form = new FormData();
    form.set("tenantId", tenantId); form.set("roleId", role.id); form.set("kind", "role"); form.set("userId", "target");
    mocks.requireSession.mockResolvedValue({ user: { id: "member" } });
    expect(await updateOrganization({ status: "idle" }, form)).toEqual({ status: "forbidden" });
    form.set("kind", "invite"); form.set("email", "new@example.test");
    expect(await updateOrganization({ status: "idle" }, form)).toEqual({ status: "forbidden" });
    expect(await db`select id from invitations where tenant_id = ${tenantId}`).toHaveLength(0);
    await db`update roles set trails_delete = 'any' where id = ${customRoleId}`;
    expect(await updateOrganization({ status: "idle" }, form)).toMatchObject({ status: "success" });
    form.set("kind", "role");
    expect(await updateOrganization({ status: "idle" }, form)).toEqual({ status: "success" });
    form.set("roleId", "");
    expect(await updateOrganization({ status: "idle" }, form)).toEqual({ status: "success" });
    await db`update roles set trails_delete = 'none' where id = ${customRoleId}`;
    form.set("roleId", role.id);
    expect(await updateOrganization({ status: "idle" }, form)).toEqual({ status: "forbidden" });
    form.set("roleId", "");
    expect(await updateOrganization({ status: "idle" }, form)).toEqual({ status: "success" });
    expect(await db`select role_id from user_roles where tenant_id = ${tenantId} and user_id = 'target'`).toHaveLength(0);
  });
});
