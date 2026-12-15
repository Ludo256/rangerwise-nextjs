import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { updateCustomRole } from "@/app/actions/organizations";
import { CustomRoles } from "@/app/components/organizations/custom-roles";
import { LocaleProvider } from "@/app/components/shared/locale-provider";
import { permissionKeys, type Permissions } from "@/src/lib/role-permissions";
import { translations } from "@/src/lib/translations";
import type { CustomRole } from "@/src/services/organizations";

vi.mock("@/app/actions/organizations", () => ({ updateCustomRole: vi.fn() }));

const none = Object.fromEntries(permissionKeys.map((key) => [key, "none"])) as unknown as Permissions;
const roles: CustomRole[] = [
  { ...none, id: "staff", en: "Staff", fr: "Personnel", trails_create: "any" },
  { ...none, id: "admin", en: "Administrator", fr: null, roles_create: "any" },
];

const editorPermissions = { canCreate: true, canUpdate: true, canDelete: true };

beforeEach(() => {
  vi.mocked(updateCustomRole).mockReset();
  vi.restoreAllMocks();
});

describe("role editor", () => {
  test.each(["en", "fr"] as const)("selects roles and shows the protected owner in %s", (locale) => {
    const text = translations[locale];
    render(<LocaleProvider locale={locale}><CustomRoles tenantId="tenant" languages={["en", "fr"]} roles={roles} {...editorPermissions} /></LocaleProvider>);

    const list = within(screen.getByRole("navigation", { name: text.roles }));
    expect(list.getByRole("button", { name: text.owner })).toHaveAttribute("aria-current", "true");
    expect(screen.getByText(text.ownerRoleDescription)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: text.roleDelete })).not.toBeInTheDocument();

    fireEvent.click(list.getByRole("button", { name: locale === "en" ? "Staff" : "Personnel" }));
    expect(screen.getByRole("textbox", { name: /english|anglais/i })).toHaveValue("Staff");
    expect(screen.getByRole("combobox", { name: text.permissionAssignRoles })).toBeEnabled();
    expect(screen.getByRole("button", { name: text.roleSave })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: text.roleDelete })).toBeInTheDocument();

    fireEvent.click(list.getByRole("button", { name: /Administrator/ }));
    expect(screen.getByRole("textbox", { name: /english|anglais/i })).toHaveValue("Administrator");
    const rolePermissions = screen.getByRole("group", { name: text.roles });
    expect(within(rolePermissions).getByRole("combobox", { name: text.permissionCreate })).toHaveValue("any");
    expect(within(rolePermissions).getByRole("combobox", { name: text.permissionCreate })).toBeEnabled();
    expect(list.getByText(text.trailMissingTranslation)).toBeInTheDocument();

    fireEvent.click(list.getByRole("button", { name: text.roleAdd }));
    expect(screen.getByRole("textbox", { name: /english|anglais/i })).toHaveValue("");
    expect(screen.queryByRole("button", { name: text.roleDelete })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: text.cancel }));
    expect(screen.getByText(text.ownerRoleDescription)).toBeInTheDocument();
  });

  test("submits selected role and retains own role permissions", async () => {
    vi.mocked(updateCustomRole).mockResolvedValue({ status: "success" });
    render(<CustomRoles tenantId="tenant" languages={["en"]} roles={roles} {...editorPermissions} />);
    fireEvent.click(screen.getByRole("button", { name: "Staff" }));
    fireEvent.click(screen.getByRole("button", { name: translations.en.roleSave }));
    expect(await screen.findByRole("status")).toHaveTextContent(translations.en.roleSaved);
    const data = vi.mocked(updateCustomRole).mock.lastCall?.[1];
    expect(data?.get("kind")).toBe("roleSave");
    expect(data?.get("id")).toBe("staff");
    expect(data?.get("trails_create")).toBe("any");
    expect(data?.get("trails_read")).toBe("none");
  });

  test("preserves report permissions not yet exposed by the editor", async () => {
    vi.mocked(updateCustomRole).mockResolvedValue({ status: "success" });
    const reportRole: CustomRole = { ...roles[0], trail_reports_create: "any", trail_reports_read: "any", public_permissions_manage: "any" };
    render(<CustomRoles tenantId="tenant" languages={["en"]} roles={[reportRole]} {...editorPermissions} />);
    fireEvent.click(screen.getByRole("button", { name: "Staff" }));
    fireEvent.click(screen.getByRole("button", { name: translations.en.roleSave }));
    expect(await screen.findByRole("status")).toHaveTextContent(translations.en.roleSaved);
    const data = vi.mocked(updateCustomRole).mock.lastCall?.[1];
    expect(data?.get("trail_reports_create")).toBe("any");
    expect(data?.get("trail_reports_read")).toBe("any");
    expect(data?.get("public_permissions_manage")).toBe("any");
  });

  test("submits explicit control levels for every permission", async () => {
    vi.mocked(updateCustomRole).mockResolvedValue({ status: "success" });
    render(<CustomRoles tenantId="tenant" languages={["en"]} roles={[]} {...editorPermissions} />);
    fireEvent.click(screen.getByRole("button", { name: translations.en.roleAdd }));
    const trails = screen.getByRole("group", { name: translations.en.trails });
    fireEvent.change(within(trails).getByRole("combobox", { name: translations.en.permissionCreate }), { target: { value: "any" } });
    expect(within(trails).getByRole("combobox", { name: translations.en.permissionRead })).toHaveValue("none");
    fireEvent.change(screen.getByRole("textbox", { name: /english/i }), { target: { value: "Trail editor" } });
    fireEvent.click(screen.getByRole("button", { name: translations.en.roleSave }));
    expect(await screen.findByRole("status")).toHaveTextContent(translations.en.roleSaved);
    const data = vi.mocked(updateCustomRole).mock.lastCall?.[1];
    expect(data?.get("trails_create")).toBe("any");
    expect(data?.get("trails_read")).toBe("none");
  });

  test("closes the new role form after creation and shows feedback", async () => {
    vi.mocked(updateCustomRole).mockResolvedValue({ status: "success" });
    render(<CustomRoles tenantId="tenant" languages={["en"]} roles={roles} {...editorPermissions} />);
    fireEvent.click(screen.getByRole("button", { name: translations.en.roleAdd }));
    fireEvent.change(screen.getByRole("textbox", { name: /english/i }), { target: { value: "New role" } });
    fireEvent.click(screen.getByRole("button", { name: translations.en.roleSave }));
    expect(await screen.findByRole("status")).toHaveTextContent(translations.en.roleSaved);
    expect(screen.getByText(translations.en.ownerRoleDescription)).toBeInTheDocument();
    expect(vi.mocked(updateCustomRole).mock.lastCall?.[1].get("en")).toBe("New role");
  });

  test("keeps new role details when saving fails", async () => {
    vi.mocked(updateCustomRole).mockResolvedValue({ status: "forbidden" });
    render(<CustomRoles tenantId="tenant" languages={["en"]} roles={roles} {...editorPermissions} />);
    fireEvent.click(screen.getByRole("button", { name: translations.en.roleAdd }));
    fireEvent.change(screen.getByRole("textbox", { name: /english/i }), { target: { value: "New role" } });
    fireEvent.change(screen.getByRole("combobox", { name: translations.en.permissionAssignRoles }), { target: { value: "any" } });
    fireEvent.click(screen.getByRole("button", { name: translations.en.roleSave }));
    expect(await screen.findByRole("alert")).toHaveTextContent(translations.en.organizationForbidden);
    expect(screen.getByRole("textbox", { name: /english/i })).toHaveValue("New role");
    expect(screen.getByRole("combobox", { name: translations.en.permissionAssignRoles })).toHaveValue("any");
  });

  test("confirms deletion and shows failures without leaving the editor", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    vi.mocked(updateCustomRole).mockResolvedValue({ status: "conflict" });
    render(<CustomRoles tenantId="tenant" languages={["en"]} roles={roles} {...editorPermissions} />);
    fireEvent.click(screen.getByRole("button", { name: "Staff" }));
    fireEvent.click(screen.getByRole("button", { name: translations.en.roleDelete }));
    expect(updateCustomRole).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: translations.en.roleDelete }));
    expect(await screen.findByRole("alert")).toHaveTextContent(translations.en.roleConflict);
    expect(confirm).toHaveBeenCalledWith(translations.en.roleDeleteConfirm);
    expect(vi.mocked(updateCustomRole).mock.lastCall?.[1].get("id")).toBe("staff");
    expect(screen.getByRole("button", { name: translations.en.roleSave })).toBeInTheDocument();
  });

  test("returns to the owner after deleting a role", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.mocked(updateCustomRole).mockResolvedValue({ status: "success" });
    render(<CustomRoles tenantId="tenant" languages={["en"]} roles={roles} {...editorPermissions} />);
    fireEvent.click(screen.getByRole("button", { name: "Staff" }));
    fireEvent.click(screen.getByRole("button", { name: translations.en.roleDelete }));
    expect(await screen.findByRole("status")).toHaveTextContent(translations.en.roleDeleted);
    expect(screen.getByText(translations.en.ownerRoleDescription)).toBeInTheDocument();
  });
});
