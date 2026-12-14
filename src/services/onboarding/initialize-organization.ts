import "server-only";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { getDb } from "@/src/db";
import { permissionKeys, type Permission } from "@/src/lib/role-permissions";
import { isSafeSvgIcon } from "@/src/lib/svg-icon";

type Transaction = Pick<ReturnType<typeof getDb>, "execute">;
type Name = { en: string; fr: string };

const ownerOnlyStarterPermissions = new Set<Permission>([
  "organizations_update",
  "organizations_manage_required_languages",
  "roles_create",
  "roles_update",
  "roles_delete",
  "roles_assign",
  "organization_members_create",
  "organization_members_update",
  "organization_members_delete",
  "public_permissions_manage",
]);

const starterRoles: Name[] = [
  { en: "Administrator", fr: "Administrateur" },
  { en: "Staff", fr: "Personnel" },
];

const starterStatuses: Name[] = [
  { en: "Open", fr: "Ouvert" },
  { en: "Closed", fr: "Fermé" },
  { en: "Warning", fr: "Avertissement" },
];

const starterTags: Name[] = [
  { en: "Dry", fr: "Sec" },
  { en: "Wet", fr: "Mouillé" },
  { en: "Muddy", fr: "Boueux" },
  { en: "Icy", fr: "Glacé" },
  { en: "Snow covered", fr: "Couvert de neige" },
  { en: "Flooded", fr: "Inondé" },
  { en: "Fallen trees", fr: "Arbres tombés" },
  { en: "Erosion", fr: "Érosion" },
  { en: "Overgrown", fr: "Végétation envahissante" },
  { en: "Wildlife activity", fr: "Présence d'animaux sauvages" },
];

const starterUsages = [
  { en: "Hiking", fr: "Randonnée pédestre", icon: "hiking.svg" },
  { en: "Trail running", fr: "Course en sentier", icon: "trail-running.svg" },
  { en: "Cycling", fr: "Vélo", icon: "cycling.svg" },
  { en: "Horseback riding", fr: "Équitation", icon: "horseback-riding.svg" },
  { en: "Snowshoeing", fr: "Raquette", icon: "snowshoeing.svg" },
  { en: "Cross-country skiing", fr: "Ski de fond", icon: "cross-country-skiing.svg" },
] as const;

async function insertNames(tx: Transaction, tenantId: string, names: Name[]) {
  const entries = names.map((name) => ({ ...name, nameId: randomUUID() }));
  const created = await tx.execute(sql`
    insert into multilingual_texts (id, tenant_id, en, fr)
    values ${sql.join(entries.map((entry) =>
      sql`(${entry.nameId}, ${tenantId}, ${entry.en}, ${entry.fr})`), sql`, `)}
    returning id`);
  if (created.length !== entries.length) throw new Error("Starter names could not be created.");
  return entries;
}

async function insertTrailOptions(
  tx: Transaction,
  tenantId: string,
  table: "trail_statuses" | "trail_condition_tags",
  names: Name[],
) {
  const entries = await insertNames(tx, tenantId, names);
  const created = await tx.execute(sql`
    insert into ${sql.identifier(table)} (tenant_id, name_id)
    values ${sql.join(entries.map((entry) => sql`(${tenantId}, ${entry.nameId})`), sql`, `)}
    returning id`);
  if (created.length !== entries.length) throw new Error(`Starter ${table} could not be created.`);
}

export async function initializeOrganization(tx: Transaction, tenantId: string): Promise<void> {
  const roles = await insertNames(tx, tenantId, starterRoles);
  const columns = sql.join(permissionKeys.map((key) => sql`${sql.identifier(key)}`), sql`, `);
  const permissions = sql.join(permissionKeys.map((key) =>
    sql`${ownerOnlyStarterPermissions.has(key) ? "none" : "any"}`), sql`, `);
  for (const role of roles) {
    const created = await tx.execute(sql`insert into roles (tenant_id, name_id, ${columns})
      values (${tenantId}, ${role.nameId}, ${permissions}) returning id`);
    if (created.length !== 1) throw new Error("Starter role could not be created.");
  }

  await insertTrailOptions(tx, tenantId, "trail_statuses", starterStatuses);
  await insertTrailOptions(tx, tenantId, "trail_condition_tags", starterTags);

  const usages = await Promise.all(starterUsages.map(async (usage) => {
    const icon = await readFile(join(process.cwd(), "src/services/onboarding/icons", usage.icon), "utf8");
    if (!isSafeSvgIcon(icon)) throw new Error(`Invalid starter usage icon: ${usage.icon}`);
    return { ...usage, icon };
  }));
  const created = await tx.execute(sql`
    insert into trail_usages (tenant_id, en, fr, icon_svg)
    values ${sql.join(usages.map((usage) => sql`(${tenantId}, ${usage.en}, ${usage.fr}, ${usage.icon})`), sql`, `)}
    returning id`);
  if (created.length !== usages.length) throw new Error("Starter trail usages could not be created.");
}
