import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { authenticate, getCurrentUser, signOut } from "@/app/actions/auth";
import { createOrganization } from "@/app/actions/organization-api";
import { addOrganizationMember, removeOrganizationMember } from "@/app/actions/organization-members";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: async () => mocks }));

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

test("adds an existing account by email with the selected role", async () => {
  const form = new FormData();
  form.set("email", " ranger@example.test ");
  form.set("roleId", "ranger-role");
  fetchApi.mockResolvedValue(Response.json({ status: "ACTIVE" }, { status: 201 }));
  await expect(addOrganizationMember("park", form)).resolves.toBe("added");
  expect(fetchApi).toHaveBeenCalledWith(`${api}/organizations/park/members`, expect.objectContaining({
    method: "POST",
    body: JSON.stringify({ email: "ranger@example.test", roleId: "ranger-role" }),
  }));
});

test("removes organization access by deactivating the membership, not the account", async () => {
  fetchApi.mockResolvedValue(Response.json({ status: "INACTIVE" }));
  await expect(removeOrganizationMember("park", "membership")).resolves.toBe("removed");
  expect(fetchApi).toHaveBeenCalledWith(`${api}/organizations/park/members/membership`, expect.objectContaining({
    method: "PATCH",
    body: JSON.stringify({ status: "INACTIVE" }),
  }));
});
