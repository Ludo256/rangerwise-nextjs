import { deleteUsageOption, listUsageOptions, saveUsageOption, usageResponse } from "@/src/lib/trail-usage-http";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  try { return await listUsageOptions(request, (await context.params).id); }
  catch (error) {
    console.error("Trail usage lookup failed:", error);
    return usageResponse({ status: "error" }, 500);
  }
}

export async function PUT(request: Request, context: Context) {
  try { return await saveUsageOption(request, (await context.params).id); }
  catch (error) {
    console.error("Trail usage update failed:", error);
    return usageResponse({ status: "error" }, 500);
  }
}

export async function DELETE(request: Request, context: Context) {
  try { return await deleteUsageOption(request, (await context.params).id); }
  catch (error) {
    console.error("Trail usage deletion failed:", error);
    return usageResponse({ status: "error" }, 500);
  }
}
