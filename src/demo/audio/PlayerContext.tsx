import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { releaseById, type DemoRelease } from '../data';
import { useDemo } from '../store';
import { DemoSynth } from './synth';

export type ListeningMode = 'original' | 'vinylmode';

interface NowPlaying {
  releaseId: string;
  variantId: string;
  copyId?: string;
  track: number;
}

interface PlayerApi {
  now: NowPlaying | null;
  release: DemoRelease | null;
  playing: boolean;
  /** Tonearm travelling to the record before audio starts. */
  cueing: boolean;
  position: number;
  volume: number;
  mode: ListeningMode;
  load(n: NowPlaying, autoplay?: boolean): void;
  play(): void;
  pause(): void;
  toggle(): void;
  seek(seconds: number): void;
  selectTrack(i: number): void;
  /** Needle drop: start a track at an offset (with the cue animation). */
  playAt(track: number, offset: number): void;
  next(): void;
  prev(): void;
  setVolume(v: number): void;
  setMode(m: ListeningMode): void;
}

const Ctx = createContext<PlayerApi | null>(null);
const NEEDLE_DROP_MS = 900;

export function PlayerProvider({ children }: { children: ReactNode }) {
  const synth = useRef<DemoSynth | null>(null);
  const { recordPlay } = useDemo();
  const [now, setNow] = useState<NowPlaying | null>(null);
  const [playing, setPlaying] = useState(false);
  const [cueing, setCueing] = useState(false);
  const [position, setPosition] = useState(0);
  const [volume, setVol] = useState(0.7);
  const [mode, setMode] = useState<ListeningMode>('vinylmode');
  const cueTimer = useRef<number | null>(null);
  const getSynth = () => (synth.current ??= new DemoSynth());

  const release = now ? releaseById(now.releaseId) : null;

  const start = useCallback((n: NowPlaying, offset: number) => {
    const r = releaseById(n.releaseId);
    getSynth().play(r.music, n.track, offset);
    setPlaying(true);
  }, []);

  const cueThenStart = useCallback((n: NowPlaying, offset: number) => {
    // Browsers only allow audio to start from a user gesture: unlock now, play after the needle drops.
    getSynth().unlock();
    if (cueTimer.current) window.clearTimeout(cueTimer.current);
    setCueing(true);
    setPlaying(true);
    cueTimer.current = window.setTimeout(() => {
      setCueing(false);
      start(n, offset);
    }, NEEDLE_DROP_MS);
  }, [start]);

  const pause = useCallback(() => {
    if (cueTimer.current) window.clearTimeout(cueTimer.current);
    setCueing(false);
    synth.current?.pause();
    if (synth.current) setPosition(synth.current.position());
    setPlaying(false);
  }, []);

  // Progress + end of track → next track.
  useEffect(() => {
    if (!playing || cueing || !now || !release) return;
    const id = window.setInterval(() => {
      const p = synth.current?.position() ?? 0;
      const dur = release.tracks[now.track]!.duration;
      if (p >= dur) {
        const nextTrack = now.track + 1;
        if (nextTrack < release.tracks.length) {
          const n = { ...now, track: nextTrack };
          setNow(n);
          setPosition(0);
          start(n, 0);
        } else {
          pause();
          setPosition(0);
        }
      } else setPosition(p);
    }, 250);
    return () => window.clearInterval(id);
  }, [playing, cueing, now, release, start, pause]);

  useEffect(() => () => { synth.current?.pause(); }, []);

  const api = useMemo<PlayerApi>(() => ({
    now, release, playing, cueing, position, volume, mode,
    load(n, autoplay = true) {
      pause();
      setNow(n);
      setPosition(0);
      if (n.copyId) recordPlay(n.copyId);
      if (autoplay) cueThenStart(n, 0);
    },
    play() {
      if (!now) return;
      cueThenStart(now, position);
    },
    pause,
    toggle() {
      if (playing) pause(); else if (now) cueThenStart(now, position);
    },
    seek(s) {
      setPosition(s);
      if (playing && !cueing && now) start(now, s);
    },
    selectTrack(i) {
      if (!now) return;
      const n = { ...now, track: i };
      setNow(n);
      setPosition(0);
      if (playing && !cueing) start(n, 0); else cueThenStart(n, 0);
    },
    playAt(track, offset) {
      if (!now) return;
      synth.current?.pause();
      const n = { ...now, track };
      setNow(n);
      setPosition(offset);
      cueThenStart(n, offset);
    },
    next() {
      if (now && release && now.track < release.tracks.length - 1) api.selectTrack(now.track + 1);
    },
    prev() {
      if (!now) return;
      if (position > 3 || now.track === 0) api.seek(0); else api.selectTrack(now.track - 1);
    },
    setVolume(v) {
      setVol(v);
      getSynth().setVolume(v);
    },
    // Demo: both modes play the identical generated audio. See the in-player disclosure.
    setMode,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [now, release, playing, cueing, position, volume, mode, pause, cueThenStart, start, recordPlay]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function usePlayer() {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePlayer outside PlayerProvider');
  return v;
}
