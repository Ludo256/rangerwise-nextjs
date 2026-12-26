import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { RoleManager } from "@/app/components/organizations/role-manager";
import { proposeOrganizationRole } from "@/app/actions/organization-roles";

vi.mock("@/app/actions/organization-roles", () => ({ proposeOrganizationRole: vi.fn() }));
const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

test("keeps owner read-only and saves a new role with a permission from the catalog", async () => {
  vi.mocked(proposeOrganizationRole).mockResolvedValue({ status: "submitted" });
  render(<RoleManager organizationId="park" languages={["en"]} hierarchyIndex={1}
    grants={{ create: "any", update: "any", delete: "any" }}
    roles={[{ id: "owner", revisionId: "published", hierarchyIndex: 1, name: { en: "Owner" }, description: null, permissions: {} }]}
    catalog={{ resources: {}, actions: {}, admin: ["members.read"] }} />);

  fireEvent.click(screen.getByRole("button", { name: "Owner" }));
  expect(screen.getByLabelText("Name (en)")).toBeDisabled();
  expect(screen.queryByRole("button", { name: "Propose deletion" })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Add role" }));
  fireEvent.change(screen.getByLabelText("Name (en)"), { target: { value: " Ranger " } });
  fireEvent.click(screen.getByText("Administration"));
  fireEvent.click(screen.getByLabelText("View members"));
  fireEvent.submit(screen.getByRole("button", { name: "Save proposal" }).closest("form")!);

  expect(await screen.findByRole("status")).toHaveTextContent("Published roles haven’t changed.");
  expect(proposeOrganizationRole).toHaveBeenCalledWith("park", null, {
    name: { en: "Ranger" }, description: null, hierarchyIndex: 2, permissions: { admin: { "members.read": true } },
  });

  expect(screen.queryByRole("button", { name: "Ranger" })).not.toBeInTheDocument();
});

test.each(["own", "any"])("defaults to publishing with %s approval and offers draft submission", async (approve) => {
    vi.mocked(proposeOrganizationRole).mockClear()
      .mockResolvedValueOnce({ status: "published" })
      .mockResolvedValueOnce({ status: "submitted" });
    refresh.mockClear();
    render(<RoleManager organizationId="park" languages={["en"]} hierarchyIndex={1}
      grants={{ create: "any", approve }} roles={[]} catalog={{ resources: {}, actions: {}, admin: [] }} />);

    fireEvent.click(screen.getByRole("button", { name: "Add role" }));
    fireEvent.change(screen.getByLabelText("Name (en)"), { target: { value: "Ranger" } });
    fireEvent.click(screen.getByRole("button", { name: "Save and approve" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Role saved and published.");
    expect(proposeOrganizationRole).toHaveBeenLastCalledWith("park", null, expect.objectContaining({ name: { en: "Ranger" } }), true);
    expect(refresh).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Add role" }));
    fireEvent.change(screen.getByLabelText("Name (en)"), { target: { value: "Guide" } });
    fireEvent.click(screen.getByLabelText("More save options"));
    fireEvent.click(screen.getByRole("button", { name: "Submit for approval" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Published roles haven’t changed.");
    expect(proposeOrganizationRole).toHaveBeenLastCalledWith("park", null, expect.objectContaining({ name: { en: "Guide" } }));
    expect(refresh).toHaveBeenCalledTimes(1);
});
