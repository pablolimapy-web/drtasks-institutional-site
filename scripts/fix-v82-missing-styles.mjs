// Appends to public/v82-pages/<key>.css the prototype rules that the original import left out:
// rules whose class is used by the page markup but absent from its stylesheet. Safe to run again.
// Uso: node scripts/fix-v82-missing-styles.mjs
import { readFileSync, writeFileSync } from "node:fs";
const keys = ["func-obras", "func-compras", "func-diario-de-obra", "seg-obras-publicas-e-licitacoes"];
const MARK = "/* Prototype rules missing from the first import (scripts/fix-v82-missing-styles.mjs). */";
const classes = s => [...s.matchAll(/\.([a-zA-Z][\w-]*)/g)].map(m => m[1]);
function parse(text) {
  const out = []; let i = 0;
  while (i < text.length) {
    const open = text.indexOf("{", i); if (open < 0) break;
    const sel = text.slice(i, open).trim(); let depth = 1, j = open + 1;
    for (; j < text.length && depth; j++) { if (text[j] === "{") depth++; else if (text[j] === "}") depth--; }
    const body = text.slice(open + 1, j - 1);
    out.push({ sel, body: /^@(media|supports)/.test(sel) ? parse(body) : body.trim() }); i = j;
  }
  return out;
}
// Splits a selector list on top-level commas only (":is(a,b)" stays whole).
function split(list) { const out = []; let d = 0, cur = ""; for (const ch of list) { if (ch === "(") d++; if (ch === ")") d--; if (ch === "," && !d) { out.push(cur); cur = ""; } else cur += ch; } return [...out, cur].map(s => s.trim()); }
for (const key of keys) {
  const file = `public/v82-pages/${key}.css`, css = readFileSync(file, "utf8").split(MARK)[0].trimEnd() + "\n";
  const { sections } = JSON.parse(readFileSync(`src/lib/v82-pages/${key}.json`, "utf8"));
  const used = new Set(sections.flatMap(s => [...`class="${s.className ?? ""}"${s.html}`.matchAll(/class="([^"]+)"/g)].flatMap(m => m[1].split(/\s+/))));
  // site13.css is the shared sheet of these pages.
  const have = new Set([...(css + readFileSync("public/v82-pages/site13.css", "utf8")).matchAll(/([^{}]+)\{/g)].flatMap(m => classes(m[1])));
  const missing = new Set([...used].filter(c => !have.has(c) && c !== "hv" && c !== "tx-h"));
  const scope = `.v82-detail[data-page="${key}"]`;
  const scoped = s => /^body\.noite\b/.test(s) ? s.replace(/^body\.noite/, `${scope}.noite`) : /^body\s/.test(s) ? s.replace(/^body/, scope) : `${scope} ${s}`;
  const emit = nodes => nodes.map(n => {
    if (Array.isArray(n.body)) { const inner = emit(n.body); return inner && `${n.sel}{\n${inner}}\n`; }
    if (n.sel.startsWith("@")) return "";
    const keep = split(n.sel).filter(s => !/^(\.top|\.drawer|header|footer|\.eva)/.test(s) && classes(s).some(c => missing.has(c)));
    return keep.length ? `${keep.map(scoped).join(",")}{${n.body}}\n` : "";
  }).join("");
  const source = [...readFileSync(`referencias/animacoes-v82/${key}.html`, "utf8").matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
  const extra = emit(parse(source));
  writeFileSync(file, `${css}${MARK}\n${extra}`);
  console.log(key, missing.size, "classes,", extra.length, "bytes");
}
