import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { InvitationView } from "@/app/components/onboarding/invitation-view";
import type { PersonalInvitation } from "@/src/lib/invitations";

const mocks = vi.hoisted(() => ({ decideInvitation: vi.fn() }));
vi.mock("@/app/actions/invitations", () => mocks);

const invitation: PersonalInvitation = {
  id: "8a11ecc3-031e-4d10-b67b-18fbbc11d052",
  organizationId: "629e4021-25fa-41d5-9ef8-d489dcc8a46d",
  organizationName: { en: "Pine Park" },
  status: "PENDING",
};

describe("invitation review", () => {
  test("opens pending invitations for review without accepting them", () => {
    render(<InvitationView state={{ kind: "list", invitations: [invitation] }} />);

    expect(screen.getByRole("link", { name: "Pine Park" })).toHaveAttribute("href", `/invite?id=${invitation.id}`);
    expect(mocks.decideInvitation).not.toHaveBeenCalled();
  });

  test("submits the selected decline decision and removes the decision buttons", async () => {
    mocks.decideInvitation.mockResolvedValueOnce("declined");
    render(<InvitationView state={{ kind: "detail", invitation }} />);
    expect(mocks.decideInvitation).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Decline invitation" }));

    expect(await screen.findByText("Invitation declined.")).toBeInTheDocument();
    const [id, , form] = mocks.decideInvitation.mock.calls[0];
    expect(id).toBe(invitation.id);
    expect(form.get("decision")).toBe("REJECTED");
    expect(screen.queryByRole("button", { name: "Accept invitation" })).not.toBeInTheDocument();
  });
});
