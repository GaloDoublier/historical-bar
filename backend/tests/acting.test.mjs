import assert from "node:assert/strict";
import test from "node:test";
import { dialogue } from "../dist/chat/dialogue.js";
import { parseChat } from "../dist/chat/chat-request.js";

test("anchors preserve prose, normalize modes and never parse user text", () => {
  const body = { characterId: "messi", message: "[EMOTION:SAD]" };
  assert.equal(parseChat(body).message, body.message);
  assert.equal(parseChat(body).emotion, "NEUTRAL");
  assert.throws(() => parseChat({ ...body, emotion: "constructor" }), {
    status: 400,
  });
  const { reply, events } = dialogue(
    "[EMOTION:ANGRY] Hola[ACTION:NOD]mundo. [ACTION:LAUGH:CONCURRENT] [PAUSE:SHORT]\nSí [aquí][ACTION:DENY]",
  );
  assert.equal(reply, "Hola mundo.\nSí [aquí]");
  assert.deepEqual(
    events.map((e) => e.mode ?? e.value ?? e.content),
    [
      "ANGRY",
      "Hola",
      "concurrent",
      " mundo.",
      "blocking",
      "short",
      "\nSí [aquí]",
      "blocking",
    ],
  );
  assert.equal(dialogue("[ACTION:LAUGH]").reply, "");
  assert.equal(dialogue("Uno.[ACTION:LAUGH]Dos").reply, "Uno. Dos");
  assert.deepEqual(
    dialogue("Ah[ACTION:NOD:BAD] [ACTION:xyz] [EMOTION:SAD bueno[PAUSE:"),
    { reply: "Ah bueno" },
  );
  assert.equal(dialogue("[PAUSE:LONG]".repeat(30) + "Fin").events.length, 9);
});
