import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { Collapsible } from "@/app/components/shared/collapsible";

describe("Collapsible", () => {
  test("toggles accessible content without discarding edited values", () => {
    render(<Collapsible title="Activity" icon={<span data-testid="icon" />}>
      <label>Comment<input defaultValue="Initial" /></label>
      <button type="button">Save</button>
    </Collapsible>);
    const trigger = screen.getByRole("button", { name: "Activity" });
    const content = document.getElementById(trigger.getAttribute("aria-controls")!);
    expect(trigger).toContainElement(screen.getByTestId("icon"));
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(content).toHaveAttribute("aria-hidden", "true");
    expect(content).toHaveAttribute("inert");
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(content).toHaveAttribute("data-expanded", "true");
    expect(content).not.toHaveAttribute("inert");
    fireEvent.change(screen.getByLabelText("Comment"), { target: { value: "Edited" } });
    fireEvent.click(trigger);
    fireEvent.click(trigger);
    expect(screen.getByLabelText("Comment")).toHaveValue("Edited");
  });

  test("keeps multiple instances independent with unique content ids", () => {
    render(<>
      <Collapsible title="First">First content</Collapsible>
      <Collapsible title="Second">Second content</Collapsible>
    </>);
    const first = screen.getByRole("button", { name: "First" });
    const second = screen.getByRole("button", { name: "Second" });
    expect(first.getAttribute("aria-controls")).not.toBe(second.getAttribute("aria-controls"));
    fireEvent.click(first);
    expect(first).toHaveAttribute("aria-expanded", "true");
    expect(second).toHaveAttribute("aria-expanded", "false");
  });
});
