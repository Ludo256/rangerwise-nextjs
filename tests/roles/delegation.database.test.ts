import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { describe, expect, test } from "vitest";
import { permissionKeys } from "@/src/lib/role-permissions";
import { optionDatabaseFixture } from "../trails/helpers/trail-options.database";

describe.skipIf(!process.env.TEST_DATABASE_URL && !process.env.CI)("permission delegation database policies", () => {
  const fixture = optionDatabaseFixture("trail_statuses", true);

  test("rejects every permission the actor lacks and allows held permissions", async () => {
    const { db, tenant, customRole, asActor } = fixture;
    await db`update roles set roles_create = 'any', roles_update = 'any', roles_delete = 'any',
      trails_create = 'any' where id = ${customRole}`;
    for (const key of permissionKeys) {
      const [result] = await asActor("member", (tx) => tx`
        select organization_can_grant_permissions(${tenant}, jsonb_build_object(${key}::text, 'any')) as allowed`);
      expect(result.allowed, key).toBe(
        ["roles_create", "roles_update", "roles_delete", "roles_read", "trails_create", "trails_read"].includes(key),
      );
      const [owner] = await asActor("owner", (tx) => tx`
        select organization_can_grant_permissions(${tenant}, jsonb_build_object(${key}::text, 'any')) as allowed`);
      expect(owner.allowed, key).toBe(true);
    }
    const [unknown] = await asActor("owner", (tx) => tx`
      select organization_can_grant_permissions(${tenant}, '{"not_a_permission": true}'::jsonb) as allowed`);
    expect(unknown.allowed).toBe(false);
    const [outsider] = await asActor("outsider", (tx) => tx`
      select organization_can_grant_permissions(${tenant}, '{}'::jsonb) as allowed`);
    expect(outsider.allowed).toBe(false);
    const [effectiveRead] = await asActor("member", (tx) => tx`
      select organization_can(${tenant}, 'trails_read') as allowed,
        organization_can(${tenant}, 'trail_statuses_read') as other_allowed`);
    expect(effectiveRead).toEqual({ allowed: true, other_allowed: false });
    await expect(asActor("member", (tx) => tx`
      update roles set trails_delete = 'any' where id = ${customRole}`)).rejects.toThrow();
    const [name] = await db`insert into multilingual_texts (tenant_id, en) values (${tenant}, 'Elevated') returning id`;
    await expect(asActor("member", (tx) => tx`
      insert into roles (tenant_id, name_id, trails_delete) values (${tenant}, ${name.id}, 'any')`)).rejects.toThrow();
    await asActor("owner", (tx) => tx`
      insert into roles (tenant_id, name_id, trails_delete) values (${tenant}, ${name.id}, 'any')`);
  });

  test("protects direct role assignments and invitations", async () => {
    const { db, tenant, customRole, asActor } = fixture;
    await db`insert into "user" (id, name, email) values ('target', 'Target', 'target@example.test')`;
    await db`insert into organization_memberships (tenant_id, user_id) values (${tenant}, 'target')`;
    await db`update roles set roles_assign = 'any', organization_members_create = 'any',
      trails_create = 'none' where id = ${customRole}`;
    const [name] = await db`insert into multilingual_texts (tenant_id, en) values (${tenant}, 'Elevated') returning id`;
    const [role] = await db`insert into roles (tenant_id, name_id, trails_create) values (${tenant}, ${name.id}, 'any') returning id`;
    const assign = () => asActor("member", (tx) => tx`insert into user_roles (tenant_id, user_id, role_id) values (${tenant}, 'target', ${role.id})`);
    const invite = () => asActor("member", (tx) => tx`insert into invitations
      (tenant_id, email, role_id, token_hash, invited_by, expires_at)
      values (${tenant}, 'new@example.test', ${role.id}, ${randomUUID()}, 'member', now() + interval '1 day')`);
    await expect(assign()).rejects.toThrow();
    await expect(invite()).rejects.toThrow();
    await db`update roles set trails_create = 'any' where id = ${customRole}`;
    await assign();
    await invite();
    await asActor("member", (tx) => tx`update user_roles set role_id = ${customRole} where tenant_id = ${tenant} and user_id = 'target'`);
    await db`update roles set trails_create = 'none' where id = ${customRole}`;
    await expect(asActor("member", (tx) => tx`
      update user_roles set role_id = ${role.id} where tenant_id = ${tenant} and user_id = 'target'`)).rejects.toThrow();
  });

  test("limits targeted assignment checks to authorized members and the current tenant", async () => {
    const { db, tenant, customRole, asActor } = fixture;
    await db`update roles set roles_assign = 'any' where id = ${customRole}`;
    expect(await asActor("member", (tx) => tx`select * from roles where tenant_id = ${tenant}`)).toHaveLength(0);
    expect(await asActor("member", (tx) => tx`select * from organization_assignable_role(${tenant}, ${customRole})`))
      .toEqual([{ name: null, allowed: true }]);
    expect(await asActor("member", (tx) => tx`select * from organization_assignment_target(${tenant}, 'owner')`))
      .toMatchObject([{ role: "owner" }]);
    expect(await asActor("outsider", (tx) => tx`select * from organization_assignable_role(${tenant}, ${customRole})`)).toHaveLength(0);
    expect(await asActor("outsider", (tx) => tx`select * from organization_assignment_target(${tenant}, 'owner')`)).toHaveLength(0);
    expect(await asActor("member", (tx) => tx`select * from organization_assignable_role(${randomUUID()}, ${customRole})`)).toHaveLength(0);
    expect(await asActor("member", (tx) => tx`select * from organization_assignment_target(${randomUUID()}, 'owner')`)).toHaveLength(0);
  });

  test("upgrades existing assignment policies without resetting data", async () => {
    const { db, tenant, customRole, asActor } = fixture;
    const upgrade = await readFile("scripts/upgrade-role-assignment-access.sql", "utf8");
    await db.unsafe(upgrade).simple();
    await db.unsafe(upgrade).simple();
    await db`insert into "user" (id, name, email) values ('upgrade-target', 'Upgrade target', 'upgrade-target@example.test')`;
    await db`insert into organization_memberships (tenant_id, user_id) values (${tenant}, 'upgrade-target')`;
    await db`update roles set roles_assign = 'any', organization_members_create = 'any' where id = ${customRole}`;
    expect(await asActor("member", (tx) => tx`select * from organization_assignable_role(${tenant}, ${customRole})`))
      .toEqual([{ name: null, allowed: true }]);
    await asActor("member", (tx) => tx`insert into user_roles (tenant_id, user_id, role_id)
      values (${tenant}, 'upgrade-target', ${customRole})`);
    await asActor("member", (tx) => tx`insert into invitations
      (tenant_id, email, role_id, token_hash, invited_by, expires_at)
      values (${tenant}, 'upgrade@example.test', ${customRole}, ${randomUUID()}, 'member', now() + interval '1 day')`);
    expect(await db`select role_id from user_roles where tenant_id = ${tenant} and user_id = 'upgrade-target'`)
      .toEqual([{ role_id: customRole }]);
  });
});
