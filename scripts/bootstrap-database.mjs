import nextEnv from "@next/env";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = new URL("../", import.meta.url);
const ownerEmail = "ludovic.ldoucet.dev@gmail.com";
const ownerPassword = "123123123";

export async function loadBootstrapData() {
  const read = async (name) => JSON.parse(await readFile(new URL(`bootstrap-data/${name}.json`, import.meta.url), "utf8"));
  const [organization, trailData, statusData, tagData] = await Promise.all([
    read("organization"), read("trails"), read("trail-statuses"), read("trail-condition-tags"),
  ]);
  const uniqueIds = (records, label) => {
    if (!Array.isArray(records) || !records.length ||
        records.some((record) => typeof record.id !== "string" || !record.id.trim()) ||
        new Set(records.map((record) => record.id)).size !== records.length) {
      throw new Error(`Invalid or duplicate ${label} IDs in bootstrap data.`);
    }
    return new Set(records.map((record) => record.id));
  };
  const validName = (name) => ["en", "fr"].every((language) =>
    typeof name?.[language] === "string" && name[language].trim().length > 0 &&
    name[language].length <= 120 && !name[language].includes("\0"));
  if (typeof organization.id !== "string" || !organization.id.trim() ||
      typeof organization.name !== "string" || !organization.name.trim() ||
      organization.name.length > 120 || !Array.isArray(organization.targetLanguages) ||
      !organization.targetLanguages.length ||
      organization.targetLanguages.some((language) => !["en", "fr"].includes(language)) ||
      new Set(organization.targetLanguages).size !== organization.targetLanguages.length) {
    throw new Error("Invalid bootstrap organization.");
  }
  for (const data of [trailData, statusData, tagData]) {
    if (data.organizationId !== organization.id) throw new Error("Bootstrap data references a different organization.");
  }
  const trailIds = uniqueIds(trailData.trails, "trail");
  const statusIds = uniqueIds(statusData.statuses, "status");
  uniqueIds(tagData.tags, "condition tag");
  for (const trail of trailData.trails) {
    if (!validName(trail.name) || !["easy", "moderate", "hard", "very_hard", "extreme"].includes(trail.difficulty)) {
      throw new Error(`Invalid bootstrap trail: ${trail.id}.`);
    }
  }
  for (const status of statusData.statuses) {
    if (!validName(status.name)) throw new Error(`Invalid bootstrap status: ${status.id}.`);
  }
  for (const tag of tagData.tags) {
    if (!validName(tag.name) || !Array.isArray(tag.trailIds) ||
        tag.trailIds.some((id) => !trailIds.has(id)) ||
        new Set(tag.trailIds).size !== tag.trailIds.length) {
      throw new Error(`Invalid bootstrap condition tag: ${tag.id}.`);
    }
  }
  const conditions = statusData.trailConditions;
  if (!Array.isArray(conditions) || conditions.length !== trailIds.size ||
      new Set(conditions.map((condition) => condition.trailId)).size !== trailIds.size ||
      conditions.some((condition) => !trailIds.has(condition.trailId) || !statusIds.has(condition.statusId))) {
    throw new Error("Each bootstrap trail must reference exactly one valid status.");
  }
  return { organization, trails: trailData.trails, statuses: statusData.statuses, tags: tagData.tags, conditions };
}

function requireSuccess(result, operation) {
  if (result.status !== "success") throw new Error(`${operation} failed: ${result.status}.`);
  return result;
}

export async function bootstrapOrganization(data, password, auth, services) {
  const { user } = await auth.api.signUpEmail({
    body: { email: ownerEmail, password, name: "Ludovic" },
  });
  if (!user?.id) throw new Error("Bootstrap owner could not be created.");
  const signIn = await auth.api.signInEmail({ body: { email: ownerEmail, password } });
  if (signIn.user.id !== user.id) throw new Error("Bootstrap owner sign-in verification failed.");

  const { organizationId } = requireSuccess(
    await services.createOrganization(user.id, data.organization.name, data.organization.targetLanguages),
    "Organization creation",
  );
  const statusIds = new Map();
  const tagIds = new Map();
  for (const [type, options, ids] of [["status", data.statuses, statusIds], ["condition", data.tags, tagIds]]) {
    const existing = requireSuccess(await services.getTrailOptions(user.id, organizationId, type), `Reading ${type} options`).options;
    for (const option of options) {
      const match = existing.find((item) => item.en === option.name.en && item.fr === option.name.fr);
      if (match) {
        ids.set(option.id, match.id);
        continue;
      }
      const result = requireSuccess(await services.changeTrailOption(user.id, {
        operation: "save", tenantId: organizationId, type, id: null, ...option.name,
      }), `Creating ${type} ${option.id}`);
      if (!result.id) throw new Error(`Creating ${type} ${option.id} returned no ID.`);
      ids.set(option.id, result.id);
    }
  }
  const trailIds = new Map();
  for (const trail of data.trails) {
    const result = requireSuccess(await services.changeTrail(user.id, {
      kind: "save", tenantId: organizationId, id: null, parentId: null,
      ...trail.name, difficulty: trail.difficulty, dogsAllowed: false, isPublic: false,
    }), `Creating trail ${trail.id}`);
    if (!result.trailId) throw new Error(`Creating trail ${trail.id} returned no ID.`);
    trailIds.set(trail.id, result.trailId);
  }
  for (const condition of data.conditions) {
    const tags = data.tags.filter((tag) => tag.trailIds.includes(condition.trailId)).map((tag) => tagIds.get(tag.id));
    const result = requireSuccess(await services.createTrailConditionUpdate(
      user.id, organizationId, [trailIds.get(condition.trailId)], statusIds.get(condition.statusId), "replace", tags,
    ), `Publishing condition for ${condition.trailId}`);
    if (result.count !== 1) throw new Error(`Unexpected condition update count for ${condition.trailId}.`);
  }
  const view = await services.getOrganizationView(user.id, organizationId);
  if (!view.selected?.isOwner || view.selected.name !== data.organization.name ||
      JSON.stringify(view.selected.languages) !== JSON.stringify(data.organization.targetLanguages)) {
    throw new Error("Organization ownership, name, or language verification failed.");
  }
  for (const [type, expected, ids] of [["status", data.statuses, statusIds], ["condition", data.tags, tagIds]]) {
    const saved = requireSuccess(await services.getTrailOptions(user.id, organizationId, type), `Reading ${type} options`);
    if (expected.some((option) => !saved.options.some((item) =>
      item.id === ids.get(option.id) && item.en === option.name.en && item.fr === option.name.fr))) {
      throw new Error(`Bootstrap ${type} option verification failed.`);
    }
  }
  const saved = requireSuccess(await services.getTrails(user.id, organizationId), "Reading bootstrapped trails");
  if (saved.trails.length !== data.trails.length) throw new Error("Bootstrap trail count verification failed.");
  for (const trail of data.trails) {
    const actual = saved.trails.find((item) => item.id === trailIds.get(trail.id));
    if (!actual || actual.en !== trail.name.en || actual.fr !== trail.name.fr ||
        actual.difficulty !== trail.difficulty || actual.isPublic || actual.dogsAllowed) {
      throw new Error(`Bootstrap trail verification failed: ${trail.id}.`);
    }
    const current = await services.getTrailConditionUpdateData(user.id, organizationId, actual.id);
    const condition = data.conditions.find((item) => item.trailId === trail.id);
    const expectedTags = data.tags.filter((tag) => tag.trailIds.includes(trail.id));
    const update = current.updates[0];
    if (!update || current.updates.length !== 1 || update.statusId !== statusIds.get(condition.statusId) ||
        update.conditionTags.length !== expectedTags.length ||
        expectedTags.some((tag) => !update.conditionTags.some((item) =>
          item.id === tagIds.get(tag.id) && item.en === tag.name.en && item.fr === tag.name.fr))) {
      throw new Error(`Bootstrap condition verification failed: ${trail.id}.`);
    }
  }
  return { organizationId, ownerId: user.id, trailCount: saved.trails.length };
}

function registerServiceImports() {
  const serverOnly = import.meta.resolve("next/dist/compiled/server-only/empty.js");
  registerHooks({
    resolve(specifier, context, nextResolve) {
      // This standalone server process uses Next's server-only marker and Node's native TypeScript support.
      if (specifier === "server-only") return nextResolve(serverOnly, context);
      const url = specifier.startsWith("@/")
        ? new URL(specifier.slice(2), root)
        : specifier.startsWith(".") && context.parentURL ? new URL(specifier, context.parentURL) : null;
      if (url?.href.startsWith(root.href) && !url.href.includes("/node_modules/")) {
        const candidates = url.href.endsWith(".js")
          ? [url.href.slice(0, -3) + ".ts"]
          : [url.href + ".ts", url.href + "/index.ts"];
        for (const candidate of candidates) {
          if (existsSync(fileURLToPath(candidate))) return nextResolve(candidate, context);
        }
      }
      return nextResolve(specifier, context);
    },
  });
}

async function main() {
  process.chdir(fileURLToPath(root));
  nextEnv.loadEnvConfig(process.cwd(), true);
  if (process.env.NODE_ENV !== "development") throw new Error("NODE_ENV must be development to bootstrap the database.");
  if (process.argv.length !== 3 || !/^--confirm=.+$/.test(process.argv[2])) {
    throw new Error("Pass --confirm=<database name> to reset and bootstrap the database.");
  }
  const password = ownerPassword;
  if (!password || password.length < 8 || password.length > 128) {
    throw new Error("ownerPassword must be set to 8–128 characters.");
  }
  if (!process.env.BETTER_AUTH_URL || !process.env.BETTER_AUTH_SECRET || process.env.BETTER_AUTH_SECRET.length < 32) {
    throw new Error("BETTER_AUTH_URL and BETTER_AUTH_SECRET (at least 32 characters) must be configured.");
  }
  const data = await loadBootstrapData();
  registerServiceImports();
  const [{ getAuth }, { getDb }, organizations, options, trails, conditions] = await Promise.all([
    import("../src/lib/auth.ts"), import("../src/db/index.ts"), import("../src/services/organizations.ts"),
    import("../src/services/trails/trail-options.ts"), import("../src/services/trails/trails.ts"),
    import("../src/services/trails/trail-condition-updates.ts"),
  ]);
  const resetEnv = { ...process.env };
  delete resetEnv.BOOTSTRAP_OWNER_PASSWORD;
  const reset = spawnSync(process.execPath, [fileURLToPath(new URL("reset-database.mjs", import.meta.url)), process.argv[2]], {
    stdio: "inherit", env: resetEnv,
  });
  if (reset.error) throw new Error("Database reset could not start.", { cause: reset.error });
  if (reset.status !== 0) throw new Error(`Database reset failed (exit ${reset.status ?? reset.signal}); bootstrap was not started.`);
  try {
    const result = await bootstrapOrganization(data, password, getAuth(), { ...organizations, ...options, ...trails, ...conditions });
    console.log(`Bootstrapped organization ${result.organizationId}: ${result.trailCount} trails, ${data.statuses.length} statuses, ${data.tags.length} condition tags.`);
    console.log(`Owner: ${ownerEmail}. All persisted trails and condition updates verified.`);
  } finally {
    await getDb().$client.end();
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch((error) => {
    console.error(error);
    console.error("Bootstrap failed. If the reset completed, the database may be partially populated; correct the error and rerun.");
    process.exitCode = 1;
  });
}
