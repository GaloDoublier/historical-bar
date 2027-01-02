import type { Action, Emotion } from "./catalog.ts";
export type Active = { value: Action; start: number; duration: number };
export type Acting = { emotion: Emotion; action: Active | null };

// Lifts in brow heights, mirrored angles in radians, head offsets in canvas %.
const profile = (
  left = 0,
  angle = 0,
  roll = 0,
  y = 0,
  right = left,
  rightAngle = -angle,
) => ({ left, angle, right, rightAngle, roll, y });
export const profiles: Record<Emotion, ReturnType<typeof profile>> = {
  NEUTRAL: profile(),
  ANGRY: profile(0.22, 0.22),
  SAD: profile(-0.22, -0.22, -1, 1.6),
  CONFUSED: profile(-0.53, -0.09, 4, 0, 0, 0.02),
  SUSPICIOUS: profile(0.1, 0.16, -1, 0, -0.66, 0.06),
  WORRIED: profile(-0.59, -0.11),
};
type Base = typeof profiles.NEUTRAL;
export function blend(from: Base, to: Base, t: number) {
  const result = { ...from };
  for (const k of Object.keys(from) as (keyof Base)[])
    result[k] += (to[k] - from[k]) * t;
  return result;
}
const ease = (x: number) =>
  (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, x)))) / 2;
export function compose(
  base: Base,
  action: Active | null,
  now: number,
  reduce: boolean,
  blink: number,
  mouth: number,
) {
  let { left, right, angle, rightAngle, roll, y } = base,
    x = 0;
  if (action) {
    const t = Math.min(1, Math.max(0, (now - action.start) / action.duration));
    const hold = ease(t * 4) * ease((1 - t) * 4);
    const wave = Math.sin(2 * Math.PI * t) * hold;
    const raise = (amount: number) => {
      left += (-0.95 - left) * amount;
      right += (-0.95 - right) * amount;
      angle *= 1 - amount;
      rightAngle *= 1 - amount;
    };
    switch (action.value) {
      case "LAUGH": {
        const beat = (1 - Math.cos(8 * Math.PI * t * (1.3 - 0.3 * t))) / 2;
        blink = Math.max(blink, ease(t * 8) * ease((1 - t) * 7));
        mouth = hold * (0.16 + 0.77 * beat);
        y -= 1.6 * beat * hold;
        break;
      }
      case "SIGH":
        blink = Math.max(blink, ease(t * 3) * ease((1 - t) * 3));
        mouth = 0.3 * hold;
        y += 2 * hold;
        break;
      case "DRINK":
        blink = Math.max(blink, hold);
        mouth = 0;
        break;
      case "NOD":
        y += (2 * hold * (1 - Math.cos(4 * Math.PI * t))) / 2;
        break;
      case "DENY":
        x = 2.3 * Math.sin(4 * Math.PI * t) * hold;
        roll += x;
        break;
      case "RAISE_BROW":
        left += (-1 - left) * hold;
        angle *= 1 - hold;
        break;
      case "RAISE_BROWS":
        raise(hold);
        break;
      case "SURPRISE":
        raise(hold);
        mouth = 0.55 * hold;
        break;
      case "STARTLE": {
        const shock = ease(t * 7) * ease((1 - t) * 1.3);
        raise(shock);
        y -= 2.2 * shock;
        break;
      }
      case "FRUSTRATION":
        blink = Math.max(blink, hold);
        x = 1.7 * wave;
        roll += 2 * wave;
        left += (0.24 - left) * hold;
        right += (0.24 - right) * hold;
        angle += (0.23 - angle) * hold;
        rightAngle += (-0.23 - rightAngle) * hold;
        break;
    }
  }
  const transform =
    reduce || !(x || y || roll)
      ? ""
      : `translate(${x}%,${y}%) rotate(${roll}deg)`;
  return {
    transform,
    mouth: reduce ? 0 : mouth,
    blink,
    brows: [
      { lift: left, angle },
      { lift: right, angle: rightAngle },
    ],
  };
}
