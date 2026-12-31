let ctx: AudioContext | null = null;
let enabled = true;

export function setSfxEnabled(value: boolean): void {
  enabled = value;
}

function audio(): AudioContext | null {
  if (!enabled || typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) ctx = new Ctor();
  }
  if (ctx?.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.06, slideTo?: number, delay = 0): void {
  const a = audio();
  if (!a) return;
  try {
    const t0 = a.currentTime + delay;
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(a.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  } catch {
    /* audio unavailable */
  }
}

export type SfxKind = 'click' | 'buy' | 'merge' | 'error' | 'hit' | 'crit' | 'ability' | 'heal' | 'death' | 'boss' | 'victory' | 'defeat' | 'chest' | 'levelup';

export function sfx(kind: SfxKind, power = 1): void {
  if (!enabled) return;
  switch (kind) {
    case 'click':
      tone(620, 0.05, 'triangle', 0.035);
      break;
    case 'buy':
      tone(720, 0.08, 'triangle', 0.05);
      tone(980, 0.1, 'triangle', 0.04, undefined, 0.06);
      break;
    case 'merge':
      tone(520, 0.12, 'triangle', 0.05);
      tone(780, 0.12, 'triangle', 0.05, undefined, 0.08);
      tone(1100, 0.2, 'sine', 0.05, undefined, 0.16);
      break;
    case 'error':
      tone(190, 0.16, 'sawtooth', 0.035, 120);
      break;
    case 'hit':
      tone(130, 0.07, 'square', 0.015 + Math.min(0.02, power * 0.004), 70);
      break;
    case 'crit':
      tone(240, 0.12, 'sawtooth', 0.045, 90);
      tone(900, 0.08, 'triangle', 0.03, undefined, 0.02);
      break;
    case 'ability':
      tone(420, 0.22, 'sine', 0.035, 900);
      tone(640, 0.25, 'triangle', 0.025, 300, 0.05);
      break;
    case 'heal':
      tone(660, 0.2, 'sine', 0.035, 990);
      break;
    case 'death':
      tone(220, 0.28, 'triangle', 0.04, 70);
      break;
    case 'boss':
      tone(80, 0.7, 'sawtooth', 0.07, 46);
      tone(160, 0.6, 'square', 0.025, 60, 0.08);
      break;
    case 'victory':
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.055, undefined, i * 0.11));
      break;
    case 'defeat':
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.05, undefined, i * 0.13));
      break;
    case 'chest':
      tone(880, 0.12, 'triangle', 0.05);
      tone(1175, 0.16, 'triangle', 0.05, undefined, 0.09);
      tone(1568, 0.24, 'sine', 0.045, undefined, 0.18);
      break;
    case 'levelup':
      [440, 554, 659, 880].forEach((f, i) => tone(f, 0.24, 'triangle', 0.05, undefined, i * 0.08));
      break;
  }
}
