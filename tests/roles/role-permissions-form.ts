import { permissionKeys, type ControlLevel, type Permission } from "@/src/lib/role-permissions";

export function setRolePermissions(
  form: FormData,
  permissions: Partial<Record<Permission, ControlLevel>> = {},
): FormData {
  for (const key of permissionKeys) form.set(key, permissions[key] ?? "none");
  return form;
}
