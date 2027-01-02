import test from "node:test";
import assert from "node:assert/strict";
import { createSpeechMotion } from "../src/features/chat/speech-motion.ts";
import { smoothSpeech } from "../src/features/puppet/audio-math.ts";

test("the jaw eases between syllables at conversational rates and closes in pauses", () => {
  for (const rate of [.8, .9]) {
    for (const fps of [30, 60, 120]) {
      const motion = createSpeechMotion("Palabra, después.", rate);
      motion.start(0);
      motion.boundary(0, 0, "word");
      let jaw = 0, peak = 0, travel = 0, rawTravel = 0, previous = 0;
      for (let i = 0; i <= fps; i++) {
        const ms = i * 1000 / fps;
        const target = motion.opening(ms);
        const next = smoothSpeech(jaw, target, 1 / fps);
        travel += Math.abs(next - jaw);
        rawTravel += Math.abs(target - previous);
        peak = Math.max(peak, next);
        if (ms > 110 && ms < 420) assert.ok(next > .15);
        previous = target;
        jaw = next;
      }
      assert.ok(peak > .5 && peak < .8);
      assert.ok(travel < rawTravel * .6);
      assert.equal(jaw, 0);
    }
  }
});

test("word cues override sentence timing and hold silence until the next word", () => {
  const motion = createSpeechMotion("Ah, ahora.", 1);
  motion.start(0);
  motion.boundary(0, 10, "sentence");
  motion.boundary(0, 130, "word");
  assert.ok(motion.opening(195) > .9);
  assert.equal(motion.opening(650), 0);
  motion.boundary(4, 800, "word");
  assert.ok(motion.opening(860) > .9);
  motion.pause(860);
  assert.equal(motion.opening(1000), 0);
  motion.resume(1200);
  assert.ok(motion.opening(1200) > .9);
  assert.equal(motion.opening(2500), 0);
});

test("four syllables retain four opening cues at both preferred rates", () => {
  for (const rate of [.8, .9]) {
    const motion = createSpeechMotion("Caminaba.", rate);
    motion.start(0);
    let peaks = 0, previous = 0, rising = false;
    for (let ms = 0; ms < 1000; ms += 5) {
      const value = motion.opening(ms);
      if (rising && value < previous) peaks++;
      rising = value > previous;
      previous = value;
    }
    assert.equal(peaks, 4);
    assert.equal(previous, 0);
  }
});

test("without word cues, timing respects rate, punctuation and the end of text", () => {
  for (const rate of [.5, 1, 2]) {
    const motion = createSpeechMotion("A. Sí", rate);
    motion.start(100);
    assert.ok(motion.opening(100 + 60/rate) > .9);
    assert.equal(motion.opening(100 + 350/rate), 0);
    assert.ok(motion.opening(100 + 535/rate) > .45);
    assert.equal(motion.opening(100 + 800/rate), 0);
  }
  assert.equal(createSpeechMotion("...", 1).opening(20), 0);
});
