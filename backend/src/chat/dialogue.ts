import {
  actions,
  emotions,
  limit,
  member,
  pauses,
  type DialogueEvent,
} from "./catalog";

function directive(tag: string): DialogueEvent | undefined {
  if (!tag.endsWith("]")) return;
  const parts = tag.slice(1, -1).split(":");
  const [kind, value, mode] = parts;
  if (parts.length === 2) {
    if (kind === "EMOTION" && member(emotions, value))
      return { type: "emotion", value };
    const pause = value.toLowerCase();
    if (
      kind === "PAUSE" &&
      member(pauses, pause) &&
      value === pause.toUpperCase()
    )
      return { type: "pause", value: pause };
  }
  if (kind !== "ACTION" || !member(actions, value) || parts.length > 3) return;
  if (mode !== undefined && mode !== "BLOCKING" && mode !== "CONCURRENT")
    return;
  const preset = actions[value];
  return {
    type: "action",
    value,
    mode:
      mode && preset.both
        ? mode === "BLOCKING"
          ? "blocking"
          : "concurrent"
        : preset.mode,
  };
}

// The second alternative consumes only the protocol token on an unterminated tag.
const reserved =
  /\[(?:ACTION|EMOTION|PAUSE)(?::[^\[\]\r\n]*\]|:[\w:-]*|\]|(?=$))/gi;
export function dialogue(raw: string) {
  const events: DialogueEvent[] = [];
  let count = 0,
    cursor = 0,
    gap = "",
    reply = "";
  function append(chunk: string) {
    const content = chunk.trim();
    if (!content) {
      gap += chunk;
      return;
    }
    gap += chunk.slice(0, chunk.indexOf(content));
    const separator = !reply
      ? ""
      : gap.includes("\n")
        ? gap.replace(/[^\n]/g, "")
        : /^[,.!?;:…]/.test(content)
          ? ""
          : gap ||
              (/[\p{L}\d.!?…]$/u.test(reply) && /^[\p{L}\d¿¡]/u.test(content))
            ? " "
            : "";
    const text = separator + content;
    reply += text;
    const last = events.at(-1);
    if (last?.type === "text") last.content += text;
    else events.push({ type: "text", content: text });
    gap = chunk.slice(chunk.indexOf(content) + content.length);
  }
  for (const match of raw.matchAll(reserved)) {
    append(raw.slice(cursor, match.index));
    cursor = match.index! + match[0].length;
    const event = directive(match[0]);
    if (event && count++ < limit) events.push(event);
  }
  append(raw.slice(cursor));
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (e.type === "text") break;
    if (e.type === "action") e.mode = "blocking";
  }
  return count ? { reply, events } : { reply };
}
