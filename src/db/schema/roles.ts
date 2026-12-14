import {
  check,
  foreignKey,
  index,
  pgPolicy,
  pgTable,
  primaryKey,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organizationMemberships, organizations } from "./organizations.js";
import { user } from "./auth.js";
import { multilingualTexts } from "./multilingual-text.js";

export const roles = pgTable.withRLS(
  "roles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name"),
    nameId: uuid("name_id").unique(),
    trailsRead: text("trails_read").notNull().default("none"),
    trailsCreate: text("trails_create").notNull().default("none"),
    trailsUpdate: text("trails_update").notNull().default("none"),
    trailsDelete: text("trails_delete").notNull().default("none"),
    trailConditionTagsRead: text("trail_condition_tags_read").notNull().default("none"),
    trailConditionTagsCreate: text("trail_condition_tags_create").notNull().default("none"),
    trailConditionTagsUpdate: text("trail_condition_tags_update").notNull().default("none"),
    trailConditionTagsDelete: text("trail_condition_tags_delete").notNull().default("none"),
    trailConditionUpdatesRead: text("trail_condition_updates_read").notNull().default("none"),
    trailConditionUpdatesCreate: text("trail_condition_updates_create").notNull().default("none"),
    trailConditionUpdatesUpdate: text("trail_condition_updates_update").notNull().default("none"),
    trailConditionUpdatesDelete: text("trail_condition_updates_delete").notNull().default("none"),
    trailConditionUpdatesPublish: text("trail_condition_updates_publish").notNull().default("none"),
    trailConditionUpdatesUnpublish: text("trail_condition_updates_unpublish").notNull().default("none"),
    trailStatusesRead: text("trail_statuses_read").notNull().default("none"),
    trailStatusesCreate: text("trail_statuses_create").notNull().default("none"),
    trailStatusesUpdate: text("trail_statuses_update").notNull().default("none"),
    trailStatusesDelete: text("trail_statuses_delete").notNull().default("none"),
    trailUsagesRead: text("trail_usages_read").notNull().default("none"),
    trailUsagesCreate: text("trail_usages_create").notNull().default("none"),
    trailUsagesUpdate: text("trail_usages_update").notNull().default("none"),
    trailUsagesDelete: text("trail_usages_delete").notNull().default("none"),
    trailReportsRead: text("trail_reports_read").notNull().default("none"),
    trailReportsCreate: text("trail_reports_create").notNull().default("none"),
    trailReportsUpdate: text("trail_reports_update").notNull().default("none"),
    trailReportsDelete: text("trail_reports_delete").notNull().default("none"),
    trailReportsModerate: text("trail_reports_moderate").notNull().default("none"),
    roadsRead: text("roads_read").notNull().default("none"),
    roadsCreate: text("roads_create").notNull().default("none"),
    roadsUpdate: text("roads_update").notNull().default("none"),
    roadsDelete: text("roads_delete").notNull().default("none"),
    roadConditionTagsRead: text("road_condition_tags_read").notNull().default("none"),
    roadConditionTagsCreate: text("road_condition_tags_create").notNull().default("none"),
    roadConditionTagsUpdate: text("road_condition_tags_update").notNull().default("none"),
    roadConditionTagsDelete: text("road_condition_tags_delete").notNull().default("none"),
    roadConditionUpdatesRead: text("road_condition_updates_read").notNull().default("none"),
    roadConditionUpdatesCreate: text("road_condition_updates_create").notNull().default("none"),
    roadConditionUpdatesUpdate: text("road_condition_updates_update").notNull().default("none"),
    roadConditionUpdatesDelete: text("road_condition_updates_delete").notNull().default("none"),
    roadConditionUpdatesPublish: text("road_condition_updates_publish").notNull().default("none"),
    roadConditionUpdatesUnpublish: text("road_condition_updates_unpublish").notNull().default("none"),
    roadStatusesRead: text("road_statuses_read").notNull().default("none"),
    roadStatusesCreate: text("road_statuses_create").notNull().default("none"),
    roadStatusesUpdate: text("road_statuses_update").notNull().default("none"),
    roadStatusesDelete: text("road_statuses_delete").notNull().default("none"),
    accessPointsRead: text("access_points_read").notNull().default("none"),
    accessPointsCreate: text("access_points_create").notNull().default("none"),
    accessPointsUpdate: text("access_points_update").notNull().default("none"),
    accessPointsDelete: text("access_points_delete").notNull().default("none"),
    accessPointConditionTagsRead: text("access_point_condition_tags_read").notNull().default("none"),
    accessPointConditionTagsCreate: text("access_point_condition_tags_create").notNull().default("none"),
    accessPointConditionTagsUpdate: text("access_point_condition_tags_update").notNull().default("none"),
    accessPointConditionTagsDelete: text("access_point_condition_tags_delete").notNull().default("none"),
    accessPointConditionUpdatesRead: text("access_point_condition_updates_read").notNull().default("none"),
    accessPointConditionUpdatesCreate: text("access_point_condition_updates_create").notNull().default("none"),
    accessPointConditionUpdatesUpdate: text("access_point_condition_updates_update").notNull().default("none"),
    accessPointConditionUpdatesDelete: text("access_point_condition_updates_delete").notNull().default("none"),
    accessPointConditionUpdatesPublish: text("access_point_condition_updates_publish").notNull().default("none"),
    accessPointConditionUpdatesUnpublish: text("access_point_condition_updates_unpublish").notNull().default("none"),
    accessPointStatusesRead: text("access_point_statuses_read").notNull().default("none"),
    accessPointStatusesCreate: text("access_point_statuses_create").notNull().default("none"),
    accessPointStatusesUpdate: text("access_point_statuses_update").notNull().default("none"),
    accessPointStatusesDelete: text("access_point_statuses_delete").notNull().default("none"),
    displaysRead: text("displays_read").notNull().default("none"),
    displaysCreate: text("displays_create").notNull().default("none"),
    displaysUpdate: text("displays_update").notNull().default("none"),
    displaysDelete: text("displays_delete").notNull().default("none"),
    organizationsRead: text("organizations_read").notNull().default("none"),
    organizationsUpdate: text("organizations_update").notNull().default("none"),
    organizationsManageRequiredLanguages: text("organizations_manage_required_languages").notNull().default("none"),
    rolesRead: text("roles_read").notNull().default("none"),
    rolesCreate: text("roles_create").notNull().default("none"),
    rolesUpdate: text("roles_update").notNull().default("none"),
    rolesDelete: text("roles_delete").notNull().default("none"),
    rolesAssign: text("roles_assign").notNull().default("none"),
    organizationMembersRead: text("organization_members_read").notNull().default("none"),
    organizationMembersCreate: text("organization_members_create").notNull().default("none"),
    organizationMembersUpdate: text("organization_members_update").notNull().default("none"),
    organizationMembersDelete: text("organization_members_delete").notNull().default("none"),
    publicPermissionsManage: text("public_permissions_manage").notNull().default("none"),
  },
  (table) => [
    unique("roles_tenant_id_id_key").on(table.tenantId, table.id),
    uniqueIndex("roles_one_owner_per_tenant").on(table.tenantId).where(sql`${table.name} = 'owner'`),
    check(
      "roles_owner_or_custom_check",
      sql`(${table.name} IS NOT DISTINCT FROM 'owner' AND ${table.nameId} IS NULL)
        OR (${table.name} IS NULL AND ${table.nameId} IS NOT NULL)`,
    ),
    foreignKey({ columns: [table.tenantId, table.nameId], foreignColumns: [multilingualTexts.tenantId, multilingualTexts.id], name: "roles_name_fkey" }).onDelete("restrict"),
    check("roles_permission_values_check", sql`role_permission_values_valid(to_jsonb(roles))`),
    pgPolicy("roles_select", {
      for: "select",
      using: sql`${table.tenantId} = nullif(current_setting('app.tenant_id', true), '')::uuid
        AND organization_can(${table.tenantId}, 'roles_read')`,
    }),
    pgPolicy("roles_insert", {
      for: "insert",
      withCheck: sql`${table.tenantId} = nullif(current_setting('app.tenant_id', true), '')::uuid
        AND organization_can(${table.tenantId}, 'roles_create') AND ${table.name} IS NULL
        AND organization_can_grant_permissions(${table.tenantId}, to_jsonb(roles))`,
    }),
    pgPolicy("roles_update", {
      for: "update",
      using: sql`${table.tenantId} = nullif(current_setting('app.tenant_id', true), '')::uuid
        AND organization_can(${table.tenantId}, 'roles_update') AND ${table.name} IS NULL`,
      withCheck: sql`${table.tenantId} = nullif(current_setting('app.tenant_id', true), '')::uuid
        AND organization_can(${table.tenantId}, 'roles_update') AND ${table.name} IS NULL
        AND organization_can_grant_permissions(${table.tenantId}, to_jsonb(roles))`,
    }),
    pgPolicy("roles_delete", {
      for: "delete",
      using: sql`${table.tenantId} = nullif(current_setting('app.tenant_id', true), '')::uuid
        AND organization_can(${table.tenantId}, 'roles_delete') AND ${table.name} IS NULL`,
    }),
  ],
);

export const userRoles = pgTable.withRLS(
  "user_roles",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    roleId: uuid("role_id").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.tenantId, table.userId, table.roleId] }),
    unique("user_roles_tenant_user_key").on(table.tenantId, table.userId),
    foreignKey({
      columns: [table.tenantId, table.userId],
      foreignColumns: [
        organizationMemberships.tenantId,
        organizationMemberships.userId,
      ],
      name: "user_roles_membership_fkey",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.tenantId, table.roleId],
      foreignColumns: [roles.tenantId, roles.id],
      name: "user_roles_role_fkey",
    }).onDelete("restrict"),
    index("user_roles_role_id_idx").on(table.tenantId, table.roleId),
    pgPolicy("user_roles_select", {
      for: "select",
      using: sql`${table.tenantId} = nullif(current_setting('app.tenant_id', true), '')::uuid AND organization_member(${table.tenantId})`,
    }),
    pgPolicy("user_roles_insert", {
      for: "insert",
      withCheck: sql`${table.tenantId} = nullif(current_setting('app.tenant_id', true), '')::uuid
        AND organization_can(${table.tenantId}, 'roles_assign')
        AND ${table.userId} <> nullif(current_setting('app.user_id', true), '')
        AND EXISTS (SELECT 1 FROM roles r WHERE r.tenant_id = ${table.tenantId} AND r.id = ${table.roleId}
          AND (r.name IS NULL OR organization_actor_role(${table.tenantId}) = 'owner')
          AND organization_can_grant_permissions(r.tenant_id, to_jsonb(r)))`,
    }),
    pgPolicy("user_roles_delete", {
      for: "delete",
      using: sql`${table.tenantId} = nullif(current_setting('app.tenant_id', true), '')::uuid
        AND organization_can(${table.tenantId}, 'roles_assign')
        AND (organization_user_role(${table.tenantId}, ${table.userId}) IS DISTINCT FROM 'owner'
          OR organization_actor_role(${table.tenantId}) = 'owner')`,
    }),
    pgPolicy("user_roles_update", {
      for: "update",
      using: sql`${table.tenantId} = nullif(current_setting('app.tenant_id', true), '')::uuid
        AND organization_can(${table.tenantId}, 'roles_assign')
        AND (organization_user_role(${table.tenantId}, ${table.userId}) IS DISTINCT FROM 'owner'
          OR organization_actor_role(${table.tenantId}) = 'owner')`,
      withCheck: sql`${table.tenantId} = nullif(current_setting('app.tenant_id', true), '')::uuid
        AND organization_can(${table.tenantId}, 'roles_assign')
        AND EXISTS (SELECT 1 FROM roles r WHERE r.tenant_id = ${table.tenantId} AND r.id = ${table.roleId}
          AND (r.name IS NULL OR (organization_actor_role(${table.tenantId}) = 'owner'
            AND (${table.userId} <> nullif(current_setting('app.user_id', true), '')
              OR organization_user_role(${table.tenantId}, ${table.userId}) = 'owner')))
          AND organization_can_grant_permissions(r.tenant_id, to_jsonb(r)))`,
    }),
  ],
);
