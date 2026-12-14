import { describe, expect, test } from "vitest";
import { optionDatabaseFixture } from "../trails/helpers/trail-options.database";

describe.skipIf(!process.env.TEST_DATABASE_URL && !process.env.CI)("role assignment database policies", () => {
  const fixture = optionDatabaseFixture("trail_statuses", true);

  test("requires permission and protects owners and tenant boundaries at the database layer", async () => {
    const { db, tenant, customRole, asActor, status } = fixture;
    await db`insert into "user" (id, name, email) values ('target', 'Target', 'target@example.test')`;
    await db`insert into organization_memberships (tenant_id, user_id) values (${tenant}, 'target')`;
    const [ownerRole] = await db`select id from roles where tenant_id = ${tenant} and name = 'owner'`;
    const [name] = await db`insert into multilingual_texts (tenant_id, en) values (${tenant}, 'Second') returning id`;
    const [second] = await db`insert into roles (tenant_id, name_id) values (${tenant}, ${name.id}) returning id`;
    await expect(asActor("member", (tx) => tx`insert into user_roles (tenant_id, user_id, role_id) values (${tenant}, 'target', ${second.id})`)).rejects.toThrow();
    await db`update roles set roles_assign = 'any' where id = ${customRole}`;
    await asActor("member", (tx) => tx`insert into user_roles (tenant_id, user_id, role_id) values (${tenant}, 'target', ${second.id})`);
    expect(await asActor("member", (tx) => tx`update user_roles set role_id = ${customRole} where tenant_id = ${tenant} and user_id = 'target' returning role_id`)).toHaveLength(1);
    expect(await asActor("member", (tx) => tx`delete from user_roles where tenant_id = ${tenant} and user_id = 'owner' returning role_id`)).toHaveLength(0);
    expect(await asActor("member", (tx) => tx`update user_roles set role_id = ${second.id} where tenant_id = ${tenant} and user_id = 'owner' returning role_id`)).toHaveLength(0);
    await expect(asActor("member", (tx) => tx`update user_roles set role_id = ${ownerRole.id} where tenant_id = ${tenant} and user_id = 'target'`)).rejects.toThrow();
    await expect(asActor("member", (tx) => tx`insert into user_roles (tenant_id, user_id, role_id) values (${tenant}, 'target', ${status})`)).rejects.toThrow();
    expect(await asActor("outsider", (tx) => tx`delete from user_roles where tenant_id = ${tenant} and user_id = 'target' returning role_id`)).toHaveLength(0);
    expect(await asActor("member", (tx) => tx`update user_roles set role_id = ${second.id} where tenant_id = ${tenant} and user_id = 'member' returning role_id`)).toHaveLength(1);
    expect(await asActor("member", (tx) => tx`delete from user_roles where tenant_id = ${tenant} and user_id = 'target' returning role_id`)).toHaveLength(0);
  });

  test("assignment permissions are stored as scoped text levels", async () => {
    const { db, tenant, customRole } = fixture;
    const [column] = await db`select data_type from information_schema.columns
      where table_schema = current_schema() and table_name = 'roles' and column_name = 'roles_assign'`;
    expect(column.data_type).toBe("text");
    const [before] = await db`select roles_assign from roles where id = ${customRole}`;
    expect(before.roles_assign).toBe("none");
    await db`update roles set roles_assign = 'any' where id = ${customRole}`;
    const [owner] = await db`select roles_assign from roles where tenant_id = ${tenant} and name = 'owner'`;
    const [custom] = await db`select roles_assign from roles where id = ${customRole}`;
    expect(owner.roles_assign).toBe("any");
    expect(custom.roles_assign).toBe("any");
    const [allowed] = await fixture.asActor("owner", (tx) => tx`select organization_can(${tenant}, 'roles_assign') as allowed`);
    expect(allowed.allowed).toBe(true);
  });
});
