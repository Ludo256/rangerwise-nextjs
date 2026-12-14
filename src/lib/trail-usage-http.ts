import { revalidatePath } from "next/cache";
import { getSession } from "@/src/lib/auth-guard";
import { changeUsage, getUsageData, type UsageState } from "@/src/services/trails/trail-usages";

export const usageUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const usageResponse = (body: object, status: number) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export function usageResult(result: UsageState, successStatus = 200) {
  if (result.status === "success") {
    revalidatePath("/dashboard");
    return usageResponse(result, successStatus);
  }
  if (result.status === "invalid") return usageResponse(result, 400);
  if (result.status === "forbidden") return usageResponse(result, 403);
  if (result.status === "conflict") return usageResponse(result, 409);
  console.error("Unexpected trail usage result:", result);
  return usageResponse({ status: "error" }, 500);
}

export async function readJson(request: Request): Promise<
  { status: "success"; input: Record<string, unknown> } | { status: "invalid" | "unsupportedMediaType" }
> {
  if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") return { status: "unsupportedMediaType" };
  let value: unknown;
  try {
    value = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) return { status: "invalid" };
    throw error;
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return { status: "invalid" };
  return { status: "success", input: value as Record<string, unknown> };
}

export async function listUsageOptions(request: Request, id?: string) {
  const session = await getSession();
  if (!session) return usageResponse({ status: "unauthenticated" }, 401);
  const tenantId = new URL(request.url).searchParams.get("tenantId");
  if (!tenantId || !usageUuid.test(tenantId) || (id !== undefined && !usageUuid.test(id))) return usageResponse({ status: "invalid" }, 400);
  const result = await getUsageData(session.user.id, tenantId.toLowerCase(), "options");
  if (result.status === "forbidden") return usageResponse(result, 403);
  if (id === undefined) return usageResponse({ options: result.usages }, 200);
  const option = result.usages.find((usage) => usage.id.toLowerCase() === id.toLowerCase());
  return option ? usageResponse({ option }, 200) : usageResponse({ status: "notFound" }, 404);
}

export async function saveUsageOption(request: Request, id: string | null) {
  const session = await getSession();
  if (!session) return usageResponse({ status: "unauthenticated" }, 401);
  if (id !== null && !usageUuid.test(id)) return usageResponse({ status: "invalid" }, 400);
  const body = await readJson(request);
  if (body.status !== "success") return usageResponse(body, body.status === "invalid" ? 400 : 415);
  const { tenantId, en, fr, iconSvg } = body.input;
  if (typeof tenantId !== "string" || !usageUuid.test(tenantId) || typeof en !== "string" || typeof fr !== "string" ||
      (iconSvg !== undefined && iconSvg !== null && typeof iconSvg !== "string")) return usageResponse({ status: "invalid" }, 400);
  const result = await changeUsage(session.user.id, {
    kind: "save", tenantId: tenantId.toLowerCase(), id: id?.toLowerCase() ?? null, en, fr,
    icon: typeof iconSvg === "string" ? iconSvg : null, removeIcon: iconSvg === null,
  });
  return usageResult(result, id === null ? 201 : 200);
}

export async function deleteUsageOption(request: Request, id: string) {
  const session = await getSession();
  if (!session) return usageResponse({ status: "unauthenticated" }, 401);
  const tenantId = new URL(request.url).searchParams.get("tenantId");
  if (!tenantId || !usageUuid.test(tenantId) || !usageUuid.test(id)) return usageResponse({ status: "invalid" }, 400);
  return usageResult(await changeUsage(session.user.id, { kind: "delete", tenantId: tenantId.toLowerCase(), id: id.toLowerCase() }));
}
