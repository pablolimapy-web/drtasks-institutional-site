// Shared by the import-v82-*.ts importers: scopes a prototype stylesheet to one route and prefixes its keyframes.
type Node = { sel: string; body: string | Node[] };
function parse(text: string): Node[] {
  const out: Node[] = []; let i = 0;
  while (i < text.length) {
    const open = text.indexOf("{", i); if (open < 0) break;
    const sel = text.slice(i, open).trim();
    let depth = 1, j = open + 1;
    for (; j < text.length && depth; j++) { if (text[j] === "{") depth++; else if (text[j] === "}") depth--; }
    const body = text.slice(open + 1, j - 1);
    out.push({ sel, body: /^@(media|supports)/.test(sel) ? parse(body) : body.trim() });
    i = j;
  }
  return out;
}
// Site-owned pieces (header, Eva, footer map, cookies) are left to the site.
const SITE = /^(\.top|\.drawer|\.mega|header|footer|\.eva|body\.noite|body footer|\.ofb|\.ck-(?!er))/;
export function scopeCss(source: string, scope: string, prefix: string) {
  const scopeSel = (s: string) => {
    s = s.trim();
    if (SITE.test(s)) return null;
    if (s === "*") return `:where(${scope}) *`;
    if (s === "body" || s === ":root") return scope;
    return `${scope} ${s}`;
  };
  const frames = new Set<string>();
  const emit = (nodes: Node[]): string => nodes.map(n => {
    if (Array.isArray(n.body)) { const inner = emit(n.body); return inner.trim() ? `${n.sel}{\n${inner}}\n` : ""; }
    if (n.sel.startsWith("@keyframes")) { if (/^@keyframes\s+(eva|ev[A-Z])/.test(n.sel)) return ""; frames.add(n.sel.split(/\s+/)[1]); return `${n.sel}{${n.body}}\n`; }
    if (n.sel.startsWith("@font-face")) return "";
    const sels = n.sel.split(",").map(scopeSel).filter(Boolean);
    return sels.length ? `${sels.join(",")}{${n.body}}\n` : "";
  }).join("");
  let css = emit(parse(source.replace(/\/\*[\s\S]*?\*\//g, "")));
  // Keyframes are global: prefix them so they never collide with another route's stylesheet.
  for (const f of frames) css = css.replace(new RegExp(`(@keyframes |animation(?:-name)?:[^;}]*?)\\b${f}\\b`, "g"), `$1${prefix}${f}`);
  return { css, frames };
}
