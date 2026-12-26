import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { TrailManager } from "@/app/components/trails/trail-manager";

const mocks = vi.hoisted(() => ({ save: vi.fn(), remove: vi.fn() }));
vi.mock("@/app/actions/trail-management", () => ({
  saveTrailItem: mocks.save, deleteTrailItem: mocks.remove,
}));

const muddy = { id: "one", revisionId: "muddy-version", name: { en: "Muddy", fr: "Boueux" } };
const icy = { id: "two", revisionId: "icy-version", name: { en: "Icy" } };

beforeEach(() => {
  vi.resetAllMocks();
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value(this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value(this: HTMLDialogElement) { this.removeAttribute("open"); } });
});

test("proposes a translated status without adding it to the published list", async () => {
  mocks.save.mockResolvedValue({ status: "submitted" });
  render(<TrailManager organizationId="park" section="statuses" items={[]} requiredLocales={["en", "fr"]} totalCount={0} nextHref={null} firstHref={null} />);
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  const editor = screen.getByRole("region", { name: "New item" });
  fireEvent.change(within(editor).getByLabelText("Name (en)"), { target: { value: "Open" } });
  fireEvent.change(within(editor).getByLabelText("Name (fr)"), { target: { value: "Ouvert" } });
  fireEvent.click(within(editor).getByRole("button", { name: "Propose new item" }));
  await waitFor(() => expect(mocks.save).toHaveBeenCalledWith(expect.objectContaining({ organizationId: "park", section: "statuses", names: { en: "Open", fr: "Ouvert" } })));
  expect(await screen.findByRole("status")).toHaveTextContent("Proposal submitted. The published list hasn’t changed.");
  expect(screen.getByText("No published items yet.")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /reviews/i })).not.toBeInTheDocument();
});

test("selects an item for inline editing and protects unsaved changes", () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  render(<TrailManager organizationId="park" section="tags" items={[muddy, icy]} requiredLocales={["en"]} totalCount={8} nextHref="/next" firstHref={null} />);
  expect(screen.getByText("8 total")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Muddy" }));
  expect(screen.getByRole("button", { name: "Muddy" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByLabelText("Name (en)")).toHaveValue("Muddy");
  expect(screen.getByRole("button", { name: "Propose changes" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Propose deletion" })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Name (en)"), { target: { value: "Wet" } });
  fireEvent.click(screen.getByRole("button", { name: "Icy" }));
  expect(confirm).toHaveBeenCalled();
  expect(screen.getByLabelText("Name (en)")).toHaveValue("Wet");
  confirm.mockReturnValue(true);
  fireEvent.click(screen.getByRole("button", { name: "Icy" }));
  expect(screen.getByLabelText("Name (en)")).toHaveValue("Icy");
  confirm.mockRestore();
});

test("proposes a rename against the selected published version and keeps other translations", async () => {
  mocks.save.mockResolvedValue({ status: "submitted" });
  render(<TrailManager organizationId="park" section="tags" items={[muddy]} requiredLocales={["en"]} totalCount={1} nextHref={null} firstHref={null} />);
  fireEvent.click(screen.getByRole("button", { name: "Muddy" }));
  fireEvent.change(screen.getByLabelText("Name (en)"), { target: { value: "Wet" } });
  fireEvent.click(screen.getByRole("button", { name: "Propose changes" }));
  await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({
    organizationId: "park",
    item: { id: muddy.id, revisionId: muddy.revisionId },
    section: "tags",
    names: { en: "Wet", fr: "Boueux" },
  }));
  expect(await screen.findByRole("status")).toHaveTextContent("Proposal submitted.");
  expect(screen.getByRole("button", { name: "Muddy" })).toBeInTheDocument();
});

test("proposes deletion only after confirmation and leaves the published item in place", async () => {
  mocks.remove.mockResolvedValue({ status: "submitted" });
  render(<TrailManager organizationId="park" section="tags" items={[icy]} requiredLocales={["en"]} totalCount={1} nextHref={null} firstHref={null} />);
  fireEvent.click(screen.getByRole("button", { name: "Icy" }));
  fireEvent.click(screen.getByRole("button", { name: "Propose deletion" }));
  expect(mocks.remove).not.toHaveBeenCalled();
  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByText("This item stays published until the deletion is approved.")).toBeInTheDocument();
  fireEvent.click(dialog.getByRole("button", { name: "Propose deletion" }));
  await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith("park", "tags", { id: icy.id, revisionId: icy.revisionId }));
  expect(await screen.findByRole("status")).toHaveTextContent("Proposal submitted.");
  expect(screen.getByRole("button", { name: "Icy" })).toBeInTheDocument();
});
