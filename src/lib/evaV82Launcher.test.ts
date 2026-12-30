import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import test from "node:test";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const widget = read("../components/eva/EvaCallWidget.tsx");
const css = read("../components/eva/EvaCallWidget.module.css");

test("SITE11 EVA: launcher uses the original v82 portrait and visual treatment", () => {
  assert.match(widget, /Tire dúvidas com a Eva/);
  assert.match(widget, /Assistente de IA · por voz/);
  assert.match(widget, /src="\/v82\/img\/eva-av\.webp"/);
  assert.match(css, /\.launcher\{[^}]*background:#0B1F3A[^}]*border-radius:999px/);
  assert.match(css, /\.launcherDot\{[^}]*animation:launcherPing 1\.8s infinite/);
  for (const [file, sha] of [["eva-av.webp", "300f08a00d226105a763ba991425df0199c93dfb3bef68423ca3562b786d07f2"], ["eva.webp", "f2b94e72550125a2afbf1abff03441e6d5d6eaa839668280a43a54ba63d6fd48"]]) {
    assert.equal(createHash("sha256").update(readFileSync(new URL(`../../public/v82/img/${file}`, import.meta.url))).digest("hex"), sha);
  }
});
test("SITE11 EVA: launcher entrance cleans its timer and honors reduced motion", () => {
  assert.match(widget, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/);
  assert.match(widget, /setTimeout\(\(\) => setLauncherReady\(true\), 3500\)/);
  assert.match(widget, /clearTimeout\(timer\)/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{\.launcher,\.launcherWhatsApp,\.launcherDot\{animation:none;transition:none\}/);
  assert.match(css, /bottom:calc\(84px \+ env\(safe-area-inset-bottom,0px\)\)/);
});
test("SITE11 EVA: one launcher opens the existing conversation without starting a call", () => {
  assert.match(widget, /!open && launcherReady/);
  assert.match(widget, /onClick=\{\(\) => openPanel\("float", "mini"\)\}/);
  assert.match(widget, /onClick=\{startMiniCall\}/);
  assert.match(widget, /void beginCall\(origin\)/);
  assert.match(widget, /navigator\.mediaDevices\.getUserMedia\(\{ audio: true \}\)/);
  assert.match(widget, /fetch\("\/api\/eva\/chat"/);
  assert.match(widget, /client\.start\(config\.assistantId/);
  assert.match(widget, /onClick=\{\(\) => setView\("full"\)\}/);
  assert.match(widget, /aria-labelledby="eva-mini-title"\s+data-lenis-prevent/);
});
test("SITE11 EVA: mini card uses the portrait and WhatsApp requires a configured destination", () => {
  assert.match(widget, /src="\/v82\/img\/eva\.webp"/);
  assert.match(css, /\.miniPhoto\{[^}]*object-fit:cover/);
  assert.match(css, /\.mini\{width:min\(396px,[^}]*overflow-y:auto/);
  assert.match(widget, /\{WHATSAPP_NUMBER && \(\s*<a className=\{styles\.launcherWhatsApp\}/);
  assert.match(widget, /NEXT_PUBLIC_EVA_WHATSAPP_NUMBER/);
});
