/**
 * Demo music generator. Plays simple, original, procedurally composed music so the
 * prototype has sound without any recorded or licensed audio.
 *
 * Intentionally basic: oscillators and gain envelopes only. It does not model,
 * approximate or "enhance" vinyl in any way — no filtering, saturation, noise or
 * room simulation. It exists only in demo builds.
 */
import type { MusicSpec } from '../data';

const SCALES: Record<MusicSpec['scale'], number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
};

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

interface Song {
  spec: MusicSpec;
  bpm: number;
  root: number;
  /** Melody: scale-degree offsets per 8th step for two 4-bar phrases; null = rest. */
  phrases: (number | null)[][];
}

function compose(spec: MusicSpec, track: number): Song {
  const r = rng(spec.root * 977 + track * 131 + spec.bpm);
  const bpm = spec.bpm + Math.round((r() - 0.5) * 10);
  const root = spec.root + [0, 2, -3, 5, 0, -2, 3, 7, -5, 4][track % 10]!;
  const density = { folk: 0.5, soul: 0.45, jazz: 0.6, electronic: 0.7, indie: 0.55, americana: 0.55, bossa: 0.55 }[spec.feel];
  const phrases = [0, 1].map(() => {
    const out: (number | null)[] = [];
    let deg = Math.floor(r() * 3) * 2;
    for (let i = 0; i < 32; i++) {
      if (r() > density || (i % 8 === 7 && r() < 0.6)) { out.push(null); continue; }
      deg += [-2, -1, -1, 0, 1, 1, 2, 3][Math.floor(r() * 8)]!;
      deg = Math.max(-2, Math.min(9, deg));
      out.push(deg);
    }
    return out;
  });
  return { spec, bpm, root, phrases };
}

export class DemoSynth {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: number | null = null;
  private song: Song | null = null;
  private step = 0;
  private nextTime = 0;
  private startCtxTime = 0;
  private startOffset = 0;
  private volume = 0.7;
  playing = false;

  private ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume * 0.5;
      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  /** Create/resume the audio context. Call synchronously inside a user gesture. */
  unlock() {
    void this.ensure().resume();
  }

  get stepDur() {
    return this.song ? 60 / this.song.bpm / 4 : 0.1;
  }

  /** Seconds into the current track. */
  position() {
    if (!this.ctx || !this.playing) return this.startOffset;
    return this.startOffset + (this.ctx.currentTime - this.startCtxTime);
  }

  play(spec: MusicSpec, track: number, offset: number) {
    const ctx = this.ensure();
    void ctx.resume();
    this.stopScheduler();
    this.song = compose(spec, track);
    this.startOffset = offset;
    this.startCtxTime = ctx.currentTime + 0.06;
    this.step = Math.floor(offset / this.stepDur);
    this.nextTime = this.startCtxTime + (this.step * this.stepDur - offset);
    if (this.nextTime < this.startCtxTime) { this.step++; this.nextTime += this.stepDur; }
    this.playing = true;
    if (this.master) {
      this.master.gain.cancelScheduledValues(ctx.currentTime);
      this.master.gain.setValueAtTime(0.0001, ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(this.volume * 0.5, ctx.currentTime + 0.25);
    }
    this.timer = window.setInterval(() => this.schedule(), 25);
    this.schedule();
  }

  pause() {
    if (!this.playing) return;
    this.startOffset = this.position();
    this.playing = false;
    this.stopScheduler();
    if (this.ctx && this.master) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(this.master.gain.value, t);
      this.master.gain.linearRampToValueAtTime(0.0001, t + 0.12);
    }
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.ctx && this.master && this.playing) this.master.gain.setTargetAtTime(v * 0.5, this.ctx.currentTime, 0.05);
  }

  private stopScheduler() {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
  }

  private schedule() {
    if (!this.ctx || !this.song) return;
    while (this.nextTime < this.ctx.currentTime + 0.18) {
      this.playStep(this.step, this.nextTime);
      this.step++;
      this.nextTime += this.stepDur;
    }
  }

  private tone(type: OscillatorType, freq: number, t: number, dur: number, gain: number, attack = 0.01, glideTo?: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur * 0.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private playStep(i: number, t: number) {
    const s = this.song!;
    const { feel, progression, scale } = s.spec;
    const sc = SCALES[scale];
    const note = (deg: number, oct = 0) => {
      const d = ((deg % 7) + 7) % 7;
      return s.root + sc[d]! + 12 * (Math.floor(deg / 7) + oct);
    };
    const sd = this.stepDur;
    const bar = Math.floor(i / 16);
    const pos = i % 16;
    const chord = progression[bar % progression.length]!;
    const swing = (feel === 'jazz' || feel === 'americana') && pos % 4 === 2 ? sd * 0.33 : 0;
    const tt = t + swing;
    const section = Math.floor(bar / 8) % 4; // intro-ish / verse / chorus / bridge colour

    // Chord pad: once per bar
    if (pos === 0) {
      const padType: OscillatorType = feel === 'electronic' ? 'sawtooth' : 'sine';
      const padGain = feel === 'electronic' ? 0.018 : 0.045;
      [0, 2, 4, section === 2 ? 6 : 7].forEach((d, k) =>
        this.tone(padType, mtof(note(chord + d, k === 3 && section !== 2 ? -1 : 0)), t, sd * 16 * 1.05, padGain, 0.35));
    }

    // Bass
    const bassHit =
      feel === 'jazz' ? pos % 4 === 0 :
      feel === 'bossa' ? [0, 6, 8, 14].includes(pos) :
      feel === 'electronic' ? pos % 4 === 2 :
      feel === 'indie' ? pos % 2 === 0 :
      feel === 'folk' ? pos === 0 || pos === 8 :
      [0, 6, 10].includes(pos);
    if (bassHit) {
      const walk = feel === 'jazz' ? [0, 2, 4, 5][pos / 4]! : feel === 'bossa' && pos >= 8 ? 4 : 0;
      this.tone('triangle', mtof(note(chord + walk, -2)), tt, sd * (feel === 'indie' ? 1.8 : 3.4), 0.22, 0.008);
    }

    // Accompaniment pattern (guitar/keys arpeggio)
    const arpEvery = feel === 'electronic' ? 1 : feel === 'folk' || feel === 'americana' ? 2 : 4;
    if (pos % arpEvery === 0 && !(feel === 'jazz' && pos % 8 !== 4)) {
      const seq = [0, 2, 4, 7, 4, 2, 0, 4];
      const d = feel === 'jazz' || feel === 'soul' ? [0, 2, 4] : [seq[(pos / arpEvery) % seq.length]!];
      for (const x of d) this.tone(feel === 'electronic' ? 'square' : 'triangle', mtof(note(chord + x, feel === 'electronic' ? 1 : 0)),
        tt, sd * (feel === 'electronic' ? 0.9 : 2.6), feel === 'electronic' ? 0.018 : d.length > 1 ? 0.03 : 0.055, 0.004);
    }

    // Melody: 8th-note phrase, enters after the first 4 bars, rests in every fourth section
    if (pos % 2 === 0 && bar >= 4 && section !== 0) {
      const ph = s.phrases[section === 2 ? 1 : 0]!;
      const deg = ph[((bar % 4) * 8 + pos / 2) % 32];
      if (deg !== null && deg !== undefined) {
        this.tone('sine', mtof(note(deg, 1)), tt, sd * 3, 0.085, 0.02);
        this.tone('triangle', mtof(note(deg, 1)) * 1.003, tt, sd * 2.4, 0.02, 0.02);
      }
    }

    // Percussion (kept soft; none for folk)
    if (feel === 'folk') return;
    const kick = feel === 'electronic' ? pos % 4 === 0 : feel === 'jazz' ? false : feel === 'bossa' ? pos === 0 || pos === 10 : pos === 0 || pos === 8 || (feel === 'indie' && pos === 10);
    if (kick) this.tone('sine', 120, t, 0.32, 0.5, 0.002, 42);
    const snare = feel !== 'electronic' && feel !== 'bossa' && (pos === 4 || pos === 12);
    if (snare) {
      this.tone('triangle', 190, tt, 0.12, 0.12, 0.002, 140);
      this.tone('square', 2400, tt, 0.05, 0.012, 0.001);
    }
    const tick = feel === 'jazz' ? [0, 6, 8, 14].includes(pos) || pos % 4 === 0 : feel === 'bossa' ? pos % 2 === 0 : pos % 2 === 0;
    if (tick) this.tone('square', 7000 + (pos % 4 ? 0 : 600), tt, 0.03, feel === 'jazz' ? 0.007 : 0.006, 0.001);
  }
}
