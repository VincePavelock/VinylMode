import { useCallback, useEffect, useRef, useState } from 'react';
import { matchGain } from '../models/engine';
import { ABPlayer, type Side } from './lib/abPlayer';
import { getBlob } from './lib/blobStore';
import { useShowcase } from './state';

/**
 * Synchronised, loudness-matched comparison of the original master and the VinylCode
 * render. With `audition`, playback loops the engine-chosen 30-second passage.
 * Matching only attenuates: both sources are brought to the quieter of the two
 * engine-measured loudness values, so nothing is boosted toward clipping.
 */
export function useAB(audition: boolean) {
  const { state } = useShowcase();
  const render = state.render;
  const ref = useRef<ABPlayer | null>(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [side, setSide] = useState<Side>('vinylmode');
  const [pos, setPos] = useState(0);
  const [error, setError] = useState<string>();
  const [volume, setVol] = useState(0.9);

  const region = render && audition
    ? { start: render.manifest.audition.startSec, end: render.manifest.audition.startSec + render.manifest.audition.durationSec }
    : null;

  useEffect(() => () => ref.current?.dispose(), []);
  useEffect(() => {
    ref.current?.dispose();
    ref.current = null;
    setReady(false);
    setPlaying(false);
  }, [render?.presentationHash]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      setPos(ref.current?.position() ?? 0);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const toggle = useCallback(async () => {
    if (!render) return;
    let p = ref.current;
    if (!p) {
      p = new ABPlayer();
      ref.current = p;
      p.onEnded = () => setPlaying(false);
    }
    if (p.playing) {
      p.pause();
      setPlaying(false);
      return;
    }
    p.unlock(state.master?.descriptor.sampleRate);
    if (!ready) {
      setLoading(true);
      setError(undefined);
      try {
        const [orig, vm] = await Promise.all([getBlob('master'), getBlob('render')]);
        if (!orig || !vm) throw new Error('The master or the render is missing from this browser. Re-supply it.');
        await Promise.all([p.load('original', orig), p.load('vinylmode', vm)]);
        const { masterLufs, renderLufs } = render.manifest.loudness;
        const target = Math.min(masterLufs, renderLufs);
        p.setLevels({ original: matchGain(masterLufs, target), vinylmode: matchGain(renderLufs, target) });
        setReady(true);
      } catch (e) {
        setError(e instanceof Error ? `Could not prepare audio: ${e.message}` : 'Could not prepare audio.');
        setLoading(false);
        return;
      }
      setLoading(false);
    }
    p.setVolume(volume);
    p.select(side);
    p.setRegion(region);
    p.play(region ? Math.max(region.start, Math.min(p.position(), region.end - 0.1)) : undefined);
    setPlaying(true);
  }, [render, ready, side, region?.start, region?.end, volume, state.master?.descriptor.sampleRate]);

  const choose = useCallback((s: Side) => {
    setSide(s);
    ref.current?.select(s);
  }, []);

  const seek = useCallback((sec: number) => {
    ref.current?.seek(sec);
    setPos(sec);
  }, []);

  const setVolume = useCallback((v: number) => {
    setVol(v);
    ref.current?.setVolume(v);
  }, []);

  return {
    ready, loading, playing, side, pos, error, volume, region,
    duration: ref.current?.duration ?? state.master?.descriptor.durationSec ?? 0,
    sampleRate: ref.current?.sampleRate,
    toggle, choose, seek, setVolume,
  };
}
