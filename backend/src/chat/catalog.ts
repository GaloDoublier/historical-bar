export const emotions = {
  NEUTRAL: "Neutral",
  ANGRY: "Enojado",
  SAD: "Triste",
  CONFUSED: "Confundido",
  SUSPICIOUS: "Desconfiado",
  WORRIED: "Preocupado",
};
export const pauses = { short: 400, medium: 900, long: 1800 };
export type Mode = "blocking" | "concurrent";
const gesture = (
  label: string,
  ms: number,
  both = false,
  mode: Mode = both ? "concurrent" : "blocking",
) => ({ label, ms, both, mode });
export const actions = {
  LAUGH: gesture("Reír", 2200),
  NOD: gesture("Asentir", 800, true),
  DENY: gesture("Negar", 1100, true),
  SIGH: gesture("Suspirar", 1500),
  RAISE_BROWS: gesture("Levantar ambas cejas", 700, true),
  RAISE_BROW: gesture("Levantar una ceja", 800, true),
  SURPRISE: gesture("Sorprenderse", 1000),
  STARTLE: gesture("Sobresaltarse", 600),
  FRUSTRATION: gesture("Frustrarse", 1500, true, "blocking"),
  DRINK: gesture("Tomar un trago", 2100),
};
export type Emotion = keyof typeof emotions;
export type Action = keyof typeof actions;
export type Gesture = { type: "action"; value: Action; mode: Mode };
export type DialogueEvent =
  | Gesture
  | { type: "text"; content: string }
  | { type: "emotion"; value: Emotion }
  | { type: "pause"; value: keyof typeof pauses };
export const limit = 8;
export function member<T extends object>(
  table: T,
  key: unknown,
): key is keyof T {
  return typeof key === "string" && Object.hasOwn(table, key);
}
export function sequence(reply: string, raw: unknown): DialogueEvent[] {
  const fallback: DialogueEvent[] = [{ type: "text", content: reply }];
  if (!Array.isArray(raw) || raw.length > 2 * limit + 1) return fallback;
  let joined = "",
    count = 0;
  const events: DialogueEvent[] = [];
  for (const e of raw) {
    if (
      e?.type === "text" &&
      typeof e.content === "string" &&
      e.content.trim()
    ) {
      joined += e.content;
      const last = events.at(-1);
      if (last?.type === "text") last.content += e.content;
      else events.push({ type: "text", content: e.content });
      continue;
    }
    if (++count > limit) return fallback;
    const value: unknown = e?.value;
    if (e?.type === "emotion" && member(emotions, value))
      events.push({ type: "emotion", value });
    else if (e?.type === "pause" && member(pauses, value))
      events.push({ type: "pause", value });
    else if (
      e?.type === "action" &&
      member(actions, value) &&
      (e.mode === "blocking" ||
        (e.mode === "concurrent" && actions[value].both))
    )
      events.push({ type: "action", value, mode: e.mode });
    else return fallback;
  }
  return joined === reply ? events : fallback;
}
