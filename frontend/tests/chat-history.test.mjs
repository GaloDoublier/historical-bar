import test from "node:test";
import assert from "node:assert/strict";
import { loadHistory, saveHistory } from "../src/features/chat/history.ts";

test("completed conversations survive reopening and reset independently", t => {
  const data = new Map();
  globalThis.window = { localStorage: {
    getItem: key => data.get(key),
    setItem: (key,value) => data.set(key,value),
    removeItem: key => data.delete(key),
  }};
  t.after(()=>{delete globalThis.window;});
  const turns = [{role:"user",content:"Hola"},{role:"assistant",content:"Buenas",mode:"gemini"}];
  assert.ok(saveHistory("messi",turns));
  assert.deepEqual(loadHistory("messi"),turns);
  assert.deepEqual(loadHistory("san-martin"),[]);
  saveHistory("san-martin",turns);
  assert.ok(saveHistory("messi",[]));
  assert.deepEqual(loadHistory("messi"),[]);
  assert.deepEqual(loadHistory("san-martin"),turns);
  for(const invalid of ["{",JSON.stringify(turns.slice(0,1)),JSON.stringify(turns.toReversed())]){
    window.localStorage.getItem=()=>invalid;
    assert.deepEqual(loadHistory("messi"),[]);
  }
  delete window.localStorage;
  assert.deepEqual(loadHistory("messi"),[]);
  assert.equal(saveHistory("messi",turns),false);
});
