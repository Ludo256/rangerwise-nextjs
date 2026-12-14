export const permissionOperations = {
  trails: ["read", "create", "update", "delete"],
  trail_condition_tags: ["read", "create", "update", "delete"],
  trail_condition_updates: ["read", "create", "update", "delete", "publish", "unpublish"],
  trail_statuses: ["read", "create", "update", "delete"],
  trail_usages: ["read", "create", "update", "delete"],
  trail_reports: ["read", "create", "update", "delete", "moderate"],
  roads: ["read", "create", "update", "delete"],
  road_condition_tags: ["read", "create", "update", "delete"],
  road_condition_updates: ["read", "create", "update", "delete", "publish", "unpublish"],
  road_statuses: ["read", "create", "update", "delete"],
  access_points: ["read", "create", "update", "delete"],
  access_point_condition_tags: ["read", "create", "update", "delete"],
  access_point_condition_updates: ["read", "create", "update", "delete", "publish", "unpublish"],
  access_point_statuses: ["read", "create", "update", "delete"],
  displays: ["read", "create", "update", "delete"],
  organizations: ["read", "update", "manage_required_languages"],
  roles: ["read", "create", "update", "delete", "assign"],
  organization_members: ["read", "create", "update", "delete"],
} as const;

export type PermissionGroup = keyof typeof permissionOperations;
export type PermissionOperation = (typeof permissionOperations)[PermissionGroup][number];
export type Permission = {
  [Group in PermissionGroup]: `${Group}_${(typeof permissionOperations)[Group][number]}`;
}[PermissionGroup] | "public_permissions_manage";
export type ControlLevel = "none" | "own" | "any";
export type Permissions = Record<Permission, ControlLevel>;

const ownLevelPermissions = new Set<Permission>([
  "trail_condition_updates_read",
  "trail_condition_updates_update",
  "trail_condition_updates_delete",
  "trail_condition_updates_publish",
  "trail_condition_updates_unpublish",
  "trail_reports_read",
  "trail_reports_update",
  "trail_reports_delete",
  "road_condition_updates_read",
  "road_condition_updates_update",
  "road_condition_updates_delete",
  "road_condition_updates_publish",
  "road_condition_updates_unpublish",
  "access_point_condition_updates_read",
  "access_point_condition_updates_update",
  "access_point_condition_updates_delete",
  "access_point_condition_updates_publish",
  "access_point_condition_updates_unpublish",
]);

export const permissionGroups = Object.keys(permissionOperations) as PermissionGroup[];
export const permissionKeys: Permission[] = [
  ...permissionGroups.flatMap((group) =>
    permissionOperations[group].map((operation) => `${group}_${operation}` as Permission),
  ),
  "public_permissions_manage",
];
export const permissionLevels: Record<Permission, ControlLevel[]> = Object.fromEntries(
  permissionKeys.map((permission) => [
    permission,
    ownLevelPermissions.has(permission) ? ["none", "own", "any"] : ["none", "any"],
  ]),
) as Record<Permission, ControlLevel[]>;
const levelRank: Record<ControlLevel, number> = { none: 0, own: 1, any: 2 };

export function isControlLevel(value: unknown): value is ControlLevel {
  return value === "none" || value === "own" || value === "any";
}

export function isPermission(value: string): value is Permission {
  return permissionKeys.some((key) => key === value);
}

export function isPermissionLevel(permission: Permission, value: unknown): value is ControlLevel {
  return isControlLevel(value) && permissionLevels[permission].includes(value);
}

export function isPermissions(value: unknown): value is Permissions {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const permissions = value as Record<string, unknown>;
  return permissionKeys.every((key) => isPermissionLevel(key, permissions[key]));
}

export function permissionScope(permissions: Permissions, permission: Permission): ControlLevel {
  if (!permission.endsWith("_read")) return permissions[permission];
  const group = permission.slice(0, -"_read".length);
  if (!Object.hasOwn(permissionOperations, group)) return permissions[permission];

  const permissionGroup = group as PermissionGroup;
  const readPermission = `${permissionGroup}_read` as Permission;
  const readSupportsOwn = permissionLevels[readPermission].includes("own");
  let scope = permissions[readPermission];
  const actions = permissionOperations[permissionGroup];

  for (const action of ["create", "update", "delete"] as const) {
    if (!(actions as readonly string[]).includes(action)) continue;
    const actionPermission = `${permissionGroup}_${action}` as Permission;
    const actionScope = permissions[actionPermission];
    if (actionScope === "none") continue;
    const impliedScope = action === "create"
      ? readSupportsOwn ? "own" : "any"
      : actionScope;
    if (levelRank[impliedScope] > levelRank[scope]) scope = impliedScope;
  }

  return scope;
}

export function hasPermission(permissions: Permissions, permission: Permission): boolean {
  return permissionScope(permissions, permission) !== "none";
}

export function canGrantPermissions(actor: Permissions, target: Permissions): boolean {
  return permissionKeys.every((key) =>
    levelRank[target[key]] <= levelRank[permissionScope(actor, key)],
  );
}
