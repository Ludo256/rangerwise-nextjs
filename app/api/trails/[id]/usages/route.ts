import { getSession } from "@/src/lib/auth-guard";
import { readJson, usageResponse, usageResult, usageUuid } from "@/src/lib/trail-usage-http";
import { getTrails } from "@/src/services/trails/trails";
import { changeUsageAssignment, getUsageData } from "@/src/services/trails/trail-usages";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  try {
    const session = await getSession();
    if (!session) return usageResponse({ status: "unauthenticated" }, 401);
    const { id } = await context.params;
    const tenantId = new URL(request.url).searchParams.get("tenantId");
    if (!tenantId || !usageUuid.test(tenantId) || !usageUuid.test(id)) return usageResponse({ status: "invalid" }, 400);
    const trails = await getTrails(session.user.id, tenantId.toLowerCase());
    if (trails.status === "forbidden") return usageResponse(trails, 403);
    if (!trails.trails.some((trail) => trail.id.toLowerCase() === id.toLowerCase())) return usageResponse({ status: "notFound" }, 404);
    const data = await getUsageData(session.user.id, tenantId.toLowerCase(), "trails");
    if (data.status === "forbidden") return usageResponse(data, 403);
    const assignments = data.assignments.filter((item) => item.trailId.toLowerCase() === id.toLowerCase()).map((item) => {
      const usage = data.usages.find((option) => option.id === item.usageId);
      if (!usage) throw new Error("Assigned trail usage could not be loaded.");
      return { ...item, usage };
    });
    return usageResponse({ assignments }, 200);
  } catch (error) {
    console.error("Trail usage assignments lookup failed:", error);
    return usageResponse({ status: "error" }, 500);
  }
}

async function save(request: Request, context: Context, kind: "add" | "save") {
  const session = await getSession();
  if (!session) return usageResponse({ status: "unauthenticated" }, 401);
  const { id } = await context.params;
  if (!usageUuid.test(id)) return usageResponse({ status: "invalid" }, 400);
  const body = await readJson(request);
  if (body.status !== "success") return usageResponse(body, body.status === "invalid" ? 400 : 415);
  const { tenantId, usageId, en, fr } = body.input;
  if (typeof tenantId !== "string" || !usageUuid.test(tenantId) || typeof usageId !== "string" || !usageUuid.test(usageId) ||
      typeof en !== "string" || typeof fr !== "string") return usageResponse({ status: "invalid" }, 400);
  const result = await changeUsageAssignment(session.user.id, {
    tenantId: tenantId.toLowerCase(), trailId: id.toLowerCase(), usageId: usageId.toLowerCase(), kind, en, fr,
  });
  return usageResult(result, kind === "add" ? 201 : 200);
}

export async function POST(request: Request, context: Context) {
  try { return await save(request, context, "add"); }
  catch (error) {
    console.error("Trail usage assignment creation failed:", error);
    return usageResponse({ status: "error" }, 500);
  }
}

export async function PUT(request: Request, context: Context) {
  try { return await save(request, context, "save"); }
  catch (error) {
    console.error("Trail usage assignment update failed:", error);
    return usageResponse({ status: "error" }, 500);
  }
}

export async function DELETE(request: Request, context: Context) {
  try {
    const session = await getSession();
    if (!session) return usageResponse({ status: "unauthenticated" }, 401);
    const { id } = await context.params;
    const params = new URL(request.url).searchParams;
    const tenantId = params.get("tenantId");
    const usageId = params.get("usageId");
    if (!tenantId || !usageId || !usageUuid.test(tenantId) || !usageUuid.test(usageId) || !usageUuid.test(id)) return usageResponse({ status: "invalid" }, 400);
    return usageResult(await changeUsageAssignment(session.user.id, {
      tenantId: tenantId.toLowerCase(), trailId: id.toLowerCase(), usageId: usageId.toLowerCase(), kind: "remove", en: "", fr: "",
    }));
  } catch (error) {
    console.error("Trail usage assignment deletion failed:", error);
    return usageResponse({ status: "error" }, 500);
  }
}
