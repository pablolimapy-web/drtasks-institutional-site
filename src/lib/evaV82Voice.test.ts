import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const widget = read("../components/eva/EvaCallWidget.tsx");
const motion = read("../components/eva/EvaVoiceMotion.tsx");
const popup = read("../components/eva/EvaPopup.tsx");
const css = read("../components/eva/eva-popup.css");

test("EVA voice: live status requires SDK call-start, not a demo timeout", () => {
  assert.equal((widget.match(/setCallState\("connected"\)/g) || []).length, 1);
  assert.match(widget, /client\.on\("call-start",[\s\S]*?connectedAtRef\.current = Date\.now\(\);\s*setCallState\("connected"\)/);
  assert.match(widget, /elapsed=\{callState === "connected" \? secondsLabel\(elapsed\) : ""\}/);
  assert.match(widget, /if \(!config\.publicKey \|\| !config\.assistantId\)/);
  assert.match(widget, /A chamada demorou para conectar/);
});
test("EVA voice: actual volume drives the three canvas waves and caption uses provider transcript", () => {
  assert.match(widget, /client\.on\("volume-level"[\s\S]*?volumeRef\.current = Number\.isFinite\(level\)/);
  assert.match(widget, /if \(role === "assistant"\) setVoiceCaption\(text\)/);
  assert.match(popup, /<EvaVoiceWave volumeRef=\{p\.volumeRef\}/);
  assert.match(motion, /speaking \? Math\.max\(\.025, volumeRef\.current\)/);
  assert.match(motion, /layers\.forEach/);
  assert.match(motion, /text\.split/);
  assert.doesNotMatch(motion, /speechSynthesis|Olá!/);
});
test("EVA voice: closing invalidates pending connection and stops active SDK session", () => {
  const stop = widget.slice(widget.indexOf("const stopVoice ="), widget.indexOf("const ensureVapi ="));
  assert.ok(stop.indexOf("attemptRef.current += 1") < stop.indexOf("client?.stop()"));
  assert.ok(stop.indexOf("vapiRef.current = null") < stop.indexOf("client?.stop()"));
  assert.match(widget, /getTracks\(\)\.forEach[\s\S]*?if \(attempt !== attemptRef\.current\) return;/);
  assert.match(widget, /if \(attempt !== attemptRef\.current\) client\.stop\(\)/);
  // SITE20 scopes Escape to the active mini card or native modal.
  assert.match(popup, /event\.key === "Escape"[\s\S]*?p\.onHang\(\)/);
  assert.match(widget, /const hangUp = [\s\S]*?closeWidget\(\); return; \}[\s\S]*?requestEnd\(\);/);
  assert.match(widget, /onCancel=\{event => \{event\.preventDefault\(\); closeWidget\(\);/);
  const closeWidget = widget.slice(widget.indexOf("const closeWidget ="), widget.indexOf("const sendChat ="));
  assert.match(closeWidget, /stopVoice\(\);\s*resetChat\(\)/);
  assert.match(widget, /close: \(\) => \{ stopVoice\(\)/);
});
test("EVA voice: live text goes to the same call, standalone chat uses its existing API", () => {
  const send = widget.slice(widget.indexOf("const sendText ="), widget.indexOf("const inCall ="));
  assert.match(send, /if \(callState === "connected"\)[\s\S]*?client\.send\(\{ type: "add-message", message: \{ role: "user", content: text \}, triggerResponseEnabled: true \}\)/);
  assert.ok(send.indexOf("client.send(") < send.indexOf('fetch("/api/eva/chat"'));
  assert.match(widget, /onSubmit=\{\(event\) => void sendChat\(event\)\}/);
});
test("EVA voice: reference photo rings and white control capsule, real transcript, cleanup and reduced motion", () => {
  assert.match(popup, /data-eva-end onClick=\{p\.onHang\}>Encerrar<\/button>/);
  assert.match(widget, /href="\/planos" onClick=\{closeWidget\}>Ver planos/);
  assert.match(css, /\.eva-ctl\{[^}]*background:#fff/);
  assert.match(css, /\[data-state=ringing\] \.eva-rg\{animation:evaRing 1\.7s/);
  assert.match(motion, /cancelAnimationFrame\(frame\);\s*observer\.disconnect\(\)/);
  assert.match(motion, /!motion\.matches && !document\.hidden/);
});
test("EVA voice: commercial handoff never submits lead or transcript to CRM", () => {
  assert.doesNotMatch(widget, /persistLead|fetch\("\/api\/eva\/lead"|setLeadStep|lead_captured/);
  assert.match(widget, /setHandoff\(\{ source: "ended" \}\)/);
  assert.match(widget, /href=\{WHATSAPP_NUMBER \? whatsappUrl\(\) : "\/demo"\}/);
});
