const NAMED_ENTITIES: Record<string, string> = {
  colon: ":",
  tab: "\t",
  newline: "\n",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function decodeHtmlEntitiesForUriCheck(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => {
      const cp = Number.parseInt(hex, 16);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : "";
    })
    .replace(/&#([0-9]+);?/g, (_, dec: string) => {
      const cp = Number.parseInt(dec, 10);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : "";
    })
    .replace(/&([a-z]+);?/gi, (full, name: string) => NAMED_ENTITIES[name.toLowerCase()] ?? full);
}

function isDangerousUri(rawUri: string): boolean {
  const decoded = decodeHtmlEntitiesForUriCheck(rawUri)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0020\u007f]+/g, "")
    .toLowerCase();
  if (decoded.startsWith("javascript:") || decoded.startsWith("vbscript:")) {
    return true;
  }
  if (
    decoded.startsWith("data:") &&
    !/^data:image\/(?:png|gif|jpeg|jpg|webp);base64,/i.test(decoded)
  ) {
    return true;
  }
  return false;
}

export function sanitizeMarkdownHtmlFallback(rawHtml: string): string {
  const dangerousBlockTags =
    /<(script|style|iframe|object|embed|svg|math|form|base|meta|link|template|applet|frameset|frame)\b[\s\S]*?<\/\1>/gi;
  const dangerousOpenOrSelfTags =
    /<\/?(script|style|iframe|object|embed|svg|math|form|base|meta|link|template|applet|frameset|frame)\b[^>]*\/?>/gi;

  let out = rawHtml;
  let prev = "";
  while (out !== prev) {
    prev = out;
    out = out.replace(dangerousBlockTags, "").replace(dangerousOpenOrSelfTags, "");
  }

  out = out.replace(
    /\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+)/gi,
    "",
  );

  out = out.replace(
    /\s+(href|src|xlink:href|formaction|action|srcdoc)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi,
    (full, attr: string, dq?: string, sq?: string, uq?: string) => {
      if (attr.toLowerCase() === "srcdoc") return "";
      const val = dq ?? sq ?? uq ?? "";
      if (isDangerousUri(val)) {
        return ` ${attr}="#"`;
      }
      return full;
    },
  );

  return out;
}
