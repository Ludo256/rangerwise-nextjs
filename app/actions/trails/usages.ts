"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/src/lib/auth-guard";
import { maxSvgIconBytes } from "@/src/lib/svg-icon";
import { changeUsage, changeUsageAssignment, type UsageState } from "@/src/services/trails/trail-usages";

export async function updateUsage(_previous: UsageState, data: FormData): Promise<UsageState> {
  const session = await requireSession();
  const kind = data.get("kind");
  const tenantId = data.get("tenantId");
  const id = data.get("id");
  if (typeof tenantId !== "string" || typeof id !== "string") return { status: "invalid" };
  try {
    let result: UsageState;
    if (kind === "delete") {
      result = await changeUsage(session.user.id, { kind, tenantId, id });
    } else if (kind === "save") {
      const en = data.get("en");
      const fr = data.get("fr");
      const file = data.get("icon");
      const removeIcon = data.get("removeIcon") === "yes";
      if (typeof en !== "string" || typeof fr !== "string" || !(file instanceof File) ||
          file.size > maxSvgIconBytes || (file.size > 0 && (!file.name.toLowerCase().endsWith(".svg") ||
          (file.type !== "" && file.type !== "image/svg+xml"))) || (removeIcon && file.size > 0)) return { status: "invalid" };
      let icon: string | null = null;
      if (file.size > 0) {
        try {
          icon = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
        } catch (error) {
          if (error instanceof TypeError) return { status: "invalid" };
          throw error;
        }
      }
      result = await changeUsage(session.user.id, { kind, tenantId, id: id || null, en, fr, icon, removeIcon });
    } else return { status: "invalid" };
    if (result.status === "success") revalidatePath("/dashboard");
    return result;
  } catch (error) {
    console.error("Trail usage update failed:", error);
    return { status: "error" };
  }
}

export async function updateUsageAssignment(_previous: UsageState, data: FormData): Promise<UsageState> {
  const session = await requireSession();
  const tenantId = data.get("tenantId");
  const trailId = data.get("trailId");
  const usageId = data.get("usageId");
  const kind = data.get("kind");
  const en = data.get("en");
  const fr = data.get("fr");
  if (typeof tenantId !== "string" || typeof trailId !== "string" || typeof usageId !== "string" ||
      typeof en !== "string" || typeof fr !== "string" || (kind !== "add" && kind !== "save" && kind !== "remove")) return { status: "invalid" };
  try {
    const result = await changeUsageAssignment(session.user.id, { tenantId, trailId, usageId, kind, en, fr });
    if (result.status === "success") revalidatePath("/dashboard");
    return result;
  } catch (error) {
    console.error("Trail usage assignment update failed:", error);
    return { status: "error" };
  }
}
