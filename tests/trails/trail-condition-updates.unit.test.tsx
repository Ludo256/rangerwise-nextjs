import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { TrailConditionUpdates } from "@/app/components/trails/trail-condition-reports";
import { LocaleProvider } from "@/app/components/shared/locale-provider";
import { createTrailConditionUpdate } from "@/app/actions/trails/condition-updates";
import type { TrailConditionUpdateData } from "@/src/services/trails/trail-condition-updates";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/app/actions/trails/condition-updates", () => ({ createTrailConditionUpdate: vi.fn() }));

const trail = { id: "trail", parentId: null, en: "Forest", fr: "Forêt", isPublic: false };
const data: TrailConditionUpdateData = {
  invalidSelection: false,
  trails: [trail],
  selectedTrail: null,
  currentConditions: [],
  statuses: [{ id: "status", en: "Open", fr: "Ouvert" }],
  conditionTags: [{ id: "tag", en: "Muddy", fr: "Boueux" }],
  updates: [],
  canCreate: true,
};

describe("trail condition updates", () => {
  test("places selected trails at the top of the right column", () => {
    render(<TrailConditionUpdates tenantId="tenant" data={data} />);
    const allTrails = screen.getByRole("region", { name: "All trails" });
    const selectedPanel = screen.getByRole("heading", { name: "Selected trails" }).parentElement?.parentElement;
    const updateForm = screen.getByRole("combobox", { name: "Status" }).closest("section");
    const rightColumn = selectedPanel?.parentElement;
    expect(allTrails.parentElement?.nextElementSibling).toBe(rightColumn);
    expect(rightColumn?.firstElementChild).toBe(selectedPanel);
    expect(selectedPanel?.nextElementSibling).toBe(updateForm);
  });

  test("starts with no selection and preserves explicit trail selections", () => {
    replace.mockClear();
    const { unmount } = render(<TrailConditionUpdates tenantId="tenant" data={data} />);
    expect(screen.getByRole("checkbox", { name: "Forest" })).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Confirm current conditions" })).toBeDisabled();
    expect(screen.getByText("Select exactly one trail to view its report history.")).toBeInTheDocument();
    unmount();

    render(<TrailConditionUpdates tenantId="tenant" data={{ ...data, selectedTrail: trail }} />);
    expect(screen.getAllByRole("checkbox", { name: "Forest" })).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Confirm current conditions" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(screen.getByRole("checkbox", { name: "Forest" })).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Confirm current conditions" })).toBeDisabled();
    expect(replace).toHaveBeenCalledWith(
      "/dashboard?module=trails&section=conditions-reports&organization=tenant",
      { scroll: false },
    );
  });

  test("summarizes current statuses and labels for the selected trails", () => {
    const second = { ...trail, id: "second", en: "Lake" };
    const third = { ...trail, id: "third", en: "Hill" };
    const fourth = { ...trail, id: "fourth", en: "River" };
    render(<TrailConditionUpdates tenantId="tenant" data={{
      ...data,
      trails: [trail, second, third, fourth],
      statuses: [...data.statuses, { id: "closed", en: "Closed", fr: "Fermé" }],
      conditionTags: [...data.conditionTags, { id: "snow", en: "Snow", fr: "Neige" }],
      currentConditions: [
        { trailId: trail.id, statusId: "status", conditionTagIds: ["tag", "snow"] },
        { trailId: second.id, statusId: "status", conditionTagIds: ["tag"] },
        { trailId: third.id, statusId: "closed", conditionTagIds: [] },
      ],
    }} />);
    const panel = screen.getByRole("heading", { name: "Selected trails" }).parentElement!.parentElement!;
    expect(within(panel).queryByRole("heading", { name: "Current conditions" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Select all trails" }));
    expect(within(panel).getByText("Open (2)")).toBeInTheDocument();
    expect(within(panel).getByText("Closed")).toBeInTheDocument();
    expect(within(panel).getByText("Muddy (2)")).toBeInTheDocument();
    expect(within(panel).getByText("Snow")).toBeInTheDocument();
    expect(within(panel).getByText("No current status")).toBeInTheDocument();
    fireEvent.click(within(panel).getByRole("checkbox", { name: "Forest" }));
    expect(within(panel).getByText("Open")).toBeInTheDocument();
    expect(within(panel).getByText("Muddy")).toBeInTheDocument();
    expect(within(panel).queryByText("Snow")).not.toBeInTheDocument();
    fireEvent.click(within(panel).getByRole("button", { name: "Clear selection" }));
    expect(within(panel).queryByRole("heading", { name: "Current conditions" })).not.toBeInTheDocument();
  });

  test("localizes summaries and counts trails without a current status", () => {
    const second = { ...trail, id: "second", en: "Lake", fr: "Lac" };
    const third = { ...trail, id: "third", en: "Hill", fr: "Colline" };
    render(<LocaleProvider locale="fr"><TrailConditionUpdates tenantId="tenant" data={{
      ...data,
      trails: [trail, second, third],
      currentConditions: [{ trailId: trail.id, statusId: "status", conditionTagIds: ["tag"] }],
    }} /></LocaleProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Sélectionner tous les sentiers" }));
    const panel = screen.getByRole("heading", { name: "Sentiers sélectionnés" }).parentElement!.parentElement!;
    expect(within(panel).getByText("Ouvert")).toBeInTheDocument();
    expect(within(panel).getByText("Boueux")).toBeInTheDocument();
    expect(within(panel).getByText("Aucun statut actuel (2)")).toBeInTheDocument();
  });

  test("refreshes the summary when updated condition data arrives", () => {
    const { rerender } = render(<TrailConditionUpdates tenantId="tenant" data={{
      ...data,
      selectedTrail: trail,
      currentConditions: [{ trailId: trail.id, statusId: "status", conditionTagIds: ["tag"] }],
    }} />);
    const panel = screen.getByRole("heading", { name: "Selected trails" }).parentElement!.parentElement!;
    expect(within(panel).getByText("Muddy")).toBeInTheDocument();
    rerender(<TrailConditionUpdates tenantId="tenant" data={{
      ...data,
      selectedTrail: trail,
      currentConditions: [{ trailId: trail.id, statusId: "status", conditionTagIds: [] }],
    }} />);
    expect(within(panel).queryByText("Muddy")).not.toBeInTheDocument();
    expect(within(panel).getByText("No additional condition labels.")).toBeInTheDocument();
  });

  test("uses themed dropdowns and submits the selected status and condition operation", async () => {
    const scrollIntoView = Object.getOwnPropertyDescriptor(Element.prototype, "scrollIntoView");
    Object.defineProperty(Element.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });
    vi.mocked(createTrailConditionUpdate).mockResolvedValueOnce({ status: "success", count: 1 });
    try {
      render(<TrailConditionUpdates tenantId="tenant" data={data} />);
      const status = screen.getByRole("combobox", { name: "Status" });
      const conditions = screen.getByRole("combobox", { name: "Condition labels" });
      expect(status.tagName).toBe("BUTTON");
      expect(conditions.tagName).toBe("BUTTON");
      const form = status.closest("form");
      expect(form).not.toBeNull();
      expect(new FormData(form!).get("statusId")).toBe("");
      expect(new FormData(form!).get("conditionOperation")).toBe("keep");

      fireEvent.click(screen.getByRole("checkbox", { name: "Forest" }));
      fireEvent.keyDown(status, { key: "ArrowDown" });
      fireEvent.click(await screen.findByRole("option", { name: "Open" }));
      fireEvent.keyDown(conditions, { key: "ArrowDown" });
      fireEvent.click(await screen.findByRole("option", { name: "Add selected labels" }));
      fireEvent.click(screen.getByRole("checkbox", { name: "Muddy" }));
      fireEvent.click(screen.getByRole("button", { name: "Publish update" }));

      await waitFor(() => expect(createTrailConditionUpdate).toHaveBeenCalledOnce());
      const submitted = vi.mocked(createTrailConditionUpdate).mock.calls[0][1];
      expect(submitted.getAll("trailIds")).toEqual(["trail"]);
      expect(submitted.get("statusId")).toBe("status");
      expect(submitted.get("conditionOperation")).toBe("add");
      expect(submitted.getAll("conditionIds")).toEqual(["tag"]);
    } finally {
      if (scrollIntoView) Object.defineProperty(Element.prototype, "scrollIntoView", scrollIntoView);
      else Reflect.deleteProperty(Element.prototype, "scrollIntoView");
    }
  });
});
