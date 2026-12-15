import { render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import DashboardPage from "@/app/dashboard/page";
import { permissionKeys, type Permission, type Permissions } from "@/src/lib/role-permissions";

const mocks = vi.hoisted(() => ({
  getOrganizationView: vi.fn(),
  getTrails: vi.fn(),
  getUsageData: vi.fn(),
  getTrailConditionUpdateData: vi.fn(),
  notFound: vi.fn(() => { throw new Error("not found"); }),
  redirect: vi.fn((url: string) => { throw new Error(`redirect:${url}`); }),
}));

vi.mock("next/navigation", () => ({ notFound: mocks.notFound, redirect: mocks.redirect }));
vi.mock("@/src/lib/auth-guard", () => ({ getSession: async () => ({ user: { id: "user", name: "User" } }) }));
vi.mock("@/src/lib/user-preferences", () => ({ getCurrentDisplayLanguage: async () => "en" }));
vi.mock("@/src/services/organizations", () => ({ hasOrganization: async () => true, getOrganizationView: mocks.getOrganizationView }));
vi.mock("@/src/services/trails/trails", () => ({ getTrails: mocks.getTrails }));
vi.mock("@/src/services/trails/trail-usages", () => ({ getUsageData: mocks.getUsageData }));
vi.mock("@/src/services/trails/trail-condition-updates", () => ({ getTrailConditionUpdateData: mocks.getTrailConditionUpdateData }));
vi.mock("@/src/services/displays/displays", () => ({ getDisplays: vi.fn() }));
vi.mock("@/app/components/auth/user-preferences-menu", () => ({ UserPreferencesMenu: () => null }));
vi.mock("@/app/components/organizations/organization-forms", () => ({
  EditMemberRoleForm: () => null, InviteMemberForm: () => null, LanguagesForm: () => null,
  PendingInvitations: () => null, RemoveMemberForm: () => null,
}));
vi.mock("@/app/components/onboarding/onboarding-forms", () => ({ PendingInvitationAcceptance: () => null }));
vi.mock("@/app/components/trails/trail-forms", () => ({ TrailModule: () => <div>Trail management</div> }));
vi.mock("@/app/components/trails/trail-condition-reports", () => ({ TrailConditionUpdates: () => <div>Condition updates</div> }));
vi.mock("@/app/components/trails/report-options", () => ({ ReportOptions: () => <div>Option management</div> }));
vi.mock("@/app/components/organizations/custom-roles", () => ({ CustomRoles: () => null }));
vi.mock("@/app/components/displays/display-forms", () => ({ DisplayModule: () => null }));

type SearchParams = Record<string, string | string[] | undefined>;

async function dashboard(params: SearchParams) {
  const searchParams = Promise.resolve(params);
  const page = DashboardPage({ searchParams, params: Promise.resolve({}) });
  const child = page.props.children as ReactElement<{ searchParams: Promise<SearchParams> }, (props: { searchParams: Promise<SearchParams> }) => Promise<ReactElement>>;
  return child.type(child.props);
}

function setPermissions(enabled: Permission[]) {
  const permissions = Object.fromEntries(
    permissionKeys.map((key) => [key, enabled.includes(key) ? "any" : "none"]),
  ) as unknown as Permissions;
  mocks.getOrganizationView.mockResolvedValue({
    invalidSelection: false,
    organizations: [{ id: "tenant", name: "Tenant" }],
    selected: {
      id: "tenant", name: "Tenant", languages: ["en"], permissions, members: [], roles: [], invitations: [],
      isOwner: false, trailOptions: [], trailOptionPageSize: 25, trailOptionPageCount: 1,
      trailOptionTotal: 0, trailOptionCounts: { status: 0, condition: 0 },
    },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  setPermissions(["trails_read", "trail_condition_updates_read", "trail_statuses_read", "trail_condition_tags_read", "displays_read"]);
  mocks.getTrails.mockResolvedValue({ status: "success", trails: [] });
  mocks.getUsageData.mockResolvedValue({ status: "success", usages: [], assignments: [] });
  mocks.getTrailConditionUpdateData.mockResolvedValue({ invalidSelection: false, accessDenied: false });
});

describe("dashboard modules", () => {
  test("keeps the header and module navigation outside the scrollable content", async () => {
    render(await dashboard({ module: "trails" }));
    const header = screen.getByRole("banner");
    const rail = screen.getByRole("navigation", { name: "Workspace modules" });
    const main = screen.getByRole("main");

    expect(header.parentElement).toHaveClass("h-dvh");
    expect(header.parentElement).not.toHaveClass("flex-1");
    expect(header).toHaveClass("shrink-0");
    expect(rail).toHaveClass("shrink-0", "overflow-y-auto", "max-h-[35dvh]", "sm:max-h-none");
    expect(main).toHaveClass("min-h-0", "overflow-y-auto");
    expect(main).toHaveAttribute("tabindex", "0");
    expect(main).not.toContainElement(header);
    expect(main).not.toContainElement(rail);
  });

  test("orders the trail tabs and shows the new modules in the rail", async () => {
    setPermissions([
      "trails_read", "trail_usages_read", "trail_condition_updates_read",
      "trail_statuses_read", "trail_condition_tags_read", "displays_read",
    ]);
    render(await dashboard({ module: "trails" }));
    const rail = within(screen.getByRole("navigation", { name: "Workspace modules" }));
    expect(rail.getByRole("link", { name: "Access points" })).toHaveAttribute("href", "/dashboard?module=access-points&organization=tenant");
    expect(rail.getByRole("link", { name: "Roads" })).toHaveAttribute("href", "/dashboard?module=roads&organization=tenant");
    expect(rail.queryByRole("link", { name: "Trail Condition Reports" })).not.toBeInTheDocument();
    const tabs = within(screen.getByRole("navigation", { name: "Trail sections" }));
    expect(tabs.getAllByRole("link").map((tab) => tab.textContent)).toEqual([
      "Trails", "Usage", "Condition Updates", "Options",
    ]);
    expect(tabs.getByRole("link", { name: "Trails" })).toHaveAttribute("aria-current", "page");
    expect(tabs.getByRole("link", { name: "Condition Updates" })).toHaveAttribute("href", "/dashboard?module=trails&organization=tenant&section=conditions-reports");
    expect(tabs.getByRole("link", { name: "Options" })).toBeInTheDocument();
    expect(screen.getByText("Trail management")).toBeInTheDocument();
  });

  test.each(["access-points", "roads"])("%s has a landing page without hiding permitted modules", async (module) => {
    render(await dashboard({ module }));
    expect(screen.getByText("Coming soon")).toBeInTheDocument();
    const rail = within(screen.getByRole("navigation", { name: "Workspace modules" }));
    expect(rail.getByRole("link", { name: "Trails" })).toBeInTheDocument();
    expect(rail.getByRole("link", { name: "Displays" })).toBeInTheDocument();
  });

  test.each([
    [{ module: "conditions-reports", trail: "00000000-0000-0000-0000-000000000001" }, "Condition updates"],
    [{ module: "organization", section: "report-options", optionType: "status", q: "open", page: "2" }, "Option management"],
  ])("keeps legacy trail links working", async (params, content) => {
    render(await dashboard(params));
    expect(screen.getByText(content)).toBeInTheDocument();
    expect(within(screen.getByRole("navigation", { name: "Workspace modules" })).getByRole("link", { name: "Trails" })).toHaveAttribute("aria-current", "page");
    if (content === "Option management") {
      expect(mocks.getOrganizationView).toHaveBeenCalledWith("user", undefined, { type: "status", query: "open", missingTranslations: false, page: 2 });
    }
  });

  test("permits options-only users to enter Trails and rejects unauthorized sections", async () => {
    setPermissions(["trail_statuses_read"]);
    await expect(dashboard({ module: "trails" })).rejects.toThrow("redirect:/dashboard?module=trails&organization=tenant&section=report-options");
    await expect(dashboard({ module: "trails", section: "conditions-reports" })).rejects.toThrow("not found");
    await expect(dashboard({ module: "trails", section: "report-options" })).rejects.toThrow("optionType=status");
    render(await dashboard({ module: "trails", section: "report-options", optionType: "status" }));
    const tabs = within(screen.getByRole("navigation", { name: "Trail sections" }));
    expect(tabs.getAllByRole("link")).toHaveLength(1);
    expect(tabs.getByRole("link", { name: "Options" })).toHaveAttribute("aria-current", "page");
  });

  test("permits usage-options-only users and hides other trail sections", async () => {
    setPermissions(["trail_usages_read"]);
    await expect(dashboard({ module: "trails" })).rejects.toThrow("redirect:/dashboard?module=trails&organization=tenant&section=usage-options");
    render(await dashboard({ module: "trails", section: "usage-options" }));
    const tabs = within(screen.getByRole("navigation", { name: "Trail sections" }));
    expect(tabs.getAllByRole("link")).toHaveLength(1);
    expect(tabs.getByRole("link", { name: "Usage" })).toHaveAttribute("aria-current", "page");
  });

  test("preserves report option filters when switching organizations", async () => {
    const view = await mocks.getOrganizationView();
    view.organizations.push({ id: "other", name: "Other" });
    render(await dashboard({ module: "trails", section: "report-options", optionType: "status", q: "open", missing: "1", page: "2" }));
    const switcher = within(screen.getByRole("banner")).getByRole("navigation", { name: "Switch park", hidden: true });
    expect(within(switcher).getByRole("link", { name: "Other", hidden: true })).toHaveAttribute(
      "href", "/dashboard?module=trails&organization=other&switchOrganization=1&section=report-options&optionType=status&q=open&missing=1&page=2",
    );
  });

  test.each(["trails", "organization", "displays", "roads", "timeline"])("shows the park switcher on %s", async (module) => {
    const view = await mocks.getOrganizationView();
    view.organizations.push({ id: "other", name: "Other" });
    mocks.getTrails.mockResolvedValue({ status: "success", trails: [] });
    render(await dashboard({ module }));
    const header = within(screen.getByRole("banner"));
    expect(header.getByText("Park")).toBeInTheDocument();
    expect(header.getByLabelText("Switch park: Tenant")).toHaveTextContent("Tenant");
    expect(within(screen.getByRole("main")).queryByText("Tenant")).not.toBeInTheDocument();
  });

  test("shows a single park without a switcher", async () => {
    render(await dashboard({ module: "roads" }));
    const header = within(screen.getByRole("banner"));
    expect(header.getByText("Tenant")).toBeInTheDocument();
    expect(header.queryByLabelText("Switch park: Tenant")).not.toBeInTheDocument();
  });

  test("switching parks removes a selected trail and retains the report section", async () => {
    const view = await mocks.getOrganizationView();
    view.organizations.push({ id: "other", name: "Other" });
    render(await dashboard({ module: "trails", section: "conditions-reports", trail: "00000000-0000-0000-0000-000000000001" }));
    expect(screen.getByRole("link", { name: "Other", hidden: true })).toHaveAttribute(
      "href", "/dashboard?module=trails&organization=other&switchOrganization=1&section=conditions-reports",
    );
    view.selected.id = "other";
    await expect(dashboard({ module: "trails", organization: "other", switchOrganization: "1", section: "conditions-reports" }))
      .rejects.toThrow("redirect:/dashboard?module=trails&organization=other&section=conditions-reports");
  });

  test("switching to a park with fewer permissions selects an accessible section", async () => {
    setPermissions(["trail_statuses_read"]);
    await expect(dashboard({ module: "trails", organization: "tenant", switchOrganization: "1", section: "conditions-reports" }))
      .rejects.toThrow("redirect:/dashboard?module=trails&organization=tenant&section=report-options&optionType=status");
    await expect(dashboard({ module: "trails", organization: "tenant", switchOrganization: "1", section: "report-options", optionType: "condition", q: "wet" }))
      .rejects.toThrow("redirect:/dashboard?module=trails&organization=tenant&section=report-options&optionType=status&q=wet");
    await expect(dashboard({ module: "displays", organization: "tenant", switchOrganization: "1" }))
      .rejects.toThrow("redirect:/dashboard?module=organization&organization=tenant&section=members");
    await expect(dashboard({ module: "organization", organization: "tenant", switchOrganization: "1", section: "languages" }))
      .rejects.toThrow("redirect:/dashboard?module=organization&organization=tenant&section=members");
  });

  test("switching preserves permitted report option filters", async () => {
    await expect(dashboard({
      module: "trails", organization: "tenant", switchOrganization: "1",
      section: "report-options", optionType: "status", q: "open", missing: "1", page: "2",
    })).rejects.toThrow("redirect:/dashboard?module=trails&organization=tenant&section=report-options&optionType=status&q=open&missing=1&page=2");
  });

  test("a default-module fallback keeps the selected park", async () => {
    setPermissions([]);
    await expect(dashboard({ organization: "tenant" }))
      .rejects.toThrow("redirect:/dashboard?module=access-points&organization=tenant");
  });

  test("rejects a switch to an organization outside the user's memberships", async () => {
    mocks.getOrganizationView.mockResolvedValue({ invalidSelection: true, organizations: [], selected: null });
    await expect(dashboard({ module: "roads", organization: "other", switchOrganization: "1" })).rejects.toThrow("not found");
  });
});
