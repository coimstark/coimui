import fs from "node:fs";
import path from "node:path";

const ROOT_DIR = path.resolve(import.meta.dirname, "..");
const UI_ICONS_DIR = path.join(ROOT_DIR, "packages/coimui/src/lib/icons/ui");
const OUT_FILE = path.join(ROOT_DIR, "packages/coimui/src/lib/icons/icon-svg-data.ts");

const files = fs
  .readdirSync(UI_ICONS_DIR)
  .filter((name) => name.endsWith(".svelte"))
  .sort();

function compactPathData(d) {
  return d
    .replace(/-?\d*\.\d{3,}/g, (num) => String(Number(Number(num).toFixed(2))))
    .replace(/\s+/g, " ")
    .trim();
}

function parseAttrs(attrText) {
  const attrs = {};
  const attrRegex = /([a-zA-Z0-9:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{([^{}]+)\})/g;
  for (const match of attrText.matchAll(attrRegex)) {
    const key = match[1];
    if (match[2] !== undefined || match[3] !== undefined) {
      let val = (match[2] ?? match[3]).replace(/\s+/g, " ").trim();
      if (key === "d") val = compactPathData(val);
      attrs[key] = val;
    } else if (match[4] !== undefined) {
      const expr = match[4].replace(/\s+/g, " ").trim();
      if (expr === "iconStrokeWidth") {
        attrs[key] = "$sw";
      } else if (expr === "oneTone ? 1 : 0.6") {
        attrs[key] = "$o6";
      } else if (expr === "oneTone ? 1 : 0.4") {
        attrs[key] = "$o4";
      } else if (expr === "oneTone ? 0 : 0.4") {
        attrs[key] = "$z4";
      } else {
        throw new Error(`Unsupported dynamic SVG expression "${expr}"`);
      }
    }
  }
  return attrs;
}

// Compact encoding:
// Outlined default path (only d + stroke="currentColor" + stroke-width="$sw"): just string `d`!
// Contained default path (only d + fill="currentColor" [+ fill-rule="evenodd" + clip-rule="evenodd"]):
//   - plain fill="currentColor": string `d`
//   - evenodd fill="currentColor": `["e", d]`
// Otherwise: `[tagCode, compactAttrs, children?]`
function encodeNode(node, isContained) {
  const [code, rawAttrs, children] = node;
  if (code === "p" && !children) {
    const keys = Object.keys(rawAttrs);
    if (
      !isContained &&
      rawAttrs.d &&
      rawAttrs.stroke === "currentColor" &&
      rawAttrs["stroke-width"] === "$sw"
    ) {
      if (keys.length === 3) {
        return rawAttrs.d;
      }
      if (keys.length === 4 && rawAttrs.opacity === "$o6") {
        return ["o6", rawAttrs.d];
      }
      if (
        keys.length === 5 &&
        rawAttrs["stroke-linecap"] === "round" &&
        rawAttrs["stroke-linejoin"] === "round"
      ) {
        return ["r", rawAttrs.d];
      }
      if (
        keys.length === 6 &&
        rawAttrs.opacity === "$o6" &&
        rawAttrs["stroke-linecap"] === "round" &&
        rawAttrs["stroke-linejoin"] === "round"
      ) {
        return ["ro6", rawAttrs.d];
      }
    }
    if (isContained && rawAttrs.d && rawAttrs.fill === "currentColor") {
      if (keys.length === 2) {
        return rawAttrs.d;
      }
      if (keys.length === 3 && rawAttrs.opacity === "$o4") {
        return ["o4", rawAttrs.d];
      }
      if (keys.length === 3 && rawAttrs.opacity === "$z4") {
        return ["z4", rawAttrs.d];
      }
      if (
        keys.length === 4 &&
        rawAttrs["fill-rule"] === "evenodd" &&
        rawAttrs["clip-rule"] === "evenodd"
      ) {
        return ["e", rawAttrs.d];
      }
      if (
        keys.length === 5 &&
        rawAttrs["fill-rule"] === "evenodd" &&
        rawAttrs["clip-rule"] === "evenodd" &&
        (rawAttrs.opacity === "$o4" || rawAttrs.opacity === "$z4")
      ) {
        return [rawAttrs.opacity === "$o4" ? "eo4" : "ez4", rawAttrs.d];
      }
    }
  }
  if (children) {
    return [code, rawAttrs, children.map((ch) => encodeNode(ch, isContained))];
  }
  return [code, rawAttrs];
}

function parseSvgChildren(innerMarkup, isContained) {
  const tokens = [];
  const tagRegex = /<\/(g)>|<(path|circle|rect|g)\b([^>]*?)(\/?)>/gs;
  for (const m of innerMarkup.matchAll(tagRegex)) {
    if (m[1]) {
      tokens.push({ close: m[1] });
    } else {
      const tag = m[2];
      const selfClosing = m[4] === "/" || tag !== "g";
      tokens.push({ tag, attrs: parseAttrs(m[3]), selfClosing });
    }
  }

  const root = [];
  const stack = [root];
  for (const tok of tokens) {
    if (tok.close) {
      stack.pop();
      continue;
    }
    const code = tok.tag === "path" ? "p" : tok.tag === "circle" ? "c" : tok.tag === "rect" ? "rc" : "g";
    const node = tok.selfClosing ? [code, tok.attrs] : [code, tok.attrs, []];
    stack[stack.length - 1].push(node);
    if (!tok.selfClosing) {
      stack.push(node[2]);
    }
  }
  return root.map((n) => encodeNode(n, isContained));
}

function extractSvgInner(block, isContained) {
  const m = block.match(/<svg\b[^>]*>([\s\S]*?)<\/svg>/);
  if (!m) {
    throw new Error("Could not locate <svg>...</svg> block");
  }
  return parseSvgChildren(m[1], isContained);
}

const dataEntries = [];
const iconNames = [];

for (const file of files) {
  const iconName = file.replace(/\.svelte$/, "");
  iconNames.push(iconName);
  const src = fs.readFileSync(path.join(UI_ICONS_DIR, file), "utf8");
  const templatePart = src.split("</script>")[1];
  const parts = templatePart.split("{:else}");
  if (parts.length !== 2) {
    throw new Error(`Expected exact {:else} split in ${file}`);
  }
  const outlined = extractSvgInner(parts[0], false);
  const contained = extractSvgInner(parts[1], true);
  dataEntries.push(`  ${iconName}:${JSON.stringify([outlined, contained])}`);
}

const out = `// AUTO-GENERATED by scripts/generate-icon-data.mjs — DO NOT EDIT MANUALLY.
export type CompactIconNode =
  | string
  | readonly [preset: "o6" | "r" | "ro6" | "o4" | "z4" | "e" | "eo4" | "ez4", d: string]
  | readonly [tag: "p" | "c" | "rc", attrs: Readonly<Record<string, string>>]
  | readonly [tag: "g", attrs: Readonly<Record<string, string>>, children: readonly CompactIconNode[]];

export const ICON_SVG_DATA: Record<string, readonly [readonly CompactIconNode[], readonly CompactIconNode[]]> = {
${dataEntries.join(",\n")}
};

export type IconName =
${iconNames.map((n) => `  | "${n}"`).join("\n")};
`;

fs.writeFileSync(OUT_FILE, out, "utf8");
console.log(
  `Generated ${OUT_FILE} for ${iconNames.length} icons (${(Buffer.byteLength(out) / 1024).toFixed(1)} KiB).`,
);
