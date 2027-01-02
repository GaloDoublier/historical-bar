export type SpeechMotion = ReturnType<typeof createSpeechMotion>;

// Web Speech supplies text offsets, not audio samples. Anchor the estimated
// syllables to each reported word, or play the full score on voices without cues.
export function createSpeechMotion(text: string, rate: number) {
  const words = Array.from(text.matchAll(/[\p{L}\p{N}]+/gu));
  const pulses: { start: number; end: number; height: number }[] = [];
  const firstPulse: number[] = [];
  let time = 0;
  for (const [i, match] of words.entries()) {
    const word = match[0].toLowerCase();
    firstPulse.push(pulses.length);
    const vowels = word.match(/[aeiouáéíóúü]+/g) ?? [""];
    const duration = (105 + 16 * word.length / vowels.length) / rate;
    for (const vowel of vowels) {
      const height = /[aá]/.test(vowel) ? .95 : /[eoéó]/.test(vowel) ? .76 : .53;
      pulses.push({ start: time, end: time + duration, height });
      time += duration;
    }
    const gap = text.slice(match.index + word.length, words[i+1]?.index);
    time += (/[.!?…]/.test(gap) ? 350 : /[,;:]/.test(gap) ? 190 : 32) / rate;
  }

  let origin = 0, limit = time, cursor = 0, lastWord = -1;
  let sentenceOnly = true;
  let paused: number | undefined;
  return {
    start(now: number) { origin = now; },
    boundary(index: number, now: number, name: string) {
      const i = words.findIndex(word => word.index + word[0].length > index);
      if (i < 0 || i < lastWord || paused !== undefined) return;
      // Some voices announce the sentence before the first word at the same index.
      if (name === "sentence" && !sentenceOnly) return;
      if (i === lastWord && !sentenceOnly) return;
      sentenceOnly = name === "sentence";
      cursor = firstPulse[i];
      origin = now - pulses[cursor].start;
      lastWord = i;
      // Never anticipate the next word during a spoken pause. Sentence-only
      // engines still need estimated timing for the rest of the sentence.
      limit = sentenceOnly ? time : pulses[firstPulse[i+1]]?.start ?? time;
    },
    pause(now: number) { paused ??= now; },
    resume(now: number) {
      if (paused !== undefined) origin += now - paused;
      paused = undefined;
    },
    opening(now: number) {
      const elapsed = now - origin;
      if (paused !== undefined || elapsed >= limit) return 0;
      while (cursor < pulses.length && elapsed >= pulses[cursor].end) cursor++;
      const pulse = pulses[cursor];
      if (!pulse || elapsed < pulse.start) return 0;
      const phase = (elapsed - pulse.start) / (pulse.end - pulse.start);
      return pulse.height * Math.sin(Math.PI * phase);
    },
  };
}
