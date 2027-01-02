import { useState } from "react";
import {
  actions,
  emotions,
  pauses,
  type Action,
  type Emotion,
  type DialogueEvent,
  type Mode,
} from "./catalog";

const keys = <T extends object>(obj: T) => Object.keys(obj) as (keyof T)[];
const modes = { blocking: "Interrumpir", concurrent: "Acompañar" };
export function Dashboard({
  emotion,
  change,
  play,
  status,
  busy,
  stop,
  preview,
}: {
  emotion: Emotion;
  change: (e: Emotion) => void;
  play: (events: DialogueEvent[]) => void;
  status: string;
  busy: boolean;
  stop: () => void;
  preview: string;
}) {
  const [selected, select] = useState<Action>("LAUGH");
  const [choices, setChoices] = useState<Partial<Record<Action, Mode>>>({});
  const mode = (a: Action) => choices[a] ?? actions[a].mode;
  const gesture = (value: Action): DialogueEvent => ({
    type: "action",
    value,
    mode: mode(value),
  });
  return (
    <section className="acting">
      <h2>Actuación</h2>
      <div className="feedback">
        <small role="status">
          {status} · {emotions[emotion]} · {busy ? "Ocupado" : "Libre"}
        </small>
        {busy && (
          <button type="button" onClick={stop}>
            Detener
          </button>
        )}
        {preview && <p>{preview}</p>}
      </div>
      <fieldset disabled={busy}>
        <label>
          Emoción
          <select
            value={emotion}
            onChange={(e) => change(e.target.value as Emotion)}
          >
            {keys(emotions).map((a) => (
              <option key={a} value={a}>
                {emotions[a]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Acción para probar
          <select
            value={selected}
            onChange={(e) => select(e.target.value as Action)}
          >
            {keys(actions).map((a) => (
              <option key={a} value={a}>
                {actions[a].label}
              </option>
            ))}
          </select>
        </label>
        {actions[selected].both ? (
          <label>
            Modo
            <select
              value={mode(selected)}
              onChange={(e) =>
                setChoices({ ...choices, [selected]: e.target.value as Mode })
              }
            >
              {keys(modes).map((m) => (
                <option value={m} key={m}>
                  {modes[m]}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <small>Solo interrumpir</small>
        )}
        <button
          type="button"
          onClick={() =>
            play([
              { type: "text", content: "Te cuento algo. " },
              gesture(selected),
              { type: "text", content: "Así empezó todo." },
            ])
          }
        >
          Probar diálogo
        </button>
        <div className="choices">
          {keys(actions).map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={a === selected}
              onClick={() => {
                select(a);
                play([gesture(a)]);
              }}
            >
              {actions[a].label}
              <br />
              <small>{modes[mode(a)]}</small>
            </button>
          ))}
        </div>
        {keys(pauses).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => play([{ type: "pause", value }])}
          >
            Pausa {{ short: "corta", medium: "media", long: "larga" }[value]}
          </button>
        ))}
      </fieldset>
    </section>
  );
}
