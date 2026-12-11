import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { releaseById, type DemoCopy, type DemoRelease } from '../data';
import { shelfOrder } from '../shelf';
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
  /** Brief settle before audio starts (the needle finding the groove). */
  cueing: boolean;
  position: number;
  volume: number;
  mode: ListeningMode;
  /** Records the fan queued from their own shelf (copy ids), in order. */
  queue: string[];
  /** What plays when this record ends: the first queued record, else the next one on the shelf. */
  upNext: { copy: DemoCopy; from: 'queue' | 'shelf' } | null;
  load(n: NowPlaying, autoplay?: boolean): void;
  play(): void;
  pause(): void;
  toggle(): void;
  seek(seconds: number): void;
  selectTrack(i: number): void;
  playAt(track: number, offset: number): void;
  next(): void;
  prev(): void;
  setVolume(v: number): void;
  setMode(m: ListeningMode): void;
  enqueue(copyId: string): void;
  dequeue(copyId: string): void;
}

const Ctx = createContext<PlayerApi | null>(null);
const SETTLE_MS = 450;

export function PlayerProvider({ children }: { children: ReactNode }) {
  const synth = useRef<DemoSynth | null>(null);
  const { recordPlay, logListen, collection } = useDemo();
  const [now, setNow] = useState<NowPlaying | null>(null);
  const [playing, setPlaying] = useState(false);
  const [cueing, setCueing] = useState(false);
  const [position, setPosition] = useState(0);
  const [volume, setVol] = useState(0.7);
  const [mode, setMode] = useState<ListeningMode>('vinylmode');
  const [queue, setQueue] = useState<string[]>([]);
  const cueTimer = useRef<number | null>(null);
  const getSynth = () => (synth.current ??= new DemoSynth());

  const release = now ? releaseById(now.releaseId) : null;

  const upNext = useMemo<PlayerApi['upNext']>(() => {
    const queued = queue.map((id) => collection.find((c) => c.id === id)).find(Boolean);
    if (queued) return { copy: queued, from: 'queue' };
    if (!now?.copyId) return null;
    // The next played record on the shelf; sealed copies stay sealed until the fan opens them.
    const shelf = shelfOrder(collection);
    const i = shelf.findIndex((c) => c.id === now.copyId);
    if (i < 0) return null;
    for (let k = 1; k < shelf.length; k++) {
      const c = shelf[(i + k) % shelf.length]!;
      if (!c.sealed) return { copy: c, from: 'shelf' };
    }
    return null;
  }, [queue, collection, now?.copyId]);

  const start = useCallback((n: NowPlaying, offset: number) => {
    const r = releaseById(n.releaseId);
    getSynth().play(r.music, n.track, offset);
    setPlaying(true);
  }, []);

  const cueThenStart = useCallback((n: NowPlaying, offset: number) => {
    // Browsers only allow audio to start from a user gesture: unlock now, play after the settle.
    getSynth().unlock();
    if (cueTimer.current) window.clearTimeout(cueTimer.current);
    setCueing(true);
    setPlaying(true);
    cueTimer.current = window.setTimeout(() => {
      setCueing(false);
      start(n, offset);
    }, SETTLE_MS);
  }, [start]);

  const pause = useCallback(() => {
    if (cueTimer.current) window.clearTimeout(cueTimer.current);
    setCueing(false);
    synth.current?.pause();
    if (synth.current) setPosition(synth.current.position());
    setPlaying(false);
  }, []);

  const loadRecord = useCallback((n: NowPlaying, autoplay: boolean) => {
    pause();
    setNow(n);
    setPosition(0);
    if (n.copyId) {
      recordPlay(n.copyId);
      logListen(n.releaseId, n.copyId);
      setQueue((q) => q.filter((id) => id !== n.copyId));
    }
    if (autoplay) cueThenStart(n, 0);
  }, [pause, recordPlay, logListen, cueThenStart]);

  // Progress; end of track → next track; end of record → Up Next.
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
        } else if (upNext) {
          const c = upNext.copy;
          loadRecord({ releaseId: c.releaseId, variantId: c.variantId, copyId: c.id, track: 0 }, true);
        } else {
          pause();
          setPosition(0);
        }
      } else setPosition(p);
    }, 250);
    return () => window.clearInterval(id);
  }, [playing, cueing, now, release, start, pause, upNext, loadRecord]);

  useEffect(() => () => { synth.current?.pause(); }, []);

  const api = useMemo<PlayerApi>(() => ({
    now, release, playing, cueing, position, volume, mode, queue, upNext,
    load(n, autoplay = true) {
      loadRecord(n, autoplay);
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
      else if (upNext) loadRecord({ releaseId: upNext.copy.releaseId, variantId: upNext.copy.variantId, copyId: upNext.copy.id, track: 0 }, true);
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
    enqueue(copyId) {
      setQueue((q) => (q.includes(copyId) || copyId === now?.copyId ? q : [...q, copyId]));
    },
    dequeue(copyId) {
      setQueue((q) => q.filter((id) => id !== copyId));
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [now, release, playing, cueing, position, volume, mode, queue, upNext, pause, cueThenStart, start, loadRecord]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function usePlayer() {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePlayer outside PlayerProvider');
  return v;
}
