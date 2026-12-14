import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { TrailUsageAssignments, TrailUsageOptions } from "@/app/components/trail-usages";

vi.mock("@/app/actions/trails/usages", () => ({
  updateUsage: vi.fn(),
  updateUsageAssignment: vi.fn(),
}));

const usage = { id: "usage", en: "Cycling", fr: "Vélo", iconSvg: '<svg xmlns="http://www.w3.org/2000/svg"/>' };
const assignment = { trailId: "trail", usageId: "usage", commentEn: "No snow", commentFr: "Sans neige" };

describe("trail usage editor", () => {
  test("shows the option icon and restricts editing controls", () => {
    const { rerender } = render(<TrailUsageOptions tenantId="tenant" languages={["en", "fr"]} usages={[usage]} canCreate={false} canUpdate={false} canDelete={false} />);
    expect(screen.getByText("Cycling")).toBeInTheDocument();
    expect(screen.queryByText("Add usage")).not.toBeInTheDocument();
    expect(screen.queryByText("Edit")).not.toBeInTheDocument();
    rerender(<TrailUsageOptions tenantId="tenant" languages={["en", "fr"]} usages={[usage]} canCreate canUpdate canDelete />);
    fireEvent.click(screen.getByText("Add usage"));
    expect(screen.getAllByLabelText(/SVG icon/)[0]).toHaveAttribute("accept", ".svg,image/svg+xml");
    expect(screen.getByText("Edit")).toBeInTheDocument();
  });

  test("shows assigned comments and only offers edits to trail editors", () => {
    const { rerender } = render(<TrailUsageAssignments tenantId="tenant" trailId="trail" languages={["en", "fr"]} usages={[usage]} assignments={[assignment]} canUpdate={false} />);
    expect(screen.getByText("No snow")).toBeInTheDocument();
    expect(screen.queryByText("Remove usage")).not.toBeInTheDocument();
    rerender(<TrailUsageAssignments tenantId="tenant" trailId="trail" languages={["en", "fr"]} usages={[usage]} assignments={[assignment]} canUpdate />);
    const list = screen.getByRole("list");
    expect(within(list).getByLabelText(/Comment \(English\)/)).toHaveValue("No snow");
    expect(within(list).getByLabelText(/Comment \(French\)/)).toHaveValue("Sans neige");
    expect(within(list).getByRole("button", { name: "Remove usage" })).toBeInTheDocument();
  });
});
