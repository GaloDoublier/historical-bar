import assert from "node:assert/strict";
import test from "node:test";
import { actions, sequence } from "../src/features/chat/catalog.ts";
import { compose, profiles } from "../src/features/chat/motion.ts";
import { play } from "../src/features/chat/timeline.ts";
import { saveEmotion, loadEmotion } from "../src/features/chat/history.ts";

const text = (content) => ({ type: "text", content });
const laugh = { type: "action", value: "LAUGH", mode: "blocking" };
const nod = { type: "action", value: "NOD", mode: "concurrent" };
test("catalog, channel restoration and safe fallback", () => {
  assert.equal(Object.keys(actions).length, 10);
  assert.equal(Object.keys(profiles).length, 6);
  for (const value in actions) {
    const frame = (t) =>
      compose(
        profiles.ANGRY,
        { value, start: 0, duration: 100 },
        t,
        false,
        0.1,
        0,
      );
    assert.deepEqual(frame(100), frame(0));
  }
  const frame = compose(
    profiles.ANGRY,
    { value: "NOD", start: 0, duration: 100 },
    25,
    false,
    0,
    0.8,
  );
  assert.equal(frame.mouth, 0.8);
  assert.equal(frame.brows[0].angle, profiles.ANGRY.angle);
  assert.ok(frame.transform);
  assert.deepEqual(
    sequence("Hola", [{ ...laugh, mode: "concurrent" }, text("Hola")]),
    [text("Hola")],
  );
  assert.deepEqual(sequence("Hola", [text("Ho"), text("la")]), [text("Hola")]);
  assert.deepEqual(sequence("Hola", [text("Otra")]), [text("Hola")]);
});
test("storage isolated and reset", () => {
  const map = new Map();
  globalThis.window = {
    localStorage: {
      setItem: (k, v) => map.set(k, v),
      removeItem: (k) => map.delete(k),
      getItem: (k) => map.get(k),
    },
  };
  saveEmotion("a", "SAD");
  assert.equal(loadEmotion("a"), "SAD");
  assert.equal(loadEmotion("b"), "NEUTRAL");
  saveEmotion("a", "NEUTRAL");
  assert.equal(map.size, 0);
});
function setup(t, events) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const lines = [],
    motions = [],
    log = [],
    controller = new AbortController();
  globalThis.SpeechSynthesisUtterance = class {
    constructor(content) {
      this.content = content;
    }
  };
  globalThis.window = {
    SpeechSynthesisUtterance,
    speechSynthesis: {
      speak: (line) => lines.push(line),
      cancel: () => log.push("cancel"),
    },
  };
  const done = play(
    events,
    controller.signal,
    {
      action: (a) => log.push(a?.value),
      reveal: (s) => log.push(s),
      speaking: (motion) => {
        motions.push(motion);
        log.push(Boolean(motion));
      },
      emotion: (e) => log.push(e),
      warning: () => log.push("error"),
    },
    { rate: 1, pitch: 1, volume: 1 },
    false,
  );
  return {
    done,
    motions,
    controller,
    lines,
    log,
    tick: async (ms) => {
      t.mock.timers.tick(ms);
      await Promise.resolve();
    },
  };
}
test("speech follows word offsets including the nod prefix and releases the jaw", async (t) => {
  const { lines, motions, controller, done } = setup(t, [nod, text("A")]);
  const line = lines[0];
  line.onstart();
  line.onboundary({ charIndex: line.content.indexOf(" A") + 1, name: "word" });
  const motion = motions[0];
  assert.ok(motion.opening(performance.now() + 60) > .9);
  line.onpause();
  assert.equal(motion.opening(performance.now() + 60), 0);
  line.onresume();
  line.onend();
  assert.equal(motions.at(-1), undefined);
  controller.abort();
  await done;
});
test("wait for speech, laugh, resume with nod and finish its tail", async (t) => {
  const { lines, log, tick, done } = setup(t, [
    text("A"),
    laugh,
    nod,
    text("B"),
  ]);
  lines[0].onstart();
  await tick(100);
  assert.ok(!log.includes("LAUGH"));
  lines[0].onend();
  await tick(0);
  assert.equal(log.at(-1), "LAUGH");
  await tick(2199);
  assert.equal(lines.length, 2);
  assert.match(lines[1].content, /Ja/);
  lines[1].onstart();
  lines[1].onend();
  await tick(1);
  await tick(0);
  assert.equal(lines[2].content, "Ajá. B");
  lines[2].onstart();
  assert.deepEqual(log.slice(-3), ["NOD", true, "AB"]);
  lines[2].onend();
  await tick(800);
  await done;
  assert.equal(log.at(-1), undefined);
});
for (const events of [
  [laugh],
  [nod, text("ABC")],
  [{ type: "pause", value: "long" }],
  [text("A")],
]) {
  test("abort discards pending events during " + events[0].type, async (t) => {
    const { lines, controller, done, tick, log } = setup(t, [
      ...events,
      { type: "emotion", value: "SAD" },
    ]);
    lines[0]?.onstart();
    controller.abort();
    await done;
    lines[0]?.onend();
    await tick(70000);
    assert.ok(!log.includes("SAD"));
  });
}
test("voice timeout falls back once", async (t) => {
  const { done, tick, log } = setup(t, [
    text("A"),
    { type: "emotion", value: "ANGRY" },
    text("B"),
  ]);
  await tick(8000);
  await done;
  assert.equal(log.filter((x) => x === "error").length, 1);
  assert.ok(log.includes("AB"));
});

for (const value of ["LAUGH", "NOD", "SIGH", "SURPRISE", "FRUSTRATION"]) {
  test(
    "standalone voice stays out of visible dialogue: " + value,
    async (t) => {
      const { lines, log, done, tick } = setup(t, [
        { type: "action", value, mode: actions[value].mode },
      ]);
      assert.equal(lines.length, 1);
      lines[0].onstart();
      lines[0].onboundary({ charIndex: 1 });
      lines[0].onend();
      await tick(2500);
      await done;
      assert.ok(!log.includes(lines[0].content));
      assert.ok(!log.includes(true));
    },
  );
}
