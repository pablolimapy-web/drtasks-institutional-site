import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import test from "node:test";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const widget = read("../components/eva/EvaCallWidget.tsx");
const popup = read("../components/eva/EvaPopup.tsx");
const sounds = read("../components/eva/evaSounds.ts");
const css = read("../components/eva/eva-popup.css");

test("EVA: launcher uses the original v82 portrait, moving avatar and visual treatment", () => {
  assert.match(popup, /Fale ao vivo com a \{p\.name\}/);
  assert.match(popup, /src="\/v82\/img\/eva-av\.webp"/);
  assert.match(popup, /src="\/v82-1222\/vid\/eva-av\.mp4"[^>]*autoPlay loop muted playsInline/);
  assert.match(css, /\.eva-launch\{[^}]*border-radius:999px/);
  for (const frame of ["evaPing", "evaIn", "evaRing", "evaBlink", "evAv", "evLt", "evAc"]) assert.match(css, new RegExp(`@keyframes ${frame}\\{`), frame);
  for (const [file, sha] of [["eva-av.webp", "300f08a00d226105a763ba991425df0199c93dfb3bef68423ca3562b786d07f2"], ["eva.webp", "f2b94e72550125a2afbf1abff03441e6d5d6eaa839668280a43a54ba63d6fd48"]]) {
    assert.equal(createHash("sha256").update(readFileSync(new URL(`../../public/v82/img/${file}`, import.meta.url))).digest("hex"), sha);
  }
});
test("EVA: launcher entrance cleans its timer and honors reduced motion; phone rules of the prototype", () => {
  assert.match(popup, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/);
  assert.match(popup, /setTimeout\(\(\) => setReady\(true\), 3500\)/);
  assert.match(popup, /clearTimeout\(timer\)/);
  assert.match(popup, /window\.scrollY < \(bar \? 600 : 360\)/);
  assert.match(css, /prefers-reduced-motion:\s?reduce\)\{\.eva \*\{animation:none!important\}/);
  assert.match(css, /\.eva\.cvb\[data-state=idle\][^{]*\{bottom:84px!important\}/);
});
test("EVA: one click calls; real voice when available, otherwise text that is never presented as a voice call", () => {
  assert.match(widget, /if \(voiceAvailable\) void beginCall\("float"\); else ringText\(\)/);
  assert.match(widget, /setTimeout\(\(\) => \{ stopRingtone\(true\); setCallState\("chat"\); \}, 2900\)/);
  assert.match(widget, /"Conversa por texto"/);
  assert.match(popup, /Voz indisponível neste momento/);
  assert.match(widget, /navigator\.mediaDevices\.getUserMedia\(\{ audio: true \}\)/);
  assert.match(widget, /fetch\("\/api\/eva\/chat"/);
  assert.match(widget, /client\.start\(config\.assistantId/);
  assert.match(popup, /aria-labelledby="eva-mini-title"\s+data-site20-eva-mini data-lenis-prevent/);
  assert.match(sounds, /play\(425/); assert.match(sounds, /play\(880/); assert.match(sounds, /setInterval\(ring, 1600\)/);
  assert.match(widget, /callState !== "ended" \|\| errorMessage\) return;[\s\S]{0,80}1300\)/);
});
test("EVA: WhatsApp hand-off requires a configured destination", () => {
  assert.match(widget, /handoff && WHATSAPP_NUMBER && <a href=\{whatsappUrl\(\)\}/);
  assert.match(widget, /NEXT_PUBLIC_EVA_WHATSAPP_NUMBER/);
});
