import { SaxesParser } from "saxes";

export const maxSvgIconBytes = 64 * 1024;
const allowedElements = new Set([
  "svg", "g", "path", "circle", "ellipse", "rect", "line", "polyline", "polygon",
  "title", "desc",
]);

export function isSafeSvgIcon(svg: string): boolean {
  if (!svg || Buffer.byteLength(svg, "utf8") > maxSvgIconBytes || svg.includes("\0")) return false;
  const parser = new SaxesParser({ xmlns: true });
  let valid = true;
  let root = false;
  parser.on("doctype", () => { valid = false; });
  parser.on("processinginstruction", () => { valid = false; });
  parser.on("opentag", (tag) => {
    if (!root) {
      root = true;
      if (tag.local !== "svg") valid = false;
    }
    if (tag.uri !== "http://www.w3.org/2000/svg" || !allowedElements.has(tag.local)) valid = false;
    for (const attr of Object.values(tag.attributes)) {
      if (attr.name === "xmlns" && attr.value === "http://www.w3.org/2000/svg") continue;
      if (attr.uri || /^on/i.test(attr.local) || ["style", "href", "src"].includes(attr.local.toLowerCase()) ||
          /url\s*\(/i.test(attr.value)) valid = false;
    }
  });
  try {
    parser.write(svg).close();
    return root && valid;
  } catch {
    return false;
  }
}
