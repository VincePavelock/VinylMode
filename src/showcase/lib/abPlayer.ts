/**
 * Synchronised A/B playback of two finished files (original master and engine
 * render). Both play from the same instant on one clock; switching changes which
 * one is heard. Level matching applies a single fixed gain per source, derived from
 * engine-measured loudness. No filtering, effects or analysis happen here.
 */
export type Side = 'original' | 'vinylmode';

export class ABPlayer {
  private ctx: AudioContext | null = null;
  private buffers: Partial<Record<Side, AudioBuffer>> = {};
  private sources: AudioBufferSourceNode[] = [];
  private gains: Partial<Record<Side, GainNode>> = {};
  private master: GainNode | null = null;
  private startedAt = 0;
  private offset = 0;
  private region: { start: number; end: number } | null = null;
  private levels: Record<Side, number> = { original: 1, vinylmode: 1 };
  side: Side = 'vinylmode';
  playing = false;
  volume = 0.9;
  onEnded?: () => void;

  /** Must be called from a user gesture before first playback. */
  unlock(sampleRate?: number) {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext(sampleRate ? { sampleRate } : undefined);
      } catch {
        this.ctx = new AudioContext();
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
    }
    void this.ctx.resume();
  }

  get sampleRate() {
    return this.ctx?.sampleRate;
  }

  async load(side: Side, data: Blob) {
    if (!this.ctx) this.unlock();
    const buf = await this.ctx!.decodeAudioData(await data.arrayBuffer());
    this.buffers[side] = buf;
  }

  has(side: Side) {
    return !!this.buffers[side];
  }

  get duration() {
    return Math.min(this.buffers.original?.duration ?? Infinity, this.buffers.vinylmode?.duration ?? Infinity);
  }

  setLevels(levels: Record<Side, number>) {
    this.levels = levels;
    this.applyGains(0);
  }

  setRegion(region: { start: number; end: number } | null) {
    this.region = region;
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
  }

  position(): number {
    if (!this.ctx || !this.playing) return this.offset;
    const p = this.offset + (this.ctx.currentTime - this.startedAt);
    if (this.region) {
      const len = this.region.end - this.region.start;
      return this.region.start + ((p - this.region.start) % len);
    }
    return p;
  }

  private applyGains(ramp = 0.012) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    (['original', 'vinylmode'] as Side[]).forEach((s) => {
      const g = this.gains[s];
      if (!g) return;
      const target = s === this.side ? this.levels[s] : 0;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(target, t + ramp);
    });
  }

  select(side: Side) {
    this.side = side;
    this.applyGains();
  }

  play(from?: number) {
    if (!this.ctx || !this.master) return;
    this.stopSources();
    const start = from ?? this.offset;
    const at = this.ctx.currentTime + 0.05;
    (['original', 'vinylmode'] as Side[]).forEach((s) => {
      const buf = this.buffers[s];
      if (!buf) return;
      const src = this.ctx!.createBufferSource();
      src.buffer = buf;
      if (this.region) {
        src.loop = true;
        src.loopStart = this.region.start;
        src.loopEnd = this.region.end;
      }
      const g = this.ctx!.createGain();
      g.gain.value = s === this.side ? this.levels[s] : 0;
      src.connect(g).connect(this.master!);
      src.start(at, start);
      if (s === 'vinylmode' || !this.buffers.vinylmode) {
        src.onended = () => {
          if (this.sources.includes(src) && !this.region) {
            this.playing = false;
            this.offset = 0;
            this.onEnded?.();
          }
        };
      }
      this.sources.push(src);
      this.gains[s] = g;
    });
    this.startedAt = at;
    this.offset = start;
    this.playing = true;
  }

  pause() {
    this.offset = this.position();
    this.stopSources();
    this.playing = false;
  }

  seek(sec: number) {
    const was = this.playing;
    this.stopSources();
    this.offset = Math.max(0, Math.min(sec, this.duration - 0.05));
    this.playing = false;
    if (was) this.play(this.offset);
  }

  private stopSources() {
    const old = this.sources;
    this.sources = [];
    old.forEach((s) => {
      s.onended = null;
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
      s.disconnect();
    });
  }

  dispose() {
    this.stopSources();
    void this.ctx?.close();
    this.ctx = null;
    this.buffers = {};
  }
}
