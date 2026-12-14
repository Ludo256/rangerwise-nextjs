import { beforeAll, describe, expect, test } from "vitest";
import { optionDatabaseFixture } from "./helpers/trail-options.database";

describe.skipIf(!process.env.TEST_DATABASE_URL && !process.env.CI)("trail usage database policies", () => {
  const fixture = optionDatabaseFixture("trail_statuses");
  let trailId: string;
  let usageId: string;
  beforeAll(async () => {
    const [trail] = await fixture.db`insert into trails (tenant_id, name_id, difficulty, dogs_allowed, is_public)
      values (${fixture.tenant}, ${fixture.statusName}, 'easy', false, false) returning id`;
    trailId = trail.id;
    const [usage] = await fixture.db`insert into trail_usages (tenant_id, en) values (${fixture.tenant}, 'Hiking') returning id`;
    usageId = usage.id;
  });

  test("enforces option and assignment permissions and tenant boundaries", async () => {
    expect(await fixture.asActor("member", (tx) => tx`select id from trail_usages where id = ${usageId}`)).toHaveLength(0);
    await fixture.db`update roles set trails_update = 'any' where id = ${fixture.customRole}`;
    expect(await fixture.asActor("member", (tx) => tx`select id from trail_usages where id = ${usageId}`)).toHaveLength(1);
    await fixture.asActor("member", (tx) => tx`insert into trail_usage_assignments (tenant_id, trail_id, usage_id, comment_en)
      values (${fixture.tenant}, ${trailId}, ${usageId}, 'No snow')`);
    const [foreign] = await fixture.db`insert into trail_usages (tenant_id, en) values
      ((select id from organizations where id <> ${fixture.tenant} limit 1), 'Foreign') returning id`;
    await expect(fixture.asActor("owner", (tx) => tx`insert into trail_usage_assignments (tenant_id, trail_id, usage_id)
      values (${fixture.tenant}, ${trailId}, ${foreign.id})`)).rejects.toMatchObject({ code: "23503" });
    await expect(fixture.asActor("member", (tx) => tx`insert into trail_usages (tenant_id, en) values (${fixture.tenant}, 'Skiing')`))
      .rejects.toMatchObject({ code: "42501" });
    await expect(fixture.asActor("owner", (tx) => tx`delete from trail_usages where id = ${usageId}`))
      .rejects.toMatchObject({ code: "23001" });
    expect(await fixture.asActor("outsider", (tx) => tx`select id from trail_usage_assignments`)).toHaveLength(0);
    expect(await fixture.asActor("outsider", (tx) => tx`select id from organization_dashboard_info(${fixture.tenant}::uuid)`)).toHaveLength(0);
  });

  test("prevents assignment edits on archived trails and records changes", async () => {
    const events = await fixture.db`select operation from data_audit_events where entity_type = 'trail_usage_assignments'`;
    expect(events.map((event) => event.operation)).toContain("create");
    await fixture.db`update trails set archived_at = now() where id = ${trailId}`;
    expect(await fixture.asActor("member", (tx) => tx`delete from trail_usage_assignments where trail_id = ${trailId} returning id`)).toHaveLength(0);
  });
});
