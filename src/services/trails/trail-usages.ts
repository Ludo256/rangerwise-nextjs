import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/src/db";
import { isForeignKeyViolation } from "@/src/lib/database-errors";
import { isSafeSvgIcon } from "@/src/lib/svg-icon";
import { isLocale, type Locale } from "@/src/lib/translations";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type UsageState = { status: "idle" | "success" | "invalid" | "forbidden" | "conflict" | "error"; id?: string };
export type Usage = { id: string; en: string | null; fr: string | null; iconSvg: string | null };
export type UsageAssignment = { trailId: string; usageId: string; commentEn: string | null; commentFr: string | null };

export async function getUsageData(actorId: string, tenantId: string, purpose: "options" | "trails") {
  if (!uuid.test(tenantId)) return { status: "forbidden" as const };
  return getDb().transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.user_id', ${actorId}, true), set_config('app.tenant_id', ${tenantId}, true)`);
    const permission = purpose === "options" ? "trail_usages_read" : "trails_read";
    const [access] = await tx.execute<{ allowed: boolean }>(sql`select organization_can(${tenantId}::uuid, ${permission}) as allowed`);
    if (!access?.allowed) return { status: "forbidden" as const };
    const usages = await tx.execute<Usage>(sql`
      select id, en, fr, icon_svg as "iconSvg" from trail_usages
      where tenant_id = ${tenantId} order by lower(coalesce(en, fr)), id`);
    const assignments = purpose === "trails" ? await tx.execute<UsageAssignment>(sql`
      select trail_id as "trailId", usage_id as "usageId", comment_en as "commentEn", comment_fr as "commentFr"
      from trail_usage_assignments where tenant_id = ${tenantId}`) : [];
    return { status: "success" as const, usages: [...usages], assignments: [...assignments] };
  });
}

type UsageChange =
  | { kind: "save"; tenantId: string; id: string | null; en: string; fr: string; icon: string | null; removeIcon: boolean }
  | { kind: "delete"; tenantId: string; id: string };

export async function changeUsage(actorId: string, change: UsageChange): Promise<UsageState> {
  if (!uuid.test(change.tenantId) || (change.id !== null && !uuid.test(change.id))) return { status: "invalid" };
  if (change.kind === "save" && (change.en.length > 120 || change.fr.length > 120 ||
      change.en.includes("\0") || change.fr.includes("\0") || (change.icon !== null && !isSafeSvgIcon(change.icon)))) return { status: "invalid" };
  try {
    return await getDb().transaction(async (tx) => {
      await tx.execute(sql`select set_config('app.user_id', ${actorId}, true), set_config('app.tenant_id', ${change.tenantId}, true)`);
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${change.tenantId}, 0))`);
      const permission = `trail_usages_${change.kind === "delete" ? "delete" : change.id ? "update" : "create"}`;
      const [actor] = await tx.execute<{ allowed: boolean; target_languages: string[] }>(sql`
        select organization_can(m.tenant_id, ${permission}) as allowed,
          organization_target_languages(m.tenant_id) as target_languages from organization_memberships m
        where m.tenant_id = ${change.tenantId} and m.user_id = ${actorId}`);
      if (!actor?.allowed) return { status: "forbidden" };
      if (!actor.target_languages.every(isLocale)) throw new Error("Organization languages are invalid.");
      if (change.kind === "delete") {
        const rows = await tx.execute(sql`delete from trail_usages where tenant_id = ${change.tenantId} and id = ${change.id} returning id`);
        return { status: rows.length ? "success" : "conflict" };
      }
      const names: Record<Locale, string> = { en: change.en.trim(), fr: change.fr.trim() };
      if (actor.target_languages.some((language) => !names[language])) return { status: "invalid" };
      if (change.id) {
        const rows = await tx.execute(sql`update trail_usages set en = ${names.en || null}, fr = ${names.fr || null},
          icon_svg = case when ${change.removeIcon} then null when ${change.icon}::text is not null then ${change.icon} else icon_svg end
          where tenant_id = ${change.tenantId} and id = ${change.id} returning id`);
        return { status: rows.length ? "success" : "conflict" };
      }
      const [created] = await tx.execute<{ id: string }>(sql`insert into trail_usages (tenant_id, en, fr, icon_svg) values (${change.tenantId}, ${names.en || null}, ${names.fr || null}, ${change.icon}) returning id`);
      if (!created) throw new Error("Trail usage could not be created.");
      return { status: "success", id: created.id };
    });
  } catch (error) {
    if (change.kind === "delete" && isForeignKeyViolation(error)) return { status: "conflict" };
    throw error;
  }
}

export async function changeUsageAssignment(actorId: string, change: {
  tenantId: string; trailId: string; usageId: string; kind: "add" | "save" | "remove"; en: string; fr: string;
}): Promise<UsageState> {
  if (![change.tenantId, change.trailId, change.usageId].every((id) => uuid.test(id)) ||
      [change.en, change.fr].some((value) => value.length > 2000 || value.includes("\0"))) return { status: "invalid" };
  return getDb().transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.user_id', ${actorId}, true), set_config('app.tenant_id', ${change.tenantId}, true)`);
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${change.tenantId}, 0))`);
    const [actor] = await tx.execute<{ allowed: boolean; target_languages: string[] }>(sql`
      select organization_can(m.tenant_id, 'trails_update') as allowed,
        organization_target_languages(m.tenant_id) as target_languages from organization_memberships m
      where m.tenant_id = ${change.tenantId} and m.user_id = ${actorId}`);
    if (!actor?.allowed) return { status: "forbidden" };
    if (!actor.target_languages.every(isLocale)) throw new Error("Organization languages are invalid.");
    const comments: Record<Locale, string> = { en: change.en.trim(), fr: change.fr.trim() };
    if (change.kind !== "remove" && (comments.en || comments.fr) && actor.target_languages.some((language) => !comments[language])) return { status: "invalid" };
    const [exists] = await tx.execute(sql`select 1 from trails t join trail_usages u on u.tenant_id = t.tenant_id
      where t.tenant_id = ${change.tenantId} and t.id = ${change.trailId} and t.archived_at is null and u.id = ${change.usageId}`);
    if (!exists) return { status: "conflict" };
    if (change.kind === "remove") {
      const rows = await tx.execute(sql`delete from trail_usage_assignments where tenant_id = ${change.tenantId}
        and trail_id = ${change.trailId} and usage_id = ${change.usageId} returning id`);
      return { status: rows.length ? "success" : "conflict" };
    }
    if (change.kind === "save") {
      const rows = await tx.execute(sql`update trail_usage_assignments set comment_en = ${comments.en || null}, comment_fr = ${comments.fr || null}
        where tenant_id = ${change.tenantId} and trail_id = ${change.trailId} and usage_id = ${change.usageId} returning id`);
      return { status: rows.length ? "success" : "conflict" };
    }
    const rows = await tx.execute(sql`insert into trail_usage_assignments (tenant_id, trail_id, usage_id, comment_en, comment_fr)
      values (${change.tenantId}, ${change.trailId}, ${change.usageId}, ${comments.en || null}, ${comments.fr || null})
      on conflict (tenant_id, trail_id, usage_id) do nothing returning id`);
    return { status: rows.length ? "success" : "conflict" };
  });
}
