import { sql } from "drizzle-orm";
import { foreignKey, pgPolicy, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { organizations } from "../organizations.js";
import { tenantMembershipPolicy } from "../tenant-access.js";
import { trails } from "./trails.js";

export const trailUsages = pgTable.withRLS("trail_usages", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  en: text("en"),
  fr: text("fr"),
  iconSvg: text("icon_svg"),
}, (table) => [
  unique("trail_usages_tenant_id_id_key").on(table.tenantId, table.id),
  pgPolicy("trail_usages_select", { for: "select", using: sql`${tenantMembershipPolicy(table.tenantId)} AND
    (organization_can(${table.tenantId}, 'trail_usages_read') OR organization_can(${table.tenantId}, 'trails_update')
      OR (organization_can(${table.tenantId}, 'trails_read') AND EXISTS
        (SELECT 1 FROM trail_usage_assignments a WHERE a.tenant_id = ${table.tenantId} AND a.usage_id = ${table.id})))` }),
  pgPolicy("trail_usages_insert", { for: "insert", withCheck: sql`${tenantMembershipPolicy(table.tenantId)} AND organization_can(${table.tenantId}, 'trail_usages_create')` }),
  pgPolicy("trail_usages_update", { for: "update", using: sql`${tenantMembershipPolicy(table.tenantId)} AND organization_can(${table.tenantId}, 'trail_usages_update')`, withCheck: sql`${tenantMembershipPolicy(table.tenantId)} AND organization_can(${table.tenantId}, 'trail_usages_update')` }),
  pgPolicy("trail_usages_delete", { for: "delete", using: sql`${tenantMembershipPolicy(table.tenantId)} AND organization_can(${table.tenantId}, 'trail_usages_delete')` }),
]);

export const trailUsageAssignments = pgTable.withRLS("trail_usage_assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  trailId: uuid("trail_id").notNull(),
  usageId: uuid("usage_id").notNull(),
  commentEn: text("comment_en"),
  commentFr: text("comment_fr"),
}, (table) => [
  unique("trail_usage_assignments_unique").on(table.tenantId, table.trailId, table.usageId),
  foreignKey({ columns: [table.tenantId, table.trailId], foreignColumns: [trails.tenantId, trails.id], name: "trail_usage_assignments_trail_fkey" }).onDelete("cascade"),
  foreignKey({ columns: [table.tenantId, table.usageId], foreignColumns: [trailUsages.tenantId, trailUsages.id], name: "trail_usage_assignments_usage_fkey" }).onDelete("restrict"),
  pgPolicy("trail_usage_assignments_select", { for: "select", using: sql`${tenantMembershipPolicy(table.tenantId)} AND organization_can(${table.tenantId}, 'trails_read')` }),
  pgPolicy("trail_usage_assignments_insert", { for: "insert", withCheck: sql`${tenantMembershipPolicy(table.tenantId)} AND organization_can(${table.tenantId}, 'trails_update') AND EXISTS (SELECT 1 FROM trails t WHERE t.tenant_id = ${table.tenantId} AND t.id = ${table.trailId} AND t.archived_at IS NULL)` }),
  pgPolicy("trail_usage_assignments_update", { for: "update", using: sql`${tenantMembershipPolicy(table.tenantId)} AND organization_can(${table.tenantId}, 'trails_update') AND EXISTS (SELECT 1 FROM trails t WHERE t.tenant_id = ${table.tenantId} AND t.id = ${table.trailId} AND t.archived_at IS NULL)`, withCheck: sql`${tenantMembershipPolicy(table.tenantId)} AND organization_can(${table.tenantId}, 'trails_update') AND EXISTS (SELECT 1 FROM trails t WHERE t.tenant_id = ${table.tenantId} AND t.id = ${table.trailId} AND t.archived_at IS NULL)` }),
  pgPolicy("trail_usage_assignments_delete", { for: "delete", using: sql`${tenantMembershipPolicy(table.tenantId)} AND organization_can(${table.tenantId}, 'trails_update') AND EXISTS (SELECT 1 FROM trails t WHERE t.tenant_id = ${table.tenantId} AND t.id = ${table.trailId} AND t.archived_at IS NULL)` }),
]);
