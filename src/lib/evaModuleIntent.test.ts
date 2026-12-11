import { test } from "node:test";
import assert from "node:assert/strict";
import { moduleFromIntent, resolveModule } from "./evaModuleIntent.ts";

const opens: [string, string][] = [
  ["consegue me mostrar a tela de tarfeas?", "projects"],
  ["me mostra as tarefas", "projects"],
  ["consegue me mostrar a tela de fluxos?", "fluxos"],
  ["me faça uma demosntração do dr tasks", "fluxos"],
  ["mosta o sistema", "fluxos"],
  ["quero conhecer o dr tasks", "fluxos"],
  ["tem como ver funcionando?", "fluxos"],
  ["me mostra o finaceiro", "finance"],
  ["mostra o fluxo de caixa", "finance"],
  ["me mostra as cotações", "quotes"],
  ["quero ver as solicitaçoes", "requests"],
  ["me mostra o chat", "chat"],
  ["mostra o apontamento de horas da equipe", "team-time"],
  ["me mostra os arquivos", "resources"],
  ["como é o projeto na prática?", "projects"],
];

const ignores = [
  "quero agendar uma demonstração do dr tasks",
  "quanto custa?",
  "como funciona o DR TASKS?",
  "fala sobre o sistema",
  "me mostra agora",
  "Atende construtoras?",
];

for (const [message, expected] of opens) {
  test(`opens ${expected}: "${message}"`, () => assert.equal(moduleFromIntent(message), expected));
}

for (const message of ignores) {
  test(`does not open a demo: "${message}"`, () => assert.equal(moduleFromIntent(message), null));
}

test("resolves the tool ids, old and new", () => {
  assert.equal(resolveModule("team"), "team-time");
  assert.equal(resolveModule("team-time"), "team-time");
  assert.equal(resolveModule("projects"), "projects");
  assert.equal(resolveModule("finance"), "finance");
  assert.equal(resolveModule("quotes"), "quotes");
  assert.equal(resolveModule("Financeiro"), "finance");
  assert.equal(resolveModule(""), null);
});
