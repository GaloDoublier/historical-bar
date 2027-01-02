export function rms(samples: Float32Array): number {
  if (!samples.length) return 0;
  return Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
}
export function energyTarget(level: number, gate = .012, reference = .18) {
  return Math.pow(Math.min(1, Math.max(0, (level - gate) / Math.max(.001, reference - gate))), .7);
}
export function smoothMouth(current: number, target: number, dt: number) {
  const tau = target > current ? .045 : .12;
  const next = current + (target-current) * (1-Math.exp(-Math.min(.1, Math.max(0, dt))/tau));
  return next < .001 ? 0 : next;
}

// Let adjacent syllables blend, but settle fully during a gap in speech.
export function smoothSpeech(current: number, target: number, dt: number) {
  const next = smoothMouth(current, target * .84, dt);
  return target === 0 ? Math.max(0, next - dt * 1.3) : next;
}
