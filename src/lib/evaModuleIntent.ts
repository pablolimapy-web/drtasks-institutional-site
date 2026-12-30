import type { HomeCommercialModuleId } from "./homeCommercialNarrative";

/**
 * Works out which module Eva should show on screen, from what the visitor
 * typed or from the argument of Eva's `mostrar_modulo` tool. Visitors type
 * fast ("tarfeas", "finaceiro", "demosntração"), so words are compared with
 * a small edit distance instead of exact spelling.
 */

type ModuleId = HomeCommercialModuleId;

const MODULE_IDS: readonly ModuleId[] = ["fluxos", "projects", "finance", "quotes", "requests", "chat", "team-time", "resources"];

// Older tool ids still accepted from Eva.
const LEGACY_IDS: Record<string, ModuleId> = { team: "team-time", location: "resources" };

type Keywords = {
  /** Multi-word expressions, matched as written (accents ignored). */
  phrases?: string[];
  /** Word stems: a word matches when it starts with the stem, allowing one typo. */
  stems?: string[];
  /** Short words that must match whole and exactly. */
  words?: string[];
};

// Order matters when a sentence names two modules: the first one listed wins.
const MODULE_KEYWORDS: [ModuleId, Keywords][] = [
  ["finance", { phrases: ["fluxo de caixa", "contas a pagar", "contas a receber", "resultado de obra"], stems: ["financ", "pagament", "concilia", "receita", "despesa", "faturament"], words: ["banco", "bancos", "caixa"] }],
  ["team-time", { phrases: ["equipe e tempo"], stems: ["equipe", "tempo", "cronometro", "timer", "apontament", "produtividade"], words: ["hora", "horas"] }],
  ["quotes", { phrases: ["pedido de compra"], stems: ["cotac", "cotar", "fornecedor", "proposta", "compras"], words: ["compra"] }],
  ["requests", { phrases: ["pedido de gasto"], stems: ["solicita", "aprovac", "alcada"] }],
  ["projects", { phrases: ["relatorio diario"], stems: ["projeto", "tarefa", "kanban", "gantt", "cronograma", "orcament"] }],
  ["chat", { stems: ["conversa", "mensage"], words: ["chat", "chats"] }],
  ["resources", { stems: ["recurso", "arquivo", "documento", "pasta", "assinatura", "evidencia"], words: ["foto", "fotos"] }],
  ["fluxos", { phrases: ["ordem de servico", "ordens de servico"], stems: ["fluxos", "fluxo", "etapa", "medicao", "medicoes"], words: ["os", "obra", "obras", "fluxos"] }],
];

// Asking to see something on screen.
const SHOW: Keywords = {
  phrases: ["como e o", "como e a", "como fica", "na pratica", "tem um exemplo", "tem uma demo", "quero ver"],
  stems: ["mostr", "demonstr", "apresent", "exib", "conhecer"],
  words: ["ver", "veja", "abre", "abrir", "tour", "demo", "most", "mosta", "mota"],
};

// "Agendar uma demonstração" is a meeting with the team, not the on-screen demo.
const SCHEDULE: Keywords = {
  phrases: ["falar com", "ligacao com"],
  stems: ["agend", "reuniao", "especialista", "horario"],
  words: ["marcar", "marca", "marco"],
};

// The product in general: no module named, so open the FluxOS.
const PRODUCT: Keywords = {
  phrases: ["dr tasks", "na pratica"],
  stems: ["drtasks", "sistema", "plataforma", "produto", "software", "modulo", "funcionando"],
  words: ["tela", "telas"],
};

export function normalize(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim();
}

// Optimal string alignment distance: insert, delete, substitute or swap two neighbours.
function distance(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

function wordMatchesStem(word: string, stem: string) {
  if (word.startsWith(stem)) return true;
  // Short stems only match exactly; one typo in a 4-letter word changes the word.
  if (stem.length < 5 || word.length < stem.length - 1) return false;
  return [stem.length - 1, stem.length, stem.length + 1].some((size) => distance(word.slice(0, size), stem) <= 1);
}

function matches(text: string, keywords: Keywords) {
  const words = text.split(" ");
  return Boolean(
    keywords.phrases?.some((phrase) => ` ${text} `.includes(` ${phrase} `))
      || keywords.words?.some((exact) => words.includes(exact))
      || keywords.stems?.some((stem) => words.some((word) => wordMatchesStem(word, stem))),
  );
}

/** A module id, or the module named in free text; null when none is named. */
export function resolveModule(value: unknown): ModuleId | null {
  if (typeof value !== "string" || value.length > 4000) return null;
  const text = normalize(value);
  if (!text) return null;
  if ((MODULE_IDS as readonly string[]).includes(text)) return text as ModuleId;
  if (Object.prototype.hasOwnProperty.call(LEGACY_IDS, text)) return LEGACY_IDS[text];
  return MODULE_KEYWORDS.find(([, keywords]) => matches(text, keywords))?.[0] ?? null;
}

/** The module to open when the visitor asks to see the product; null otherwise. */
export function moduleFromIntent(message: string): ModuleId | null {
  const text = normalize(message);
  if (!matches(text, SHOW) || matches(text, SCHEDULE)) return null;
  return resolveModule(text) ?? (matches(text, PRODUCT) ? "fluxos" : null);
}
