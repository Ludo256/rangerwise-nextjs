import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { ApiDashboard } from "@/app/dashboard/api-dashboard";
import { OrganizationMembers } from "@/app/components/organizations/organization-members";
import { BackendApiError } from "@/src/lib/backend-api";

const mocks = vi.hoisted(() => ({
  backendApi: vi.fn(),
  redirect: vi.fn((url: string) => { throw new Error(`redirect:${url}`); }),
  notFound: vi.fn(() => { throw new Error("not found"); }),
}));

vi.mock(import("@/src/lib/backend-api"), async (importOriginal) => ({
  ...await importOriginal(),
  backendApi: mocks.backendApi,
}));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect, notFound: mocks.notFound, useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/components/auth/sign-out-button", () => ({ SignOutButton: () => <button>Sign out</button> }));

async function dashboard(params: Record<string, string | undefined> = {}) {
  return ApiDashboard({ searchParams: Promise.resolve(params) });
}

const profile = {
  id: "user",
  displayName: "Ranger",
  organizations: [{ organizationId: "park-id", slug: "pine-park", name: { en: "Pine Park" }, languages: ["en", "fr"] }],
};

const firstPage = { items: [{ id: "tag-1", revisionId: "dry-version", name: { en: "Dry" } }], nextCursor: "next-id" };
const lastPage = { items: [{ id: "tag-2", revisionId: "wet-version", name: { en: "Wet" } }], nextCursor: null };

function mockCatalogPages(nextUnavailable = false) {
  mocks.backendApi.mockImplementation(async (path: string) => {
    if (path === "/me") return profile;
    if (path === "/organizations/park-id/condition-tags?limit=100") return firstPage;
    if (path === "/organizations/park-id/condition-tags?limit=100&after=next-id") {
      if (nextUnavailable) throw new Error("offline");
      return lastPage;
    }
    throw new Error(`Unexpected API path: ${path}`);
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.backendApi.mockImplementation(async (path: string) => {
    if (path === "/me") return profile;
    if (path === "/organizations/park-id/trails?limit=100") {
      return { items: [{ id: "trail-id", revisionId: "trail-version", kind: "trail", name: { en: "Cedar Loop" }, description: {}, activities: [] }], nextCursor: null };
    }
    if (path === "/organizations/park-id/trail-statuses?limit=100") return { items: [], nextCursor: null };
    throw new Error(`Unexpected API path: ${path}`);
  });
});

describe("API dashboard", () => {
  test("keeps the utility header and collapsible module navigation outside the scrollable content", async () => {
    render(await dashboard());
    const root = screen.getByRole("banner").parentElement?.parentElement;
    const header = screen.getByRole("banner");
    const rail = screen.getByRole("navigation", { name: "Workspace modules" });
    const main = screen.getByRole("main");

    expect(root).toHaveClass("h-dvh");
    expect(main).toHaveClass("min-h-0", "overflow-y-auto");
    expect(main).toHaveAttribute("tabindex", "0");
    expect(main).not.toContainElement(header);
    expect(main).not.toContainElement(rail);

    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(breadcrumb).getByText("Park")).toBeInTheDocument();
    expect(within(breadcrumb).getByText("Trails")).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("searchbox", { name: "Search park" })).toHaveAttribute("readonly");
    expect(screen.getByRole("button", { name: "Notifications: Coming soon" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "About RangerWise: Coming soon" })).toBeDisabled();
    expect(header.querySelectorAll(".module-icon.h-4.w-4")).toHaveLength(1);
    expect(header.querySelectorAll(".module-icon.h-5.w-5")).toHaveLength(3);

    const collapse = screen.getByRole("button", { name: "Collapse navigation" });
    expect(collapse).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(collapse);
    expect(screen.getByRole("button", { name: "Expand navigation" })).toHaveAttribute("aria-expanded", "false");
    expect(rail.parentElement).toHaveAttribute("data-collapsed", "true");
    expect(within(rail).getByRole("link", { name: "Reports" })).toHaveAttribute("title", "Reports");
  });

  test("loads organizations and trails from the external API", async () => {
    render(await dashboard());

    expect(mocks.backendApi).toHaveBeenCalledWith("/me");
    expect(mocks.backendApi).toHaveBeenCalledWith("/organizations/park-id/trails?limit=100");
    expect(screen.getByText("Cedar Loop")).toBeInTheDocument();
    expect(screen.getByText("Pine Park")).toBeInTheDocument();
  });

  test("keeps park switching inside the sidebar and preserves the current module", async () => {
    const otherOrganization = { organizationId: "other-id", slug: "maple-park", name: { en: "Maple Park" }, languages: ["en"] };
    mocks.backendApi.mockImplementation(async (path: string) => {
      if (path === "/me") return { ...profile, organizations: [...profile.organizations, otherOrganization] };
      if (path === "/organizations/park-id/trails?limit=100") return { items: [], nextCursor: null };
      if (path === "/organizations/park-id/trail-statuses?limit=100") return { items: [], nextCursor: null };
      throw new Error(`Unexpected API path: ${path}`);
    });
    render(await dashboard());

    const sidebar = screen.getByRole("complementary");
    const parkOptions = within(sidebar).getByRole("navigation", { name: "Switch park" });
    expect(within(parkOptions).getByRole("link", { name: "Maple Park" })).toHaveAttribute(
      "href",
      "/dashboard?module=trails&organization=other-id&switchOrganization=1&section=trails",
    );
  });

  test("retains all module links and displays unsupported modules as shells", async () => {
    render(await dashboard({ module: "displays" }));
    const rail = within(screen.getByRole("navigation", { name: "Workspace modules" }));

    expect(rail.getByRole("link", { name: "Trails" })).toHaveAttribute("href", "/dashboard?module=trails&organization=park-id");
    expect(rail.getByRole("link", { name: "Displays" })).toHaveAttribute("aria-current", "page");
    expect(rail.getByRole("link", { name: "Reports" })).toHaveAttribute("href", "/dashboard?module=reports&organization=park-id");
    expect(rail.getByRole("link", { name: "Campgrounds" })).toHaveAttribute("href", "/dashboard?module=campgrounds&organization=park-id");
    expect(rail.getByRole("link", { name: "Areas" })).toHaveAttribute("href", "/dashboard?module=areas&organization=park-id");
    expect(rail.getByRole("link", { name: "Map" })).toHaveAttribute("href", "/dashboard?module=map&organization=park-id");
    expect(screen.getByRole("link", { name: "Organization" })).toHaveAttribute("href", "/dashboard?module=organization&organization=park-id");
    expect(rail.getByRole("heading", { name: "Workspace" })).toBeInTheDocument();
    expect(rail.getByRole("heading", { name: "Park" })).toBeInTheDocument();
    expect(rail.getByRole("heading", { name: "Communication" })).toBeInTheDocument();
    expect(within(rail.getByRole("region", { name: "Workspace" })).getAllByRole("link").map((link) => link.textContent?.trim())).toEqual(["Reports", "Timeline"]);
    expect(within(rail.getByRole("region", { name: "Park" })).getAllByRole("link").map((link) => link.textContent?.trim())).toEqual(["Trails", "Access points", "Roads", "Campgrounds", "Areas"]);
    expect(within(rail.getByRole("region", { name: "Communication" })).getAllByRole("link").map((link) => link.textContent?.trim())).toEqual(["Displays", "Map"]);
    expect(within(screen.getByRole("main")).getByText("Coming soon")).toBeInTheDocument();
    expect(mocks.backendApi).toHaveBeenCalledTimes(1);
  });

  test("loads active organization members across pages and shows their published roles", async () => {
    mocks.backendApi.mockImplementation(async (path: string) => {
      if (path === "/me") return profile;
      if (path === "/organizations/park-id/roles?limit=100") {
        return { items: [{ id: "role", name: { en: "Ranger" }, hierarchyIndex: 2 }], nextCursor: null };
      }
      if (path === "/organizations/park-id/members?limit=100") {
        return { items: [{ id: "inactive", displayName: "Former member", roleId: "role", status: "INACTIVE" }], nextCursor: "inactive" };
      }
      if (path === "/organizations/park-id/members?limit=100&after=inactive") {
        return { items: [{ id: "active", displayName: "Morgan", email: "morgan@example.test", roleId: "role", status: "ACTIVE" }], nextCursor: null };
      }
      throw new Error(`Unexpected API path: ${path}`);
    });
    const organization = { ...profile.organizations[0], membershipId: "self", hierarchyIndex: 1, permissions: { admin: {} } };
    render(await OrganizationMembers({ organization }));
    const roster = within(screen.getByRole("list", { name: "Members" }));
    expect(roster.getByText("Morgan")).toBeInTheDocument();
    expect(roster.getByText("Ranger")).toBeInTheDocument();
    expect(roster.queryByText("Former member")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /invite a member|remove member/i })).not.toBeInTheDocument();
  });

  test("shows the four trail management sections", async () => {
    render(await dashboard({ module: "trails", section: "statuses" }));
    const tabs = within(screen.getByRole("navigation", { name: "Trail sections" }));

    expect(tabs.getAllByRole("link").map((tab) => tab.textContent)).toEqual([
      "Trails", "Activities", "Statuses", "Tags", "Condition Updates",
    ]);
    expect(tabs.getByRole("link", { name: "Statuses" })).toHaveAttribute("aria-current", "page");
    expect(mocks.backendApi).toHaveBeenCalledWith("/organizations/park-id/trail-statuses?limit=100");
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
  });

  test("does not expose the reviews module", async () => {
    render(await dashboard());
    const rail = within(screen.getByRole("navigation", { name: "Workspace modules" }));
    expect(rail.queryByRole("link", { name: "Reviews" })).not.toBeInTheDocument();
    await expect(dashboard({ module: "reviews" })).rejects.toThrow("not found");
  });

  test("exposes the backend cursor without losing the selected section", async () => {
    mockCatalogPages();
    render(await dashboard({ module: "trails", section: "tags" }));
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute("href", "/dashboard?module=trails&organization=park-id&section=tags&cursor=next-id");
    expect(screen.getByText("2 total")).toBeInTheDocument();
  });

  test("counts all catalog pages even when viewing a later page", async () => {
    mockCatalogPages();
    render(await dashboard({ module: "trails", section: "tags", cursor: "next-id" }));
    expect(mocks.backendApi).toHaveBeenNthCalledWith(2, "/organizations/park-id/condition-tags?limit=100&after=next-id");
    expect(screen.getByRole("button", { name: "Wet" })).toBeInTheDocument();
    expect(screen.getByText("2 total")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to first page" })).toBeInTheDocument();
  });

  test("shows the current list and an unavailable count if a later count page fails", async () => {
    mockCatalogPages(true);
    render(await dashboard({ module: "trails", section: "tags" }));
    expect(screen.getByRole("button", { name: "Dry" })).toBeInTheDocument();
    expect(screen.getByText("Total unavailable.")).toBeInTheDocument();
  });

  test("redirects unauthenticated users to sign in", async () => {
    mocks.backendApi.mockRejectedValueOnce(new BackendApiError("Unauthenticated", 401, undefined));
    await expect(dashboard()).rejects.toThrow("redirect:/login");
  });

  test("shows API connectivity errors without hiding the navigation", async () => {
    mocks.backendApi.mockRejectedValue(new Error("offline"));
    render(await dashboard());
    expect(screen.getByRole("alert")).toHaveTextContent("Could not connect");
    expect(screen.getByRole("navigation", { name: "Workspace modules" })).toBeInTheDocument();
  });
});