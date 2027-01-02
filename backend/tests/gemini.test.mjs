import assert from "node:assert/strict";
import test from "node:test";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../dist/app.module.js";
import { ChatBudget } from "../dist/chat/chat-budget.js";

test("real SDK with intercepted transport, both characters and safe failures", async t => {
  process.env.GEMINI_API_KEY = "fake-test-key";
  const http = globalThis.fetch;
  const calls = [];
  let status = 200, output = "Respuesta";
  t.mock.method(globalThis, "fetch", async request => {
    calls.push({ url: request.url, ...await request.json() });
    if (status !== 200) return Response.json({ error: { code: status, message: "fake-test-key" } }, { status });
    return Response.json({
      status: "completed",
      steps: [{ type: "model_output", content: [{ type: "text", text: output }] }],
      usage: { total_input_tokens: 100, total_output_tokens: 5, total_tokens: 105 },
    });
  });
  const app = await NestFactory.create(AppModule, { logger: false });
  t.after(() => app.close());
  await app.listen(0, "127.0.0.1");
  const url = await app.getUrl();
  assert.deepEqual(await (await http(url + "/chat/mode")).json(), {mode:"gemini"});
  assert.equal(calls.length,0);
  const post = (characterId,emotion) => http(url + "/chat", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ characterId, emotion, message: "Ahora", history: [
      { role: "user", content: "Antes" }, { role: "assistant", content: "Hola" },
    ] }),
  });
  assert.equal((await post("otro")).status, 404);
  for (const characterId of ["messi", "san-martin"]) {
    assert.deepEqual(await (await post(characterId)).json(), { characterId, mode: "gemini", reply: "Respuesta" });
    const call = calls.at(-1);
    assert.match(call.url, /\/v1\/interactions/);
    assert.equal(call.store, false);
    assert.equal(call.model, "gemini-3.5-flash-lite");
    assert.equal(call.generation_config.max_output_tokens, 256);
    assert.deepEqual(call.input.map(step => [step.type, step.content[0].text]),
      [["user_input", "Antes"], ["model_output", "Hola"], ["user_input", "Ahora"]]);
  }
  assert.match(calls[0].system_instruction, /Messi/);
  assert.doesNotMatch(calls[0].system_instruction,/TILT_HEAD|LOWER_HEAD/);
  assert.match(calls[0].system_instruction,/FRUSTRATION/);
  assert.match(calls[1].system_instruction, /San Martín/);
  for (const [external, expected] of [[429, 429], [403, 503], [500, 502]]) {
    status = external;
    const response = await post("messi");
    assert.equal(response.status, expected);
    assert.doesNotMatch(await response.text(), /fake-test-key|mock/);
  }
  assert.equal((await post("messi","HAPPY")).status,400);
  assert.equal(calls.length,5);
  status=200;
  output="[ACTION:SIGH] Ah. [EMOTION:NEUTRAL] Bueno.";
  const response=await (await post("messi","ANGRY")).json();
  assert.equal(response.reply,"Ah. Bueno.");
  assert.equal(response.events[2].value,"NEUTRAL");
  assert.match(calls.at(-1).system_instruction,/Estado actual ANGRY/);
  output="En ese momento me dio bronca. Ya pasó.[EMOTION:NEUTRAL]";
  const settled=await (await post("messi","ANGRY")).json();
  assert.equal(settled.reply,"En ese momento me dio bronca. Ya pasó.");
  assert.deepEqual(settled.events.at(-1),{type:"emotion",value:"NEUTRAL"});
  output="Te pedí que no me insultaras.";
  const tense=await (await post("messi","ANGRY")).json();
  assert.equal(tense.events,undefined);
  output="[PAUSE:LONG]";
  assert.equal((await post("messi")).status,502);
  assert.equal(calls.length,9);
});

test("reserve before awaiting, reconcile tokens, enforce rolling minute and Pacific day", () => {
  const budget = new ChatBudget();
  const start = Date.parse("2026-12-31T08:00:00Z");
  const first = budget.reserve("a", 200000, start);
  assert.throws(() => budget.reserve("b", 1, start), { status: 429 });
  first.finish(1);
  const pending = budget.reserve("a", 1, start);
  assert.throws(() => budget.reserve("a", 1, start), { status: 429 });
  pending.finish();
  for (let i = 2; i < 12; i++) budget.reserve("a", 1, start).finish();
  assert.throws(() => budget.reserve("b", 1, start + 59999), { status: 429 });
  for (let i = 12; i < 400; i++) budget.reserve("a", 1, start + Math.floor(i / 12) * 60000).finish();
  assert.throws(() => budget.reserve("a", 1, start + 86399999), { status: 429 });
  assert.equal(budget.reserve("a", 1, start + 86400000).dailyAttempt, 1);
});
