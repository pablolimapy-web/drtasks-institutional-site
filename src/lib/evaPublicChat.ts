import { createHmac, timingSafeEqual } from "node:crypto";

// Public institutional assistant only. Never accept tenant or assistant IDs from visitors.
export const PUBLIC_EVA_CONTEXT = "drtasks-site";
export const MAX_EVA_INPUT = 4000;
export const MAX_EVA_BODY = 24000;
const TOKEN_TTL_MS = 30 * 60 * 1000;
const ID = /^[a-zA-Z0-9_-]{1,200}$/;

type RecordValue = Record<string, unknown>;
function object(value: unknown): RecordValue | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? value as RecordValue : undefined;
}

function signature(payload: string, key: string, assistantId: string) {
  return createHmac("sha256", key).update("drtasks-eva-chat-v1\0").update(assistantId).update("\0").update(payload).digest("base64url");
}

export function signConversation(id: unknown, key: string, assistantId: string, now = Date.now()) {
  if (typeof id !== "string" || !ID.test(id)) return undefined;
  const payload = Buffer.from(JSON.stringify({ id, exp: now + TOKEN_TTL_MS })).toString("base64url");
  return payload + "." + signature(payload, key, assistantId);
}

export function readConversation(token: unknown, key: string, assistantId: string, now = Date.now()) {
  if (typeof token !== "string" || token.length > 1024) return undefined;
  const [payload, mac, extra] = token.split(".");
  if (!payload || !mac || extra !== undefined || !/^[\w-]+$/.test(payload) || !/^[\w-]+$/.test(mac)) return undefined;
  const expected = Buffer.from(signature(payload, key, assistantId));
  const actual = Buffer.from(mac);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return undefined;
  try {
    const data = object(JSON.parse(Buffer.from(payload, "base64url").toString("utf8")));
    return data && typeof data.id === "string" && ID.test(data.id) && typeof data.exp === "number"
      && data.exp > now && data.exp <= now + TOKEN_TTL_MS ? data.id : undefined;
  } catch { return undefined; }
}

export function parseEvaInput(value: unknown) {
  const body = object(value);
  if (!body || typeof body.input !== "string") return undefined;
  const input = body.input.trim();
  if (!input || input.length > MAX_EVA_INPUT) return undefined;
  if (body.previousChatId !== undefined && (typeof body.previousChatId !== "string" || body.previousChatId.length > 1024)) return undefined;
  return { input, previousChatId: body.previousChatId as string | undefined };
}

function textContent(value: unknown) {
  if (typeof value === "string") return value.trim().slice(0, 8000);
  if (!Array.isArray(value)) return "";
  return value.map(part => {
    const entry = object(part);
    return typeof entry?.text === "string" ? entry.text : typeof entry?.content === "string" ? entry.content : "";
  }).filter(Boolean).join("\n").trim().slice(0, 8000);
}

// Tool results may suggest only a public demo or a human contact. No writes, no bookings,
// no forwarding user data and no arbitrary URLs supplied by the assistant.
export function extractEvaReply(payload: unknown) {
  const root = object(payload);
  const output = Array.isArray(root?.output) ? root.output : [];
  const messages = Array.isArray(root?.messages) ? root.messages : [];
  let response = "";
  for (const item of [...output].reverse()) {
    const entry = object(item);
    if (!entry || (entry.role && entry.role !== "assistant") || entry.type === "tool-call") continue;
    response = textContent(entry.content);
    if (response) break;
  }
  if (!response) {
    for (const item of [...messages].reverse()) {
      const entry = object(item);
      if (entry?.role !== "assistant") continue;
      response = textContent(entry.content);
      if (response) break;
    }
  }
  let handoff = false;
  let show: string | undefined;
  let visited = 0;
  function scan(value: unknown, depth = 0) {
    if (depth > 8 || ++visited > 3000 || !value || typeof value !== "object") return;
    const entry = object(value);
    const fn = object(entry?.function);
    const name = fn?.name ?? entry?.name;
    if (name === "encaminhar_whatsapp") handoff = true;
    if (name === "mostrar_modulo" && !show) {
      let args = fn?.arguments ?? entry?.arguments;
      if (typeof args === "string" && args.length < 2000) {
        try { args = JSON.parse(args); } catch { args = undefined; }
      }
      const fields = object(args);
      const candidate = fields?.modulo ?? fields?.module;
      if (typeof candidate === "string" && candidate.length <= 80) show = candidate;
    }
    for (const child of Object.values(value)) scan(child, depth + 1);
  }
  scan(output);
  return { response, handoff, show: show ? { modulo: show } : null };
}

// A conservative per-process circuit breaker. Infra must also impose distributed quotas.
export function createEvaBudget(maxRequests = 40, maxConcurrent = 6, intervalMs = 60000) {
  let windowStart = 0, used = 0, active = 0;
  return (now = Date.now()) => {
    if (now - windowStart >= intervalMs) { windowStart = now; used = 0; }
    if (used >= maxRequests || active >= maxConcurrent) return undefined;
    used += 1;
    active += 1;
    let released = false;
    return () => { if (!released) { released = true; active -= 1; } };
  };
}

export async function readEvaBody(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) throw new Error("invalid");
  if (Number(request.headers.get("content-length")) > MAX_EVA_BODY) throw new Error("large");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("invalid");
  const decoder = new TextDecoder();
  let bytes = 0, raw = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_EVA_BODY) { void reader.cancel().catch(() => undefined); throw new Error("large"); }
      raw += decoder.decode(value, { stream: true });
    }
    return JSON.parse(raw + decoder.decode());
  } finally { reader.releaseLock(); }
}

export function createEvaChatHandler(env: NodeJS.ProcessEnv, fetcher: typeof fetch = fetch) {
  const acquire = createEvaBudget();
  const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  return async (request: Request) => {
    const key = env.VAPI_PRIVATE_API_KEY?.trim();
    const assistantId = (env.VAPI_ASSISTANT_ID || env.NEXT_PUBLIC_VAPI_ASSISTANT_ID)?.trim();
    if (env.EVA_PUBLIC_CHAT_ENABLED !== "true" || !key || !assistantId) return json({ error: "Atendimento por IA indisponível." }, 503);
    const origin = request.headers.get("origin");
    const allowedOrigin = env.EVA_PUBLIC_ORIGIN || new URL(request.url).origin;
    if (origin && origin !== allowedOrigin) return json({ error: "Origem não permitida." }, 403);
    let parsed;
    try { parsed = parseEvaInput(await readEvaBody(request)); }
    catch (error) { return json({ error: "Mensagem inválida." }, error instanceof Error && error.message === "large" ? 413 : 400); }
    if (!parsed) return json({ error: "Mensagem inválida." }, 400);
    const previous = parsed.previousChatId === undefined ? undefined : readConversation(parsed.previousChatId, key, assistantId);
    if (parsed.previousChatId !== undefined && !previous) return json({ error: "Conversa expirada. Envie novamente para iniciar outra.", code: "conversation_expired" }, 409);
    const release = acquire();
    if (!release) return json({ error: "Atendimento temporariamente ocupado." }, 429);
    try {
      const upstream = await fetcher("https://api.vapi.ai/chat", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          assistantId, input: parsed.input, ...(previous ? { previousChatId: previous } : {}),
          assistantOverrides: { variableValues: { tenantId: PUBLIC_EVA_CONTEXT, channel: "website-text-fallback" } },
        }),
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(15000)]),
        cache: "no-store",
        redirect: "error",
      });
      if (!upstream.ok) return json({ error: "Atendimento por IA indisponível." }, 502);
      const data = await upstream.json();
      const reply = extractEvaReply(data);
      if (!reply.response && !reply.handoff && !reply.show) return json({ error: "A IA não retornou uma resposta." }, 502);
      return json({ ...reply, chatId: signConversation(object(data)?.id, key, assistantId) });
    } catch { return json({ error: "Atendimento por IA indisponível." }, 502); }
    finally { release(); }
  };
}
