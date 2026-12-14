import { listUsageOptions, saveUsageOption, usageResponse } from "@/src/lib/trail-usage-http";

export async function GET(request: Request) {
  try { return await listUsageOptions(request); }
  catch (error) {
    console.error("Trail usage lookup failed:", error);
    return usageResponse({ status: "error" }, 500);
  }
}

export async function POST(request: Request) {
  try { return await saveUsageOption(request, null); }
  catch (error) {
    console.error("Trail usage creation failed:", error);
    return usageResponse({ status: "error" }, 500);
  }
}
