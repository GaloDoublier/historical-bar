import assert from "node:assert/strict";
import test from "node:test";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../dist/app.module.js";

test("public catalog and validated mock conversation", async t => {
  process.env.GEMINI_API_KEY = "";
  const app = await NestFactory.create(AppModule, { logger: false });
  t.after(() => app.close());
  await app.listen(0, "127.0.0.1");
  const url = await app.getUrl();
  const list = await (await fetch(url + "/characters")).json();
  assert.deepEqual(list.map(item => item.id), ["san-martin", "messi"]);
  const post = body => fetch(url + "/chat", {
    method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(body),
  });
  assert.deepEqual(await (await fetch(url + "/chat/mode")).json(), {mode:"mock"});
  for (const item of list) {
    assert.deepEqual(Object.keys(item).sort(), ["greeting", "id", "name"]);
    assert.deepEqual(await (await fetch(url + "/characters/" + item.id)).json(), item);
    const body = { characterId: item.id, message: "Hola" };
    const response = await post(body);
    assert.equal(response.status, 200);
    const first = await response.json();
    assert.equal(first.mode, "mock");
    assert.equal(first.characterId,item.id);
    assert.match(first.reply,/Gemini no está conectado.*pregrabada/);
    const next = await post({...body, history:[{role:"assistant", content:first.reply}]});
    assert.notEqual((await next.json()).reply, first.reply);
  }
  assert.equal((await fetch(url + "/characters/otro")).status, 404);
  assert.equal((await post({characterId:"otro", message:"hola"})).status, 404);
  for (const invalid of [{message:" "}, {message:"a".repeat(1001)}, {prompt:"x"},
    {history:[{role:"system", content:"x"}]}, {history:null},
    {history:Array(11).fill({role:"user",content:"a"})}]) {
    assert.equal((await post({characterId:"messi",message:"hola",...invalid})).status, 400);
  }
});
