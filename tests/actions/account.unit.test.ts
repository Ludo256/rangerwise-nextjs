import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { authenticate, getCurrentUser, signOut } from "@/app/actions/auth";
import { createOrganization } from "@/app/actions/organization-api";
import { decideInvitation } from "@/app/actions/invitations";
import { inviteOrganizationMember, removeOrganizationMember } from "@/app/actions/organization-members";
import { proposeOrganizationRole } from "@/app/actions/organization-roles";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
  redirect: vi.fn((url: string) => { throw new Error(`redirect:${url}`); }),
}));

vi.mock("next/headers", () => ({ cookies: async () => mocks }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

const fetchApi = vi.fn();
const api = "http://localhost:3010/v1";
const tokens = { accessToken: "access-token", refreshToken: "refresh-token", expiresIn: 900 };
const idle = { status: "idle" } as const;

function credentials(mode: "signup" | "login", name: string | null = null) {
  const formData = new FormData();
  formData.set("mode", mode);
  formData.set("email", " ranger@example.com ");
  formData.set("password", "long-enough-password");
  if (name !== null) formData.set("name", name);
  return formData;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", fetchApi);
  vi.stubEnv("RANGERWISE_API_URL", "http://localhost:3010/");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("API authentication", () => {
  test("registers with displayName and keeps the token pair in HttpOnly cookies", async () => {
    fetchApi.mockResolvedValue(Response.json(tokens, { status: 201 }));

    await expect(authenticate(idle, credentials("signup", " Ranger "))).resolves.toEqual({ status: "success" });

    expect(fetchApi).toHaveBeenCalledWith(
      `${api}/auth/sign-up`,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          displayName: "Ranger",
          email: "ranger@example.com",
          password: "long-enough-password",
        }),
      }),
    );
    expect(mocks.set).toHaveBeenCalledWith("rangerwise-access-token", tokens.accessToken, expect.objectContaining({ httpOnly: true, maxAge: 900 }));
    expect(mocks.set).toHaveBeenCalledWith("rangerwise-refresh-token", tokens.refreshToken, expect.objectContaining({ httpOnly: true }));
  });

  test.each([null, "", "   ", "a".repeat(101)])(
    "rejects a missing, blank, or overlong name (%s)",
    async (name) => {
      await expect(authenticate(idle, credentials("signup", name))).resolves.toEqual({
        status: "invalid",
      });
      expect(fetchApi).not.toHaveBeenCalled();
    },
  );

  test("signs in at the token endpoint without sending a display name", async () => {
    fetchApi.mockResolvedValue(Response.json(tokens));

    await expect(authenticate(idle, credentials("login"))).resolves.toEqual({ status: "success" });
    expect(fetchApi).toHaveBeenCalledWith(`${api}/auth/token`, expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ email: "ranger@example.com", password: "long-enough-password" }),
    }));
  });

  test("gets the current display name even when the profile email is null", async () => {
    mocks.get.mockReturnValue({ value: tokens.accessToken });
    fetchApi.mockResolvedValue(Response.json({ id: "actor", displayName: "Ranger", email: null, organizations: [] }));

    await expect(getCurrentUser()).resolves.toEqual({ id: "actor", displayName: "Ranger" });
    expect(fetchApi).toHaveBeenCalledWith(`${api}/me`, expect.objectContaining({ cache: "no-store" }));
    expect(fetchApi.mock.calls[0][1].headers.get("Authorization")).toBe("Bearer access-token");
  });

  test("revokes the device session before clearing the local cookies", async () => {
    mocks.get.mockReturnValueOnce({ value: tokens.refreshToken });
    fetchApi.mockResolvedValue(new Response(null, { status: 204 }));

    await signOut();

    expect(fetchApi).toHaveBeenCalledWith(`${api}/auth/sign-out`, expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    }));
    expect(mocks.delete).toHaveBeenCalledWith("rangerwise-access-token");
    expect(mocks.delete).toHaveBeenCalledWith("rangerwise-refresh-token");
  });
});

test("creates an organization using just the name in the selected languages", async () => {
  const formData = new FormData();
  formData.set("name", " Pine Park ");
  formData.append("languages", "fr");
  formData.append("languages", "en");
  fetchApi.mockResolvedValue(Response.json({ id: "park", slug: "pine-park" }, { status: 201 }));

  await expect(createOrganization(idle, formData)).resolves.toEqual({ status: "success", organizationId: "park" });
  expect(fetchApi).toHaveBeenCalledWith(`${api}/organizations`, expect.objectContaining({
    method: "POST",
    body: JSON.stringify({ name: { fr: "Pine Park", en: "Pine Park" } }),
  }));
});

const invitationId = "8a11ecc3-031e-4d10-b67b-18fbbc11d052";
const organizationId = "629e4021-25fa-41d5-9ef8-d489dcc8a46d";

test("creates a pending invitation by email with the selected role", async () => {
  const form = new FormData();
  form.set("email", " ranger@example.test ");
  form.set("roleId", "ranger-role");
  fetchApi.mockResolvedValue(Response.json({ id: invitationId, status: "PENDING" }, { status: 201 }));
  await expect(inviteOrganizationMember("park", form)).resolves.toEqual({ invitationId });
  expect(fetchApi).toHaveBeenCalledWith(`${api}/organizations/park/members`, expect.objectContaining({
    method: "POST",
    body: JSON.stringify({ email: "ranger@example.test", roleId: "ranger-role" }),
  }));
});

test.each(["ACCEPTED", "REJECTED"] as const)("records an explicit %s decision and only redirects after acceptance", async (decision) => {
  const form = new FormData();
  form.set("decision", decision);
  fetchApi.mockResolvedValue(Response.json({ id: invitationId, organizationId, status: decision }));

  const result = decideInvitation(invitationId, "idle", form);
  if (decision === "ACCEPTED") {
    await expect(result).rejects.toThrow(`redirect:/dashboard?module=organization&organization=${organizationId}`);
  } else {
    await expect(result).resolves.toBe("declined");
    expect(mocks.redirect).not.toHaveBeenCalled();
  }
  expect(fetchApi).toHaveBeenCalledExactlyOnceWith(`${api}/me/invitations/${invitationId}/decision`, expect.objectContaining({
    method: "POST",
    body: JSON.stringify({ decision }),
  }));
});

test("does not navigate to the organization when an invitation decision is rejected by the API", async () => {
  const form = new FormData();
  form.set("decision", "ACCEPTED");
  fetchApi.mockResolvedValue(Response.json({ code: "NOT_FOUND" }, { status: 404 }));

  await expect(decideInvitation(invitationId, "idle", form)).resolves.toBe("invalid");
  expect(mocks.redirect).not.toHaveBeenCalled();
});

test("removes organization access by deactivating the membership, not the account", async () => {
  fetchApi.mockResolvedValue(Response.json({ status: "INACTIVE" }));
  await expect(removeOrganizationMember("park", "membership")).resolves.toBe("removed");
  expect(fetchApi).toHaveBeenCalledWith(`${api}/organizations/park/members/membership`, expect.objectContaining({
    method: "PATCH",
    body: JSON.stringify({ status: "INACTIVE" }),
  }));
});

test("submits role creates, edits, and deletions without publishing", async () => {
  const content = {
    name: { en: "Ranger" }, description: null, hierarchyIndex: 2,
    permissions: { trails: { read: "any" }, admin: { "members.read": true } },
  };
  const target = { id: "role", revisionId: "published" };
  fetchApi.mockImplementation(() => Response.json({ approvalStatus: "DRAFT" }, { status: 201 }));

  await expect(proposeOrganizationRole("park", null, content)).resolves.toEqual({ status: "submitted" });
  await expect(proposeOrganizationRole("park", target, content)).resolves.toEqual({ status: "submitted" });
  await expect(proposeOrganizationRole("park", target, null)).resolves.toEqual({ status: "submitted" });
  expect(fetchApi.mock.calls.map(([url, options]) => [url, options.method, JSON.parse(options.body)])).toEqual([
    [`${api}/organizations/park/roles`, "POST", { content }],
    [`${api}/organizations/park/roles/role`, "PATCH", { expectedBaseRevisionId: "published", content }],
    [`${api}/organizations/park/roles/role`, "DELETE", { expectedBaseRevisionId: "published" }],
  ]);
});

test("publishes a role edit atomically against the version being edited", async () => {
  const content = { name: { en: "Ranger" }, description: null, hierarchyIndex: 2, permissions: {} };
  const target = { id: "role", revisionId: "published" };
  fetchApi.mockResolvedValueOnce(Response.json({
    items: [{ kind: "role", approvalStatus: "APPROVED", publishedId: "new-revision" }],
  }, { status: 201 }));
  await expect(proposeOrganizationRole("park", target, content, true)).resolves.toEqual({ status: "published" });
  expect(fetchApi).toHaveBeenCalledExactlyOnceWith(`${api}/organizations/park/batch`, expect.objectContaining({
    method: "POST",
    body: JSON.stringify({
      publish: true,
      operations: [{ kind: "role", operation: "UPDATE", entityId: "role", expectedBaseRevisionId: "published", content }],
    }),
  }));
});

test("does not fall back to a draft if atomic publication is rejected", async () => {
  fetchApi.mockResolvedValueOnce(Response.json({ code: "FORBIDDEN" }, { status: 403 }));
  await expect(proposeOrganizationRole("park", null, {
    name: { en: "Ranger" }, description: null, hierarchyIndex: 2, permissions: {},
  }, true)).resolves.toEqual({ status: "forbidden" });
  expect(fetchApi).toHaveBeenCalledTimes(1);
});
