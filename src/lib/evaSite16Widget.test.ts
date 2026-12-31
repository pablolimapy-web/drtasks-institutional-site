import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { POST as retiredLead } from "../app/api/eva/lead/route.ts";
const read = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");
const widget = read("../components/eva/EvaCallWidget.tsx");
const media = read("../components/Site13MediaCoordinator.tsx");

test("SITE16: old lead endpoint returns 410, ignores input, and cannot contact CRM", async () => {
  const response = await retiredLead();
  assert.equal(response.status, 410);
  assert.equal((await response.json()).accepted, false);
  assert.doesNotMatch(read("../app/api/eva/lead/route.ts"), /fetch\(|process\.env|request\.json/);
});
test("SITE16: voice cannot use a tenant or assistant supplied by an external launcher", () => {
  assert.match(widget, /NEXT_PUBLIC_EVA_VOICE_ENABLED === "true"/);
  assert.match(widget, /tenantId: envConfig\.tenantId, publicKey: envConfig\.publicKey, assistantId: envConfig\.assistantId/);
  assert.match(widget, /variableValues: \{ tenantId: "drtasks-site", source \}/);
  assert.match(widget, /if \(!VOICE_ENABLED \|\| !config\.publicKey \|\| !config\.assistantId\)/);
});
test("SITE16: chat leaves no stale update after closing and no untrusted chat identifier is sent", () => {
  assert.match(widget, /chatAbortRef\.current\?\.abort\(\);\s*chatAbortRef\.current = null/);
  assert.match(widget, /chatAbortRef\.current !== controller/);
  assert.match(widget, /body: JSON\.stringify\(\{ input: text, previousChatId: chatId \}\)/);
  assert.match(widget, /response\.status === 409[\s\S]*?setChatId\(undefined\)/);
  assert.match(widget, /window\.addEventListener\("pagehide", onPageHide\)/);
});
test("SITE16: fallback responses clearly identified and no personal handoff text in URL", () => {
  assert.match(widget, /source: "guide"/);
  assert.match(widget, /Guia do site · resposta predefinida/);
  assert.match(read("../components/eva/EvaPopup.tsx"), /Voz indisponível neste momento/);
  const handoff = widget.slice(widget.indexOf("function whatsappUrl"), widget.indexOf("type DataLayerWindow"));
  assert.doesNotMatch(handoff, /nome|motivo|transcript|telefone/);
  assert.doesNotMatch(widget, /Especialista Dr.Tasks · online/);
});
test("SITE16: call start/stop coordinates narration and enforces duration; mute acts on real SDK", () => {
  assert.match(widget, /site16:eva-voice", \{ detail: true \}/);
  assert.match(widget, /site16:eva-voice", \{ detail: false \}/);
  assert.match(widget, /duration >= 600[\s\S]*?stopVoice\(\)/);
  assert.match(widget, /client\.setMuted\(!muted\);\s*setMuted\(!muted\)/);
  assert.match(media, /evaVoiceActive && player\.matches/);
  assert.match(media, /window\.removeEventListener\("site16:eva-voice", onEvaVoice\)/);
});
