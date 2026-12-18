import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { ApiDashboard } from "@/app/dashboard/api-dashboard";

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  backendApi: vi.fn(),
  redirect: vi.fn((url: string) => { throw new Error(`redirect:${url}`); }),
  notFound: vi.fn(() => { throw new Error("not found"); }),
}));

vi.mock("@/app/actions/auth", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/src/lib/backend-api", () => ({ backendApi: mocks.backendApi }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect, notFound: mocks.notFound }));
vi.mock("@/app/components/auth/sign-out-button", () => ({ SignOutButton: () => <button>Sign out</button> }));

async function dashboard(params: Record<string, string | undefined> = {}) {
  return ApiDashboard({ searchParams: Promise.resolve(params) });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getCurrentUser.mockResolvedValue({ id: "user", email: "ranger@example.com", name: "Ranger" });
  mocks.backendApi.mockImplementation((path: string) => {
    if (path === "/organizations") return Promise.resolve([{ id: "park-id", name: { en: "Pine Park" } }]);
    if (path.includes("/trails")) return Promise.resolve([{ id: "trail-id", name: { en: "Cedar Loop" }, difficulty: "moderate" }]);
    return Promise.resolve([]);
  });
});

describe("API dashboard", () => {
  test("keeps the fixed header and module navigation outside the scrollable content", async () => {
    render(await dashboard());
    const header = screen.getByRole("banner");
    const rail = screen.getByRole("navigation", { name: "Workspace modules" });
    const main = screen.getByRole("main");

    expect(header.parentElement).toHaveClass("h-dvh");
    expect(rail).toHaveClass("shrink-0", "overflow-y-auto");
    expect(main).toHaveClass("min-h-0", "overflow-y-auto");
    expect(main).toHaveAttribute("tabindex", "0");
    expect(main).not.toContainElement(header);
    expect(main).not.toContainElement(rail);
  });

  test("loads organizations and trails from the external API", async () => {
    render(await dashboard());

    expect(mocks.backendApi).toHaveBeenCalledWith("/organizations");
    expect(mocks.backendApi).toHaveBeenCalledWith("/organizations/park-id/trails?limit=100");
    expect(screen.getByText("Cedar Loop")).toBeInTheDocument();
    expect(screen.getByText("Pine Park")).toBeInTheDocument();
  });

  test("retains all module links and displays unsupported modules as shells", async () => {
    render(await dashboard({ module: "displays" }));
    const rail = within(screen.getByRole("navigation", { name: "Workspace modules" }));

    expect(rail.getByRole("link", { name: "Trails" })).toHaveAttribute("href", "/dashboard?module=trails&organization=park-id");
    expect(rail.getByRole("link", { name: "Displays" })).toHaveAttribute("aria-current", "page");
    expect(within(screen.getByRole("main")).getByText("Coming soon")).toBeInTheDocument();
    expect(mocks.backendApi).toHaveBeenCalledTimes(1);
  });

  test("keeps trail section tabs visible and marks the active shell", async () => {
    render(await dashboard({ module: "trails", section: "conditions-reports" }));
    const tabs = within(screen.getByRole("navigation", { name: "Trail sections" }));

    expect(tabs.getAllByRole("link").map((tab) => tab.textContent)).toEqual([
      "Trails", "Usage", "Condition Updates", "Options",
    ]);
    expect(tabs.getByRole("link", { name: "Condition Updates" })).toHaveAttribute("aria-current", "page");
    expect(within(screen.getByRole("main")).getByText("Coming soon")).toBeInTheDocument();
  });

  test("redirects unauthenticated users to sign in", async () => {
    mocks.getCurrentUser.mockResolvedValue(null);
    await expect(dashboard()).rejects.toThrow("redirect:/login");
  });

  test("shows API connectivity errors without hiding the navigation", async () => {
    mocks.backendApi.mockRejectedValue(new Error("offline"));
    render(await dashboard());
    expect(screen.getByRole("alert")).toHaveTextContent("Could not connect");
    expect(screen.getByRole("navigation", { name: "Workspace modules" })).toBeInTheDocument();
  });
});