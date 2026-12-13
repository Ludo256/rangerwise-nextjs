import { describe, expect, test } from "vitest";
import {
  canGrantPermissions,
  isPermissions,
  permissionKeys,
  permissionScope,
  type Permissions,
} from "@/src/lib/role-permissions";

function permissions(values: Partial<Permissions> = {}): Permissions {
  return Object.assign(
    Object.fromEntries(permissionKeys.map((key) => [key, "none"])) as unknown as Permissions,
    values,
  );
}

describe("role permission levels", () => {
  test("derives read scope from create, update, and delete levels", () => {
    expect(permissionScope(permissions({ trails_create: "any" }), "trails_read")).toBe("any");
    expect(permissionScope(permissions({ trail_reports_update: "own" }), "trail_reports_read")).toBe("own");
    expect(permissionScope(permissions({ trail_condition_updates_create: "any" }), "trail_condition_updates_read")).toBe("own");
    expect(permissionScope(permissions({ trail_condition_updates_delete: "any" }), "trail_condition_updates_read")).toBe("any");
  });

  test("validates all permissions and disallows own where ownership is unsupported", () => {
    expect(isPermissions(permissions())).toBe(true);
    expect(isPermissions(permissions({ roads_create: "own" }))).toBe(false);
    expect(isPermissions(permissions({ road_condition_updates_publish: "own" }))).toBe(true);
  });

  test("delegates only levels within the actor's effective scope", () => {
    const actor = permissions({ roles_update: "any", trail_reports_create: "any", trail_reports_update: "own" });
    expect(canGrantPermissions(actor, permissions({
      roles_update: "any",
      trail_reports_read: "own",
      trail_reports_update: "own",
    }))).toBe(true);
    expect(canGrantPermissions(actor, permissions({ trail_reports_update: "any" }))).toBe(false);
    expect(canGrantPermissions(actor, permissions({ roles_delete: "any" }))).toBe(false);
  });
});
