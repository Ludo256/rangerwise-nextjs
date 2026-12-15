import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { CustomRoles } from "@/app/components/organizations/custom-roles";
import { LocaleProvider } from "@/app/components/shared/locale-provider";
import { locales, translations } from "@/src/lib/translations";
import { permissionGroups, permissionOperations } from "@/src/lib/role-permissions";

vi.mock("@/app/actions/organizations", () => ({ updateCustomRole: vi.fn() }));

describe("owner system role", () => {
  test.each(locales)("shows translated names and all permissions read-only in %s", (locale) => {
    render(<LocaleProvider locale={locale}>
      <CustomRoles tenantId="tenant" languages={["en"]} roles={[]} canCreate canUpdate canDelete />
    </LocaleProvider>);

    const text = translations[locale];
    const owner = within(screen.getByRole("region", { name: text.owner }));
    for (const language of locales) expect(owner.getByText(translations[language].owner, { selector: "dd" })).toBeInTheDocument();
    expect(owner.getByText(text.ownerRoleDescription)).toBeInTheDocument();
    expect(owner.queryByRole("button")).not.toBeInTheDocument();
    expect(owner.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(owner.queryByRole("combobox")).not.toBeInTheDocument();
    expect(owner.getAllByRole("term")).toHaveLength(permissionGroups.length + 3);
    const operationLabels: Record<string, string> = {
      read: text.permissionRead,
      create: text.permissionCreate,
      update: text.permissionUpdate,
      delete: text.permissionDelete,
      publish: text.permissionPublish,
      unpublish: text.permissionUnpublish,
      moderate: text.permissionModerate,
      manage_required_languages: text.permissionManageRequiredLanguages,
      assign: text.permissionAssignRoles,
    };
    const operationDisplays = new Map<string, number>();
    for (const group of permissionGroups) {
      const operations = permissionOperations[group]
        .map((operation) => `${operationLabels[operation]}: ${text.permissionAny}`)
        .join(", ");
      operationDisplays.set(operations, (operationDisplays.get(operations) ?? 0) + 1);
    }
    for (const [operations, count] of operationDisplays) {
      expect(owner.getAllByText(operations)).toHaveLength(count);
    }
  });

  test.each(locales)("shows role assignment as a separate permission in %s", (locale) => {
    const text = translations[locale];
    render(<LocaleProvider locale={locale}><CustomRoles tenantId="tenant" languages={["en"]} roles={[]} canCreate canUpdate canDelete /></LocaleProvider>);
    fireEvent.click(screen.getByRole("button", { name: text.roleAdd }));
    const assign = screen.getByRole("combobox", { name: text.permissionAssignRoles });
    expect(assign).toHaveValue("none");
    expect(assign).toHaveAttribute("name", "roles_assign");
    expect(screen.getByText(text.permissionGrantHint)).toBeInTheDocument();
    const rolePermissions = screen.getByRole("group", { name: text.roles });
    expect(within(rolePermissions).getByRole("combobox", { name: text.permissionCreate })).toHaveValue("none");
    expect(screen.getByRole("combobox", { name: text.permissionManagePublicPermissions })).toHaveValue("none");
  });
});
