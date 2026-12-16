import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { TrailModule } from "@/app/components/trails/trail-forms";
import { ToastProvider } from "@/app/components/shared/toast";
import { updateTrail } from "@/app/actions/trails/trails";
import type { Trail } from "@/src/services/trails/trails";

vi.mock("@/app/actions/trails/trails", () => ({ updateTrail: vi.fn() }));
vi.mock("@/app/actions/trails/usages", () => ({ updateUsage: vi.fn(), updateUsageAssignment: vi.fn() }));

const trail: Trail = {
  id: "trail", parentId: null, en: "Forest", fr: "Forêt",
  difficulty: "easy", dogsAllowed: true, isPublic: false,
};

describe("trail editor", () => {
  test("switches trails without duplicate keys and resets both editors", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const other: Trail = { ...trail, id: "other", en: "Lakeside", fr: "Lac" };
      const usage = { id: "usage", en: "Cycling", fr: "Vélo", iconSvg: null };
      const assignments = [
        { trailId: trail.id, usageId: usage.id, commentEn: "Forest comment", commentFr: "Forêt" },
        { trailId: other.id, usageId: usage.id, commentEn: "Lake comment", commentFr: "Lac" },
      ];
      render(<TrailModule tenantId="tenant" languages={["en", "fr"]} trails={[trail, other]} usages={[usage]} assignments={assignments} canCreate canUpdate canDelete />, { wrapper: ToastProvider });
      expect(screen.getByLabelText("Comment (English)")).toHaveValue("Forest comment");
      fireEvent.click(screen.getByRole("button", { name: "Lakeside" }));
      expect(screen.getByLabelText(/Name \(English\)/)).toHaveValue("Lakeside");
      expect(screen.getByLabelText("Comment (English)")).toHaveValue("Lake comment");
      expect(consoleError.mock.calls.flat().join(" ")).not.toContain("same key");
    } finally {
      consoleError.mockRestore();
    }
  });

  test("places editable trail details and action buttons before usage assignments", () => {
    render(<TrailModule tenantId="tenant" languages={["en", "fr"]} trails={[trail]} usages={[]} assignments={[]} canCreate canUpdate canDelete />, { wrapper: ToastProvider });
    const details = screen.getByRole("region", { name: "Trail details" });
    const name = within(details).getByLabelText(/Name \(English\)/);
    const usage = within(details).getByRole("heading", { name: "Trail usages" });
    const save = within(details).getByRole("button", { name: "Save trail" });
    expect(name).toHaveValue("Forest");
    expect(within(details).getByLabelText("Name (English)")).toBeRequired();
    expect(within(details).getByLabelText("Name (French)")).toBeRequired();
    expect(name.compareDocumentPosition(usage) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(save.parentElement).toContainElement(within(details).getByRole("button", { name: "Archive trail" }));
    expect(save.compareDocumentPosition(usage) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(details).queryByText(/Public trail pages show/)).not.toBeInTheDocument();
    expect(within(details).queryByText(/^Parent trail:/)).not.toBeInTheDocument();
  });

  test("shows a toast rather than an inline success message after saving", async () => {
    vi.mocked(updateTrail).mockResolvedValueOnce({ status: "success" });
    render(<TrailModule tenantId="tenant" languages={["en", "fr"]} trails={[trail]} usages={[]} assignments={[]} canCreate canUpdate canDelete />, { wrapper: ToastProvider });
    fireEvent.click(screen.getByRole("button", { name: "Save trail" }));
    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent("Trail saved.");
    expect(screen.getByRole("region", { name: "Trail details" })).not.toContainElement(status);
  });

  test("retains read-only information without edit permission", () => {
    render(<TrailModule tenantId="tenant" languages={["en", "fr"]} trails={[trail]} usages={[]} assignments={[]} canCreate={false} canUpdate={false} canDelete={false} />, { wrapper: ToastProvider });
    const details = screen.getByRole("region", { name: "Trail details" });
    expect(within(details).getByText(/Parent trail:/)).toBeInTheDocument();
    expect(within(details).queryByRole("button", { name: "Save trail" })).not.toBeInTheDocument();
  });
});
