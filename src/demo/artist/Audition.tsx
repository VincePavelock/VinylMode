import { useEffect, useRef, useState } from 'react';
import { fmtTime, type MusicSpec } from '../data';
import { DemoSynth } from '../audio/synth';
import { usePlayer } from '../audio/PlayerContext';
import { PlayGlyph } from '../fan/Controls';

/**
 * The intelligent 30-second audition: one passage chosen per recording, identical
 * boundaries for both versions, level-matched, switchable in sync.
 * Demonstration: both versions play the same generated audio.
 */
export function Audition({ music, track, section, start, title }: { music: MusicSpec; track: number; section: string; start: number; title: string }) {
  const synth = useRef<DemoSynth | null>(null);
  const player = usePlayer();
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [version, setVersion] = useState<'original' | 'vinylmode'>('vinylmode');
  const began = useRef(0);

  useEffect(() => () => synth.current?.pause(), []);
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const el = (performance.now() - began.current) / 1000;
      if (el >= 30) { synth.current?.pause(); setPlaying(false); setT(0); } else setT(el);
    }, 100);
    return () => window.clearInterval(id);
  }, [playing]);

  const toggle = () => {
    synth.current ??= new DemoSynth();
    synth.current.unlock();
    if (playing) { synth.current.pause(); setPlaying(false); return; }
    player.pause();
    synth.current.play(music, track, start + t);
    began.current = performance.now() - t * 1000;
    setPlaying(true);
  };
  // Switching versions keeps the same position (synchronised A/B).
  const switchTo = (v: 'original' | 'vinylmode') => setVersion(v);

  return (
    <div className="vm-audition">
      <div className="vm-audition__head">
        <button type="button" className="vm-audition__play" onClick={toggle} aria-label={playing ? 'Pause audition' : 'Play audition'}>
          <PlayGlyph playing={playing} size={22} />
        </button>
        <div>
          <p className="vm-audition__title">{title}</p>
          <p className="vm-audition__meta">{section} · {fmtTime(start)}–{fmtTime(start + 30)} · same passage, level-matched</p>
        </div>
      </div>
      <div className="vm-audition__bar" aria-hidden="true"><span style={{ width: `${(t / 30) * 100}%` }} /></div>
      <div className="vm-mode">
        <div className="vm-mode__switch" role="radiogroup" aria-label="Version">
          {(['original', 'vinylmode'] as const).map((v) => (
            <button key={v} type="button" role="radio" aria-checked={version === v} className={version === v ? 'is-active' : ''} onClick={() => switchTo(v)}>
              {v === 'original' ? 'A · Your master' : 'B · VinylMode'}
            </button>
          ))}
        </div>
        <p className="vm-mode__note">Switch at any moment; playback stays in sync. <strong>In this prototype both versions are the same generated audio.</strong></p>
      </div>
    </div>
  );
}
