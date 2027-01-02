import {
  actions,
  pauses,
  type DialogueEvent,
  type Gesture,
  type Emotion,
} from "./catalog.ts";
import type { Active } from "./motion.ts";
import { createSpeechMotion, type SpeechMotion } from "./speech-motion.ts";

type Output = {
  emotion: (e: Emotion) => void;
  action: (a: Active | null) => void;
  reveal: (text: string) => void;
  speaking: (motion: SpeechMotion | undefined) => void;
  warning: () => void;
};
type Voice = {
  pitch: number;
  volume: number;
  rate: number;
  voice: SpeechSynthesisVoice | null;
};
// Web Speech has no portable nonverbal sounds. Keep these short and audio-only.
const cues: Partial<
  Record<Gesture["value"], { text: string; pitch: number; rate: number }>
> = {
  LAUGH: { text: "¡Ja, ja, ja, ja!", pitch: 1.16, rate: 1.18 },
  NOD: { text: "Ajá.", pitch: 1.04, rate: 1.09 },
  SIGH: { text: "Ah…", pitch: 0.88, rate: 0.76 },
  SURPRISE: { text: "¡Oh!", pitch: 1.28, rate: 1.05 },
  FRUSTRATION: { text: "No, no…", pitch: 0.93, rate: 0.96 },
};

export async function play(
  events: DialogueEvent[],
  signal: AbortSignal,
  out: Output,
  voice: Voice,
  reduced: boolean,
) {
  if (signal.aborted) return;
  let silent = false,
    shown = "",
    pending: Gesture | undefined;
  let actionTimer: ReturnType<typeof setTimeout> | undefined;
  let finishAction: (() => void) | undefined;
  let actionDone = Promise.resolve();
  function clearAction() {
    clearTimeout(actionTimer);
    finishAction?.();
    finishAction = undefined;
    if (!signal.aborted) out.action(null);
  }
  function start(g: Gesture) {
    clearAction();
    const duration = reduced ? 300 : actions[g.value].ms;
    out.action({ value: g.value, start: performance.now(), duration });
    actionDone = new Promise<void>((resolve) => {
      finishAction = resolve;
      actionTimer = setTimeout(clearAction, duration);
    });
  }
  function pause(ms: number) {
    return new Promise<void>((resolve) => {
      const timer = setTimeout(done, ms);
      function done() {
        clearTimeout(timer);
        signal.removeEventListener("abort", done);
        resolve();
      }
      signal.addEventListener("abort", done, { once: true });
    });
  }
  function fragment(content: string, cue?: (typeof cues)[Gesture["value"]]) {
    // Concurrent gestures share the utterance so a queued sound never trails the sentence.
    const prefix = pending ? cues[pending.value]?.text : undefined;
    const lead = prefix ? prefix + " " : "";
    const rhythm = cue ? undefined : createSpeechMotion(lead + content, voice.rate);

    return new Promise<void>((resolve) => {
      const letters = Array.from(new Intl.Segmenter("es").segment(content));
      let index = 0,
        started = false,
        ended = false,
        disposed = false;
      let tick: ReturnType<typeof setTimeout>,
        timeout: ReturnType<typeof setTimeout>;
      let line: SpeechSynthesisUtterance | undefined;
      function dispose() {
        disposed = true;
        clearTimeout(tick);
        clearTimeout(timeout);
        signal.removeEventListener("abort", dispose);
        if (line && !ended) window.speechSynthesis?.cancel();
        resolve();
      }
      function check() {
        if (!disposed && index === letters.length && ended) {
          if (!cue) {
            shown += content;
            out.speaking(undefined);
          }
          dispose();
        }
      }
      function advance(boundary = 0) {
        if (disposed || index === letters.length) return;
        clearTimeout(tick);
        let letter;
        do {
          letter = letters[index++];
        } while (index < letters.length && letters[index].index <= boundary);
        out.reveal(
          shown + content.slice(0, letter.index + letter.segment.length),
        );
        if (index < letters.length)
          tick = setTimeout(
            advance,
            (42 / voice.rate) * (/[.,!?…]/.test(letter.segment) ? 4 : 1),
          );
        check();
      }
      function begin() {
        if (started || disposed) return;
        started = true;
        if (pending) {
          start(pending);
          pending = undefined;
        }
        if (cue) {
          clearTimeout(timeout);
          if (!ended) timeout = setTimeout(() => end(true), 3500);
          return;
        }
        rhythm?.start(performance.now());
        out.speaking(rhythm);
        if (reduced) {
          index = letters.length;
          out.reveal(shown + content);
        } else advance();
        clearTimeout(timeout);
        if (!ended) timeout = setTimeout(() => end(true), 60000);
      }
      function end(failed = false) {
        if (disposed || ended) return;
        ended = true;
        clearTimeout(timeout);
        if (failed && !silent) {
          silent = true;
          out.warning();
          if (line) window.speechSynthesis?.cancel();
        }
        begin();
        if (!failed && !cue) out.speaking(undefined);
        check();
      }
      signal.addEventListener("abort", dispose, { once: true });
      if (silent) return end(true);
      try {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance)
          return end(true);
        line = new SpeechSynthesisUtterance(cue?.text ?? lead + content);
        Object.assign(line, voice, { lang: voice.voice?.lang ?? "es-ES" });
        if (cue) {
          line.pitch = Math.min(2, voice.pitch * cue.pitch);
          line.rate = Math.max(0.65, Math.min(1.6, voice.rate * cue.rate));
        }
        line.onstart = begin;
        line.onpause = () => {
          if (!disposed && !ended) rhythm?.pause(performance.now());
        };
        line.onresume = () => {
          if (!disposed && !ended) rhythm?.resume(performance.now());
        };
        line.onboundary = (e) => {
          if (disposed || ended) return;
          begin();
          rhythm?.boundary(e.charIndex, performance.now(), e.name);
          const boundary = e.charIndex - lead.length;
          if (index < letters.length && letters[index].index <= boundary)
            advance(boundary);
        };
        line.onend = () => end();
        line.onerror = () => end(true);
        timeout = setTimeout(() => end(true), cue ? 2500 : 8000);
        window.speechSynthesis.speak(line);
      } catch {
        end(true);
      }
    });
  }
  function standalone(g: Gesture) {
    start(g);
    const cue = cues[g.value];
    return cue && !silent && voice.volume !== 0
      ? Promise.all([actionDone, fragment("", cue)])
      : actionDone;
  }
  signal.addEventListener("abort", clearAction, { once: true });
  try {
    for (const e of events) {
      if (signal.aborted) return;
      if (e.type === "emotion") out.emotion(e.value);
      else if (e.type === "text") await fragment(e.content);
      else if (e.type === "action" && e.mode === "concurrent") pending = e;
      else {
        pending = undefined;
        clearAction();
        if (e.type === "pause") await pause(pauses[e.value]);
        else {
          await standalone(e);
        }
      }
    }
    if (signal.aborted) return;
    if (pending) {
      const final = pending;
      pending = undefined;
      await standalone(final);
    } else await actionDone;
  } finally {
    signal.removeEventListener("abort", clearAction);
  }
}
