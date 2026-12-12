import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

function color(name: string) {
  const match = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})\\s*;`, "i"));
  if (!match) throw new Error(`Missing color token: ${name}`);
  return match[1];
}

function luminance(hex: string) {
  const channels = [1, 3, 5].map((offset) => {
    const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(first: string, second: string) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("Forest & Sage frontend palette", () => {
  test("maps shared utilities to the approved brand colors", () => {
    expect(color("emerald-800")).toBe("#174c39");
    expect(color("emerald-500")).toBe("#397b5e");
    expect(color("emerald-200")).toBe("#c3e7c4");
    expect(color("emerald-300")).toBe("#83c9ad");
    expect(color("stone-50")).toBe("#f8fbf3");
  });

  test.each([
    ["primary button", "emerald-800", "#ffffff", 4.5],
    ["primary link", "emerald-700", "#ffffff", 4.5],
    ["secondary text on paper", "stone-600", color("stone-50"), 4.5],
    ["muted text on paper", "stone-500", color("stone-50"), 4.5],
    ["selected navigation", "emerald-900", color("emerald-100"), 4.5],
    ["input border", "stone-400", "#ffffff", 3],
    ["secondary action border on paper", "stone-400", color("stone-50"), 3],
  ])("%s meets its contrast threshold", (_label, foreground, background, minimum) => {
    expect(contrast(color(foreground), background)).toBeGreaterThanOrEqual(minimum);
  });
});
