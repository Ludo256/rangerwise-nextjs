import type { MemberRole } from "./organization-members";

export type RolePermissions = Record<string, Record<string, string | boolean>>;

export type PermissionCatalog = {
  resources: Record<string, string>;
  actions: Record<string, string[]>;
  admin: string[];
};

export type RoleContent = {
  name: Record<string, string>;
  description: Record<string, string> | null;
  hierarchyIndex: number;
  permissions: RolePermissions;
};

export type PublishedRole = MemberRole & RoleContent & { revisionId: string };
