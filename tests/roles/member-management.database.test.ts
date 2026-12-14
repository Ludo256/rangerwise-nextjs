import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import { permissionKeys } from "@/src/lib/role-permissions";
import { optionDatabaseFixture } from "../trails/helpers/trail-options.database";

describe.skipIf(!process.env.TEST_DATABASE_URL && !process.env.CI)("member and role management database policies", () => {
  const fixture = optionDatabaseFixture("trail_statuses", true);

  test("enforces management permissions, role assignment checks and owner protection", async () => {
    const { db, tenant, customRole, asActor } = fixture;
    await db`insert into "user" (id, name, email) values ('target', 'Target', 'target@example.test')`;
    await db`insert into organization_memberships (tenant_id, user_id) values (${tenant}, 'target')`;
    const [ownerRole] = await db`select id from roles where tenant_id = ${tenant} and name = 'owner'`;
    await expect(asActor("owner", (tx) => tx`
      update user_roles set user_id = 'target'
      where tenant_id = ${tenant} and user_id = 'owner' returning user_id`)).rejects.toThrow();
    await expect(asActor("owner", (tx) => tx`
      update user_roles set role_id = ${customRole}
      where tenant_id = ${tenant} and user_id = 'owner' returning role_id`)).rejects.toThrow();
    await expect(asActor("owner", (tx) => tx`
      delete from user_roles where tenant_id = ${tenant} and user_id = 'owner' returning user_id`)).rejects.toThrow();
    const invite = (role: string | null) => asActor("member", (tx) => tx`insert into invitations
      (tenant_id, email, role_id, token_hash, invited_by, expires_at)
      values (${tenant}, 'new@example.test', ${role}, ${randomUUID()}, 'member', now() + interval '1 day')`);
    await expect(invite(null)).rejects.toThrow();
    expect(await asActor("member", (tx) => tx`delete from organization_memberships where tenant_id = ${tenant} and user_id = 'target' returning user_id`)).toHaveLength(0);
    await db`update roles set organization_members_create = 'any', organization_members_delete = 'any' where id = ${customRole}`;
    await invite(null);
    await expect(invite(customRole)).rejects.toThrow();
    expect(await asActor("member", (tx) => tx`delete from organization_memberships where tenant_id = ${tenant} and user_id = 'owner' returning user_id`)).toHaveLength(0);
    expect(await asActor("member", (tx) => tx`delete from organization_memberships where tenant_id = ${tenant} and user_id = 'target' returning user_id`)).toHaveLength(1);
    await db`update roles set roles_assign = 'any' where id = ${customRole}`;
    await invite(customRole);
    await expect(invite(ownerRole.id)).rejects.toThrow();
    expect(await asActor("member", (tx) => tx`update roles set trails_create = 'any' where id = ${customRole} returning id`)).toHaveLength(0);
    await db`update roles set roles_create = 'any', roles_update = 'any', roles_delete = 'any' where id = ${customRole}`;
    await expect(asActor("member", (tx) => tx`update roles set trails_create = 'any' where id = ${customRole} returning id`)).rejects.toThrow();
    expect(await asActor("member", (tx) => tx`update roles set trails_create = 'none' where id = ${ownerRole.id} returning id`)).toHaveLength(0);
    expect(await asActor("outsider", (tx) => tx`delete from roles where id = ${customRole} returning id`)).toHaveLength(0);
  });

  test("new role permission fields default to none while the owner has full scope", async () => {
    const { db, tenant, customRole } = fixture;
    const [owner] = await db`select to_jsonb(r) as fields from roles r where tenant_id = ${tenant} and name = 'owner'`;
    const [custom] = await db`select to_jsonb(r) as fields from roles r where id = ${customRole}`;
    for (const key of permissionKeys) {
      expect(owner.fields[key], key).toBe("any");
      expect(custom.fields[key], key).toBe("none");
    }
  });
});
