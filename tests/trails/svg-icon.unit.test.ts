import { describe, expect, test } from "vitest";
import { isSafeSvgIcon, maxSvgIconBytes } from "@/src/lib/svg-icon";

describe("SVG usage icons", () => {
  test("accepts SVG shapes", () => {
    expect(isSafeSvgIcon('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M0 0L10 10" /></svg>')).toBe(true);
  });
  test.each([
    "<html></html>",
    '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>',
    '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://example.test/a"/></svg>',
    '<!DOCTYPE svg [<!ENTITY x "x">]><svg xmlns="http://www.w3.org/2000/svg">&x;</svg>',
    '<svg xmlns="http://www.w3.org/2000/svg"><path fill="url(https://example.test/a)" /></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg">',
    `<svg xmlns="http://www.w3.org/2000/svg">${" ".repeat(maxSvgIconBytes)}</svg>`,
  ])("rejects unsafe or invalid SVG", (svg) => {
    expect(isSafeSvgIcon(svg)).toBe(false);
  });
});
