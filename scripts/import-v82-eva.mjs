// Extracts the Eva launcher and popup styles of the v82 prototype into src/components/eva/eva-popup.css.
// The prototype script is NOT copied: the behaviour lives in EvaPopup.tsx / EvaCallWidget.tsx.
// Uso: node scripts/import-v82-eva.mjs [caminho/original.html]
import { readFileSync, writeFileSync } from "node:fs";
import postcss from "postcss";
const source = process.argv[2] ?? "referencias/animacoes-v82/index.html";
const html = readFileSync(source, "utf8");
const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join("\n");
const root = postcss.parse(css);
const frame = /^(eva[A-Z]|ev(Av|Lt|Ac)$)/;
root.walkComments(c => { c.remove(); });
root.walkAtRules("keyframes", k => { if (!frame.test(k.params)) k.remove(); });
root.walkRules(rule => {
  if (rule.parent?.type === "atrule" && rule.parent.name === "keyframes") return;
  const own = rule.selectors.filter(s => /^\.eva(?![a-z])/.test(s));
  if (own.length) rule.selectors = own; else rule.remove();
});
root.walkAtRules(a => { if (a.nodes && !a.nodes.length) a.remove(); });
const site = `
/* Site adaptation (not in the prototype). */
.eva{font-size:17px;line-height:1.55;letter-spacing:normal;z-index:125}
.eva *{box-sizing:border-box}
div:where(.eva) :is(p,b,small,form,span){margin:0;padding:0}
div:where(.eva) p{color:inherit;line-height:inherit}
.eva .eva-launch{font-size:13.3333px;line-height:normal}
.eva[data-full]{display:none}
.eva .eva-say{overflow-wrap:anywhere;max-height:11em;overflow-y:auto;overscroll-behavior:contain}
.eva .eva-chips button{display:inline-flex;align-items:center;height:36px;padding:0 14px;border-radius:999px;border:1.5px solid #0B1F3A;background:none;color:#0B1F3A;font:600 14px Inter,sans-serif;cursor:pointer;transition:background .2s,color .2s}
.eva .eva-chips button:hover{background:#0B1F3A;color:#fff}
.eva .eva-warn{margin-top:10px;font-size:13px;line-height:1.4;color:#B42318}
.eva .eva-note a{text-decoration:underline;text-underline-offset:2px}
.eva .eva-b:disabled,.eva .eva-in button:disabled{opacity:.45;cursor:default}
.eva .eva-in button:disabled:hover{background:#EEF2F8;color:#0B1F3A}
.eva.left{left:22px;right:auto;align-items:flex-start}
@media(max-width:640px){.eva.left{left:12px;right:auto!important}}
@media(max-width:640px){.eva:not(.mini) .eva-panel{width:100%}}
@media(max-width:640px) and (max-height:740px){.eva:not(.mini) .eva-panel{max-height:calc(100dvh - 20px)}}
`;
writeFileSync("src/components/eva/eva-popup.css", `/* Eva launcher and popup of the v82 prototype, extracted by scripts/import-v82-eva.mjs. */\n${root.toString().replace(/\n{2,}/g, "\n").trim()}\n${site}`);
console.log(root.toString().length, "bytes");
