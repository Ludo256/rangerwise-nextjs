import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { TrailUsageAssignments, TrailUsageOptions } from "@/app/components/trails/trail-usages";
import { ToastProvider } from "@/app/components/shared/toast";
import { updateUsage, updateUsageAssignment } from "@/app/actions/trails/usages";

vi.mock("@/app/actions/trails/usages", () => ({
  updateUsage: vi.fn(),
  updateUsageAssignment: vi.fn(),
}));

const usage = { id: "usage", en: "Cycling", fr: "Vélo", iconSvg: '<svg xmlns="http://www.w3.org/2000/svg"/>' };
const assignment = { trailId: "trail", usageId: "usage", commentEn: "No snow", commentFr: "Sans neige" };

beforeEach(() => vi.resetAllMocks());

describe("trail usage editor", () => {
  test("shows a selected usage editor and restricts editing controls", () => {
    const { rerender } = render(<TrailUsageOptions tenantId="tenant" languages={["en", "fr"]} usages={[usage]} canCreate={false} canUpdate={false} canDelete={false} />, { wrapper: ToastProvider });
    expect(screen.getByRole("heading", { name: "Cycling" })).toBeInTheDocument();
    expect(screen.queryByText("Add usage")).not.toBeInTheDocument();
    expect(screen.queryByText("Edit")).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Name \(English\)/)).not.toBeInTheDocument();
    rerender(<TrailUsageOptions tenantId="tenant" languages={["en", "fr"]} usages={[usage]} canCreate canUpdate canDelete />);
    expect(screen.getByLabelText(/Name \(English\)/)).toHaveValue("Cycling");
    expect(screen.getByLabelText("Name (English)")).toBeRequired();
    expect(screen.getByLabelText("Name (French)")).toBeRequired();
    expect(screen.getByLabelText(/SVG icon/)).toHaveAttribute("accept", ".svg,image/svg+xml");
    fireEvent.click(screen.getByRole("button", { name: "Add usage" }));
    expect(screen.getByRole("heading", { name: "Add usage" })).toBeInTheDocument();
    expect(screen.getByLabelText(/Name \(English\)/)).toHaveValue("");
  });

  test("filters usages and changes the editor when a different usage is selected", () => {
    const hiking = { id: "hiking", en: "Hiking", fr: "Randonnée", iconSvg: null };
    render(<TrailUsageOptions tenantId="tenant" languages={["en", "fr"]} usages={[usage, hiking]} canCreate canUpdate canDelete />, { wrapper: ToastProvider });
    fireEvent.click(screen.getByRole("button", { name: /Hiking/ }));
    expect(screen.getByLabelText(/Name \(English\)/)).toHaveValue("Hiking");
    fireEvent.change(screen.getByRole("searchbox", { name: "Search usages" }), { target: { value: "vélo" } });
    expect(screen.getByRole("button", { name: /Cycling/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Hiking/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Cycling/ }));
    expect(screen.getByLabelText(/Name \(English\)/)).toHaveValue("Cycling");
    fireEvent.change(screen.getByRole("searchbox", { name: "Search usages" }), { target: { value: "canoe" } });
    expect(screen.getByText("No usages match your search.")).toBeInTheDocument();
  });

  test("shows assigned comments and only offers edits to trail editors", () => {
    const { rerender } = render(<TrailUsageAssignments tenantId="tenant" trailId="trail" languages={["en", "fr"]} usages={[usage]} assignments={[assignment]} canUpdate={false} />, { wrapper: ToastProvider });
    expect(screen.getByRole("button", { name: "Cycling" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("No snow").closest('[aria-hidden="true"]')).toHaveAttribute("inert");
    fireEvent.click(screen.getByRole("button", { name: "Cycling" }));
    expect(screen.getByText("No snow")).toBeVisible();
    expect(screen.queryByText("Remove usage")).not.toBeInTheDocument();
    rerender(<TrailUsageAssignments tenantId="tenant" trailId="trail" languages={["en", "fr"]} usages={[usage]} assignments={[assignment]} canUpdate />);
    const list = screen.getByRole("list");
    expect(within(list).getByLabelText(/Comment \(English\)/)).toHaveValue("No snow");
    expect(within(list).getByLabelText(/Comment \(French\)/)).toHaveValue("Sans neige");
    expect(within(list).getByLabelText(/Comment \(English\)/)).toHaveAttribute("type", "text");
    expect(within(list).getByLabelText(/Comment \(English\)/)).not.toBeRequired();
    expect(within(list).getByLabelText(/Comment \(French\)/)).not.toBeRequired();
    expect(screen.queryByText("Optional. If provided, translate the comment into every required language.")).not.toBeInTheDocument();
    expect(within(list).getByRole("button", { name: "Remove usage" })).toBeInTheDocument();
    fireEvent.change(within(list).getByLabelText(/Comment \(English\)/), { target: { value: "Updated comment" } });
    fireEvent.click(screen.getByRole("button", { name: "Cycling" }));
    expect(within(list).getByLabelText(/Comment \(English\)/).closest('[aria-hidden="true"]')).toHaveAttribute("inert");
    expect(screen.queryByRole("button", { name: "Remove usage" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cycling" }));
    expect(within(list).getByLabelText(/Comment \(English\)/)).toHaveValue("Updated comment");
  });

  test("selects an activity with the themed control and submits its id", async () => {
    vi.mocked(updateUsageAssignment).mockResolvedValue({ status: "success" });
    const scrollIntoView = Object.getOwnPropertyDescriptor(Element.prototype, "scrollIntoView");
    Object.defineProperty(Element.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });
    try {
      render(<TrailUsageAssignments tenantId="tenant" trailId="trail" languages={["en", "fr"]} usages={[usage]} assignments={[]} canUpdate />, { wrapper: ToastProvider });
      const selector = screen.getByRole("combobox", { name: "Select an activity" });
      const add = screen.getByRole("button", { name: "Add usage" });
      expect(selector.tagName).toBe("BUTTON");
      expect(add).toBeDisabled();
      fireEvent.keyDown(selector, { key: "ArrowDown" });
      fireEvent.click(await screen.findByRole("option", { name: "Cycling" }));
      expect(add).toBeEnabled();
      fireEvent.click(add);
      await waitFor(() => expect(updateUsageAssignment).toHaveBeenCalledOnce());
      const data = vi.mocked(updateUsageAssignment).mock.calls[0][1];
      expect(data.get("usageId")).toBe("usage");
      expect(data.get("kind")).toBe("add");
      await waitFor(() => expect(add).toBeDisabled());
    } finally {
      if (scrollIntoView) Object.defineProperty(Element.prototype, "scrollIntoView", scrollIntoView);
      else Reflect.deleteProperty(Element.prototype, "scrollIntoView");
    }
  });

  test("explains invalid comment translations without losing typed comments", async () => {
    vi.mocked(updateUsageAssignment).mockResolvedValue({ status: "invalid" });
    render(<TrailUsageAssignments tenantId="tenant" trailId="trail" languages={["en", "fr"]} usages={[usage]} assignments={[assignment]} canUpdate />, { wrapper: ToastProvider });
    fireEvent.click(screen.getByRole("button", { name: "Cycling" }));
    fireEvent.change(screen.getByLabelText("Comment (French)"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save comment" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("translate them into every required language");
    expect(screen.getByLabelText("Comment (English)")).toHaveValue("No snow");
    expect(screen.getByLabelText("Comment (French)")).toHaveValue("");
    expect(screen.queryByText(/SVG icons may contain/)).not.toBeInTheDocument();
  });

  test("reports a usage save in a toast and keeps save and delete together", async () => {
    vi.mocked(updateUsage).mockResolvedValue({ status: "success" });
    render(<TrailUsageOptions tenantId="tenant" languages={["en", "fr"]} usages={[usage]} canCreate canUpdate canDelete />, { wrapper: ToastProvider });
    const save = screen.getByRole("button", { name: "Save usage" });
    expect(save.parentElement).toContainElement(screen.getByRole("button", { name: "Delete usage" }));
    fireEvent.click(save);
    await waitFor(() => expect(updateUsage).toHaveBeenCalledOnce());
    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent("Trail usage saved.");
    expect(screen.getByRole("region", { name: "Usage details" })).not.toContainElement(status);
  });

  test("allows empty comments and shows a toast after saving", async () => {
    vi.mocked(updateUsageAssignment).mockResolvedValue({ status: "success" });
    render(<TrailUsageAssignments tenantId="tenant" trailId="trail" languages={["en", "fr"]} usages={[usage]} assignments={[assignment]} canUpdate />, { wrapper: ToastProvider });
    fireEvent.click(screen.getByRole("button", { name: "Cycling" }));
    fireEvent.change(screen.getByLabelText("Comment (English)"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Comment (French)"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save comment" }));
    await waitFor(() => expect(updateUsageAssignment).toHaveBeenCalledOnce());
    const data = vi.mocked(updateUsageAssignment).mock.calls[0][1];
    expect(data.get("en")).toBe("");
    expect(data.get("fr")).toBe("");
    expect(await screen.findByRole("status")).toHaveTextContent("Usage comment saved.");
  });

  test("preserves existing multiline comments until they are edited", async () => {
    vi.mocked(updateUsageAssignment).mockResolvedValue({ status: "success" });
    const multiline = { ...assignment, commentEn: "First line\nSecond line" };
    render(<TrailUsageAssignments tenantId="tenant" trailId="trail" languages={["en", "fr"]} usages={[usage]} assignments={[multiline]} canUpdate />, { wrapper: ToastProvider });
    fireEvent.click(screen.getByRole("button", { name: "Cycling" }));
    expect(screen.getByLabelText("Comment (English)")).toHaveValue("First line Second line");
    fireEvent.click(screen.getByRole("button", { name: "Save comment" }));
    await waitFor(() => expect(updateUsageAssignment).toHaveBeenCalledOnce());
    expect(vi.mocked(updateUsageAssignment).mock.calls[0][1].get("en")).toBe("First line\nSecond line");
  });
});
