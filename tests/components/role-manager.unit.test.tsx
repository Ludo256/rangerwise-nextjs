import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, expect, test, vi } from "vitest";
import { RoleManager } from "@/app/components/organizations/role-manager";
import { proposeOrganizationRole } from "@/app/actions/organization-roles";

vi.mock("@/app/actions/organization-roles", () => ({ proposeOrganizationRole: vi.fn() }));
const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value(this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value(this: HTMLDialogElement) { this.removeAttribute("open"); } });
});

test("keeps owner read-only and saves a new role with a permission from the catalog", async () => {
  vi.mocked(proposeOrganizationRole).mockResolvedValue({ status: "submitted" });
  render(<RoleManager organizationId="park" languages={["en"]} hierarchyIndex={1}
    grants={{ create: "any", update: "any", delete: "any" }}
    roles={[{ id: "owner", revisionId: "published", hierarchyIndex: 1, name: { en: "Owner" }, description: null, permissions: {} }]}
    catalog={{ resources: {}, actions: {}, admin: ["members.read"] }} />);

  fireEvent.click(screen.getByRole("button", { name: "Owner" }));
  expect(screen.getByLabelText("Name (en)")).toBeDisabled();
  expect(screen.queryByRole("button", { name: "Request deletion" })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Add role" }));
  fireEvent.change(screen.getByLabelText("Name (en)"), { target: { value: " Ranger " } });
  fireEvent.click(screen.getByText("Administration"));
  fireEvent.click(screen.getByLabelText("View members"));
  fireEvent.submit(screen.getByRole("button", { name: "Send for review" }).closest("form")!);

  expect(await screen.findByRole("status")).toHaveTextContent("Published roles haven’t changed.");
  expect(proposeOrganizationRole).toHaveBeenCalledWith("park", null, {
    name: { en: "Ranger" }, description: null, hierarchyIndex: 2, permissions: { admin: { "members.read": true } },
  });

  expect(screen.queryByRole("button", { name: "Ranger" })).not.toBeInTheDocument();
  expect(screen.queryByLabelText("More options")).not.toBeInTheDocument();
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
    fireEvent.click(screen.getByRole("button", { name: "Create" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Role saved and published.");
    expect(proposeOrganizationRole).toHaveBeenLastCalledWith("park", null, expect.objectContaining({ name: { en: "Ranger" } }), true);
    expect(refresh).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Add role" }));
    fireEvent.change(screen.getByLabelText("Name (en)"), { target: { value: "Guide" } });
    fireEvent.click(screen.getByLabelText("More options"));
    fireEvent.click(screen.getByRole("button", { name: "Send for review" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Published roles haven’t changed.");
    expect(proposeOrganizationRole).toHaveBeenLastCalledWith("park", null, expect.objectContaining({ name: { en: "Guide" } }));
    expect(refresh).toHaveBeenCalledTimes(1);
});

test("matches actions to an existing role and the user's approval rights", async () => {
  vi.mocked(proposeOrganizationRole).mockClear().mockResolvedValue({ status: "published" });
  const ranger = { id: "ranger", revisionId: "published", hierarchyIndex: 3, name: { en: "Ranger" }, description: null, permissions: {} };
  const props = { organizationId: "park", languages: ["en"], hierarchyIndex: 1, roles: [ranger], catalog: { resources: {}, actions: {}, admin: [] } };
  const { rerender } = render(<RoleManager {...props} grants={{ update: "any", delete: "any" }} />);

  fireEvent.click(screen.getByRole("button", { name: "Ranger" }));
  expect(screen.getByRole("button", { name: "Send for review" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Request deletion" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();
  expect(screen.queryByLabelText("More options")).not.toBeInTheDocument();

  rerender(<RoleManager {...props} grants={{ update: "any", delete: "any", approve: "own" }} />);
  expect(screen.getByRole("button", { name: "Save changes" })).toBeInTheDocument();
  expect(screen.getAllByLabelText("More options")).toHaveLength(2);

  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  const dialog = screen.getByRole("dialog");
  fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Role deleted.");
  expect(proposeOrganizationRole).toHaveBeenLastCalledWith("park", { id: "ranger", revisionId: "published" }, null, true);
});
