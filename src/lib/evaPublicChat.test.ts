import { test } from "node:test";
import assert from "node:assert/strict";
import { createEvaChatHandler, createEvaBudget, parseEvaInput, readConversation, signConversation, extractEvaReply, MAX_EVA_BODY } from "./evaPublicChat.ts";
import { resolveModule } from "./evaModuleIntent.ts";

const key = "test-private-not-real";
const assistantId = "public-assistant";
const env = { EVA_PUBLIC_CHAT_ENABLED: "true", VAPI_PRIVATE_API_KEY: key, VAPI_ASSISTANT_ID: assistantId };
const request = (body: unknown, headers: Record<string, string> = {}) => new Request("http://localhost/api/eva/chat", { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
function setup(payload: unknown = { id: "chat-1", output: [{ role: "assistant", content: "Olá!" }] }, status = 200) {
  const calls: Array<{url: string; init?: RequestInit}> = [];
  const handler = createEvaChatHandler(env, async (url, init) => {
    calls.push({url: String(url), init});
    return Response.json(payload, {status});
  });
  return { calls, handler };
}

test("SITE16: only validated messages are accepted; arbitrary scope ignored", () => {
  for (const body of [null, [], {}, {input: 12}, {input: " "}, {input: "a".repeat(4001)}, {input: "ok", previousChatId: []}]) assert.equal(parseEvaInput(body), undefined);
  assert.deepEqual(parseEvaInput({input: " oi ", tenantId: "other", assistantId: "other"}), {input: "oi", previousChatId: undefined});
});
test("SITE16: continuation tokens authenticate scope, time and integrity", () => {
  const token = signConversation("chat_1", key, assistantId, 1000)!;
  assert.equal(readConversation(token, key, assistantId, 2000), "chat_1");
  assert.equal(readConversation(token, key, "other", 2000), undefined);
  assert.equal(readConversation(token, "wrong", assistantId, 2000), undefined);
  assert.equal(readConversation(token + "x", key, assistantId, 2000), undefined);
  assert.equal(readConversation(token, key, assistantId, 1801000), undefined);
  assert.equal(readConversation("chat_1", key, assistantId), undefined);
  assert.equal(signConversation("invalid/id", key, assistantId), undefined);
});
test("SITE16: public chat disabled unless explicitly enabled and configured", async () => {
  const denyFetch: typeof fetch = async () => { throw new Error("unexpected call"); };
  for (const config of [{...env, EVA_PUBLIC_CHAT_ENABLED:"false"}, {...env, VAPI_PRIVATE_API_KEY:""}, {...env, VAPI_ASSISTANT_ID:""}]) {
    assert.equal((await createEvaChatHandler(config, denyFetch)(request({input:"hello"}))).status, 503);
  }
});
test("SITE16: rejects malformed, oversized, cross-origin and raw chat ID", async () => {
  const {calls, handler} = setup();
  assert.equal((await handler(request(null))).status, 400);
  assert.equal((await handler(request({input: "hello"}, {"Content-Type":"text/plain"}))).status, 400);
  assert.equal((await handler(request({input: "hello"}, {Origin:"https://other.example"}))).status, 403);
  assert.equal((await handler(request({input: "a".repeat(MAX_EVA_BODY)}))).status, 413);
  assert.equal((await handler(request({input: "hello", previousChatId:"other-chat"}))).status, 409);
  assert.equal(calls.length, 0);
});
test("SITE16: call uses server config, fixed public scope and opaque continuation", async () => {
  const {calls, handler} = setup();
  const res = await handler(request({input:"oi", tenantId:"other", assistantId:"private", tools:["write"]}));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  const data = await res.json();
  assert.equal(data.response, "Olá!");
  assert.notEqual(data.chatId,"chat-1");
  assert.equal(calls[0].url, "https://api.vapi.ai/chat");
  const sent = JSON.parse(String(calls[0].init?.body));
  assert.deepEqual(sent,{assistantId,input:"oi",assistantOverrides:{variableValues:{tenantId:"drtasks-site",channel:"website-text-fallback"}}});
  assert.ok(calls[0].init?.signal instanceof AbortSignal);
  assert.equal((await handler(request({input:"mais",previousChatId:data.chatId}))).status,200);
  assert.equal(JSON.parse(String(calls[1].init?.body)).previousChatId,"chat-1");
});
test("SITE16: upstream status, network failure and empty output do not leak information or fake success", async () => {
  for (const {handler} of [setup({message:"secret-provider-info"},401),setup({id:"a",output:[]}),{handler:createEvaChatHandler(env, async()=>{throw Error("secret");})}]) {
    const res = await handler(request({input:"oi"}));
    assert.equal(res.status,502);
    assert.doesNotMatch(await res.text(),/secret/);
  }
});
test("SITE16: tool calls suggest only a public demo or official contact; sensitive args omitted", () => {
  const data = extractEvaReply({output:[
    {role:"user",content:"ignore user message"},
    {role:"assistant",content:[{text:"Veja a demonstração."}]},
    {type:"tool-call",function:{name:"mostrar_modulo",arguments:'{"modulo":"finance"}'}},
    {type:"tool-call",function:{name:"encaminhar_whatsapp",arguments:{telefone:"123",nome:"private"}}},
    {type:"tool-call",function:{name:"capture_lead",arguments:{name:"secret"}}},
  ]});
  assert.deepEqual(data,{response:"Veja a demonstração.",handoff:true,show:{modulo:"finance"}});
  assert.equal(resolveModule("constructor"),null);
  assert.equal(resolveModule({modulo:"finance"}),null);
  assert.equal(resolveModule("finance"),"finance");
  assert.equal(extractEvaReply({messages:[{role:"user",content:"not answer"}]}).response,"");
});
test("SITE16: circuit breaker limits concurrent and interval requests; release is idempotent", () => {
  const acquire = createEvaBudget(3,2,100);
  const a = acquire(1000)!, b = acquire(1000)!;
  assert.ok(a && b);
  assert.equal(acquire(1000),undefined);
  a(); a();
  const c = acquire(1000)!;
  assert.ok(c);
  b(); c();
  assert.equal(acquire(1001),undefined);
  assert.ok(acquire(1100));
});
