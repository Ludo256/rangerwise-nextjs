import { describe, expect, test, vi } from "vitest";
import { getMocks } from "../trails/helpers/option-action-mocks";
import { optionIntegrationFixture } from "../trails/helpers/trail-options.integration";
import { createOnboardingOrganization } from "@/app/actions/organizations";
import { changeOrganization, getOrganizationView } from "@/src/services/organizations";
import { changeCustomRole } from "@/src/services/roles";
import { permissionKeys } from "@/src/lib/role-permissions";
import { isSafeSvgIcon } from "@/src/lib/svg-icon";
import { changeTrailOption, getTrailOptions } from "@/src/services/trails/trail-options";
import { changeUsage, getUsageData } from "@/src/services/trails/trail-usages";
import * as organizationCollection from "@/app/api/organizations/route";

describe.skipIf(!process.env.TEST_DATABASE_URL && !process.env.CI)("organization creation onboarding", () => {
  const mocks = getMocks();
  const fixture = optionIntegrationFixture("status");

  test.each([["en"], ["fr"], ["en", "fr"]])("creates an organization with selected languages %j", async (...languages) => {
    const form = new FormData();
    form.set("name", " Mountain ");
    for (const language of languages) form.append("languages", language);
    const result = await createOnboardingOrganization({ status: "idle" }, form);
    expect(result.status).toBe("success");
    if (result.status !== "success") throw new Error("Expected successful creation");
    const [organization] = await fixture.db`select name, target_languages from organizations where id = ${result.organizationId}`;
    expect(organization.name).toBe("Mountain");
    expect(organization.target_languages).toEqual(languages);
    const view = await getOrganizationView("owner", result.organizationId);
    expect(view.invalidSelection).toBe(false);
    expect(view.organizations.length).toBeGreaterThan(1);
    expect(view.selected).toMatchObject({ id: result.organizationId, name: "Mountain", isOwner: true, languages });
    const roles = view.selected?.roles ?? [];
    expect(roles).toHaveLength(2);
    const administrator = roles.find((role) => role.en === "Administrator");
    const staff = roles.find((role) => role.en === "Staff");
    expect(administrator).toMatchObject({ fr: "Administrateur" });
    expect(staff).toMatchObject({ fr: "Personnel" });
    if (!administrator || !staff) throw new Error("Expected both starter roles");
    for (const key of permissionKeys) {
      expect(administrator[key], key).toBe(
        ["organizations_update", "organizations_manage_required_languages", "roles_create", "roles_update",
          "roles_delete", "roles_assign", "organization_members_create", "organization_members_update",
          "organization_members_delete", "public_permissions_manage"].includes(key) ? "none" : "any",
      );
      expect(staff[key], key).toBe(administrator[key]);
    }
    const assignments = await fixture.db`select r.name from user_roles ur
      join roles r on r.tenant_id = ur.tenant_id and r.id = ur.role_id
      where ur.tenant_id = ${result.organizationId}`;
    expect(assignments).toMatchObject([{ name: "owner" }]);
    const statuses = await fixture.db`select n.en, n.fr from trail_statuses s
      join multilingual_texts n on n.tenant_id = s.tenant_id and n.id = s.name_id
      where s.tenant_id = ${result.organizationId} order by n.en`;
    expect([...statuses]).toEqual([
      { en: "Closed", fr: "Fermé" }, { en: "Open", fr: "Ouvert" },
      { en: "Warning", fr: "Avertissement" },
    ]);
    const tags = await fixture.db`select n.en, n.fr from trail_condition_tags t
      join multilingual_texts n on n.tenant_id = t.tenant_id and n.id = t.name_id
      where t.tenant_id = ${result.organizationId} order by n.en`;
    expect([...tags]).toEqual([
      { en: "Dry", fr: "Sec" }, { en: "Erosion", fr: "Érosion" },
      { en: "Fallen trees", fr: "Arbres tombés" }, { en: "Flooded", fr: "Inondé" },
      { en: "Icy", fr: "Glacé" }, { en: "Muddy", fr: "Boueux" },
      { en: "Overgrown", fr: "Végétation envahissante" },
      { en: "Snow covered", fr: "Couvert de neige" }, { en: "Wet", fr: "Mouillé" },
      { en: "Wildlife activity", fr: "Présence d'animaux sauvages" },
    ]);
    const usages = await fixture.db`select en, fr, icon_svg from trail_usages
      where tenant_id = ${result.organizationId} order by en`;
    expect(usages.map(({ en, fr }) => ({ en, fr }))).toEqual([
      { en: "Cross-country skiing", fr: "Ski de fond" }, { en: "Cycling", fr: "Vélo" },
      { en: "Hiking", fr: "Randonnée pédestre" }, { en: "Horseback riding", fr: "Équitation" },
      { en: "Snowshoeing", fr: "Raquette" }, { en: "Trail running", fr: "Course en sentier" },
    ]);
    for (const usage of usages) expect(isSafeSvgIcon(usage.icon_svg)).toBe(true);
    expect(new Set(usages.map((usage) => usage.icon_svg)).size).toBe(usages.length);
    expect(await fixture.db`select id from trail_statuses where tenant_id = ${fixture.tenantId}`).toHaveLength(0);
    expect(await fixture.db`select id from trail_condition_tags where tenant_id = ${fixture.tenantId}`).toHaveLength(0);
    expect(await fixture.db`select id from trail_usages where tenant_id = ${fixture.tenantId}`).toHaveLength(0);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/dashboard");
  });

  test("starter roles can be edited and deleted as ordinary custom roles", async () => {
    const form = new FormData();
    form.set("name", "Starter roles");
    form.append("languages", "en");
    const result = await createOnboardingOrganization({ status: "idle" }, form);
    if (result.status !== "success") throw new Error("Expected successful creation");
    const roles = (await getOrganizationView("owner", result.organizationId)).selected?.roles ?? [];
    const administrator = roles.find((role) => role.en === "Administrator");
    const staff = roles.find((role) => role.en === "Staff");
    if (!administrator || !staff) throw new Error("Expected both starter roles");
    expect(await changeCustomRole("owner", {
      kind: "save", tenantId: result.organizationId, id: administrator.id,
      en: "Manager", fr: "Gestionnaire", permissions: { ...administrator, roles_update: "none" },
    })).toEqual({ status: "success" });
    const edited = (await getOrganizationView("owner", result.organizationId)).selected?.roles.find((role) => role.id === administrator.id);
    expect(edited).toMatchObject({ en: "Manager", fr: "Gestionnaire", roles_update: "none" });
    expect(await changeCustomRole("owner", {
      kind: "delete", tenantId: result.organizationId, id: staff.id,
    })).toEqual({ status: "success" });
    expect((await getOrganizationView("owner", result.organizationId)).selected?.roles).toHaveLength(1);
  });

  test("API creation includes editable and removable trail defaults", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "owner" } });
    const response = await organizationCollection.POST(new Request("http://localhost/api/organizations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "API organization", languages: ["en"] }),
    }));
    expect(response.status).toBe(201);
    const { organizationId } = await response.json();
    const statuses = await getTrailOptions("owner", organizationId, "status");
    const tags = await getTrailOptions("owner", organizationId, "condition");
    const usages = await getUsageData("owner", organizationId, "options");
    if (statuses.status !== "success" || tags.status !== "success" || usages.status !== "success") {
      throw new Error("Starter options could not be loaded.");
    }
    const open = statuses.options.find((item) => item.en === "Open");
    const dry = tags.options.find((item) => item.en === "Dry");
    const hiking = usages.usages.find((item) => item.en === "Hiking");
    if (!open || !dry || !hiking) throw new Error("Starter options are missing.");
    expect(await changeTrailOption("owner", { operation: "save", tenantId: organizationId,
      type: "status", id: open.id, en: "Available", fr: "Disponible" })).toEqual({ status: "success" });
    expect(await changeTrailOption("owner", { operation: "delete", tenantId: organizationId,
      type: "condition", id: dry.id })).toEqual({ status: "success" });
    expect(await changeUsage("owner", { kind: "delete", tenantId: organizationId, id: hiking.id }))
      .toEqual({ status: "success" });
    const edited = await getTrailOptions("owner", organizationId, "status");
    if (edited.status !== "success") throw new Error("Statuses could not be loaded.");
    expect(edited.options.find((item) => item.id === open.id)).toMatchObject({ en: "Available", fr: "Disponible" });
  });

  test.each([{ languages: [] }, { languages: ["es"] }, { languages: ["en", "en"] }])("does not create an organization for invalid languages $languages", async ({ languages }) => {
    const form = new FormData();
    form.set("name", "Invalid languages");
    for (const language of languages) form.append("languages", language);
    expect(await createOnboardingOrganization({ status: "idle" }, form)).toEqual({ status: "invalidLanguages" });
    expect(await fixture.db`select id from organizations where name = 'Invalid languages'`).toHaveLength(0);
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  test("the owner can change languages after onboarding", async () => {
    const form = new FormData();
    form.set("name", "Editable");
    form.append("languages", "en");
    const result = await createOnboardingOrganization({ status: "idle" }, form);
    if (result.status !== "success") throw new Error("Expected successful creation");
    expect(await changeOrganization("owner", {
      kind: "languages",
      tenantId: result.organizationId,
      languages: ["fr"],
    })).toEqual({ status: "success" });
    expect((await getOrganizationView("owner", result.organizationId)).selected?.languages).toEqual(["fr"]);
  });

  test("rolls back creation if saving the selected languages fails", async () => {
    await fixture.db.unsafe(`
      create function reject_onboarding_languages() returns trigger language plpgsql as $$
      begin
        if NEW.name = 'Rollback test' then raise exception 'test language update failure'; end if;
        return NEW;
      end $$;
      create trigger reject_onboarding_languages before update on organizations
      for each row execute function reject_onboarding_languages();
    `).simple();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const form = new FormData();
      form.set("name", "Rollback test");
      form.append("languages", "fr");
      expect(await createOnboardingOrganization({ status: "idle" }, form)).toEqual({ status: "error" });
      expect(log).toHaveBeenCalledOnce();
      expect(await fixture.db`select id from organizations where name = 'Rollback test'`).toHaveLength(0);
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
      await fixture.db`drop trigger reject_onboarding_languages on organizations`;
      await fixture.db`drop function reject_onboarding_languages()`;
    }
  });

  test("rolls back the organization and starter roles if role provisioning fails", async () => {
    await fixture.db.unsafe(`
      create function reject_starter_role() returns trigger language plpgsql as $$
      begin
        if exists (select 1 from multilingual_texts n where n.id = NEW.name_id and n.en = 'Staff') then
          raise exception 'test starter role failure';
        end if;
        return NEW;
      end $$;
      create trigger reject_starter_role before insert on roles
      for each row execute function reject_starter_role();
    `).simple();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const form = new FormData();
      form.set("name", "Starter rollback");
      form.append("languages", "en");
      expect(await createOnboardingOrganization({ status: "idle" }, form)).toEqual({ status: "error" });
      expect(log).toHaveBeenCalledOnce();
      expect(await fixture.db`select id from organizations where name = 'Starter rollback'`).toHaveLength(0);
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
      await fixture.db`drop trigger reject_starter_role on roles`;
      await fixture.db`drop function reject_starter_role()`;
    }
  });

  test("rolls back the entire organization if usage provisioning fails", async () => {
    await fixture.db.unsafe(`
      create function reject_starter_usage() returns trigger language plpgsql as $$
      begin raise exception 'test starter usage failure'; end $$;
      create trigger reject_starter_usage before insert on trail_usages
      for each row execute function reject_starter_usage();
    `).simple();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const form = new FormData();
      form.set("name", "Usage rollback");
      form.append("languages", "en");
      expect(await createOnboardingOrganization({ status: "idle" }, form)).toEqual({ status: "error" });
      expect(log).toHaveBeenCalledOnce();
      expect(await fixture.db`select id from organizations where name = 'Usage rollback'`).toHaveLength(0);
      expect(mocks.revalidatePath).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
      await fixture.db`drop trigger reject_starter_usage on trail_usages`;
      await fixture.db`drop function reject_starter_usage()`;
    }
  });
});
