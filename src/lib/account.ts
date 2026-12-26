import "server-only";
import { backendApi, BackendApiError } from "@/src/lib/backend-api";

export type AccountProfile = {
  id: string;
  displayName: string;
  organizations: {
    organizationId: string;
    slug: string;
    name: Record<string, string>;
    languages: string[];
    membershipId: string;
    hierarchyIndex: number;
    permissions: {
      admin?: Record<string, boolean>;
      roles?: { create?: string; update?: string; delete?: string; approve?: string };
    };
  }[];
};

export async function getCurrentProfile(): Promise<AccountProfile | null> {
  try {
    const profile = await backendApi<AccountProfile>("/me");
    if (typeof profile?.id !== "string" || typeof profile.displayName !== "string" ||
        !Array.isArray(profile.organizations) || !profile.organizations.every((organization) =>
          typeof organization?.organizationId === "string" && typeof organization.slug === "string" &&
          organization.name && typeof organization.name === "object" && !Array.isArray(organization.name) &&
          Object.values(organization.name).every((name) => typeof name === "string") &&
          Array.isArray(organization.languages) && organization.languages.length > 0 &&
          organization.languages.every((language) => typeof language === "string" && language.length > 0),
        )) {
      throw new Error("Invalid account profile response");
    }
    return profile;
  } catch (error) {
    if (error instanceof BackendApiError && error.status === 401) return null;
    throw error;
  }
}
