import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import { Disc } from '../../components/Disc';
import { matchGain } from '../../models/engine';
import { MATERIAL_LABEL, RPM_LABEL, type DiscRpm } from '../../models/edition';
import { PauseIcon, PlayIcon } from '../ABControls';
import { fmtDuration } from '../lib/inspect';
import { Turntable3 } from '../Turntable3';
import { gates, useShowcase } from '../state';
import { Locked, Page, Pill, useBlobUrl, useDemoArtwork } from '../ui';

export function Fan() {
  const { state } = useShowcase();
  if (!state.fan) return <FanGate />;
  return (
    <Routes>
      <Route index element={<Store />} />
      <Route path="record" element={<RecordPage />} />
      <Route path="play" element={<Player />} />
    </Routes>
  );
}

function FanGate() {
  const sc = useShowcase();
  const [name, setName] = useState('');
  return (
    <Page eyebrow="Step 7 · Fan" title="Private listening" lede="This demonstration is open only to listeners the founders have invited.">
      <form className="v3-card v3-gate" onSubmit={(e) => { e.preventDefault(); if (name.trim()) sc.authorizeFan(name.trim()); }}>
        <label className="v3-field"><span>Your name</span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
        <label className="v3-inline"><input type="checkbox" required /> I'm an invited listener and will keep this unreleased demonstration private.</label>
        <button type="submit" className="v3-btn v3-btn--primary" disabled={!name.trim()}>Enter</button>
        <p className="v3-fine">On this Mac only. Production access will use VinylMode accounts.</p>
      </form>
    </Page>
  );
}

function Store() {
  const { state } = useShowcase();
  const g = gates(state);
  const art = useDemoArtwork();
  const pack = state.pack;
  if (!g.authorized || !pack || !state.edition)
    return <Page eyebrow={`Welcome, ${state.fan!.name}`} title="New in VinylMode"><Locked>Nothing has been authorized for release yet. Check back once the artist and engineering have both approved.</Locked></Page>;
  const e = state.edition;
  return (
    <div className="v3-page">
      <section className="v3-feature">
        <div className="v3-feature__art">
          {art ? <img src={art} alt="" /> : <span />}
          <div className="v3-feature__disc"><Disc appearance={e.appearance} label={{ imageUrl: art }} spinning /></div>
        </div>
        <div className="v3-feature__text">
          <p className="v3-eyebrow">New release · private demonstration</p>
          <h1>{pack.demonstration.releaseTitle}</h1>
          <p className="v3-feature__artist">{pack.artist.name}</p>
          <p className="v3-muted">{e.name} · {e.appearance.size}-inch {pack.demonstration.format} · {RPM_LABEL[e.appearance.rpm]} RPM · {MATERIAL_LABEL[e.appearance.material.kind]}</p>
          <div className="v3-actions">
            <Link className="v3-btn v3-btn--primary" to="/fan/record">{state.copy ? 'In your collection' : 'View the record'}</Link>
            {state.copy && <Link className="v3-btn" to="/fan/play">Play</Link>}
          </div>
        </div>
      </section>
    </div>
  );
}

function RecordPage() {
  const sc = useShowcase();
  const { state } = sc;
  const g = gates(state);
  const navigate = useNavigate();
  const art = useDemoArtwork();
  const [pressing, setPressing] = useState(false);
  if (!g.authorized || !state.pack || !state.edition) return <Page title="Not available"><Locked>This record has not been authorized.</Locked></Page>;
  const pack = state.pack;
  const rec = pack.recordings.find((r) => r.id === pack.demonstration.recordingId)!;
  const e = state.edition;
  const source = pack.catalog.find((r) => r.id === pack.demonstration.basedOnReleaseId);

  function acquire() {
    setPressing(true);
    setTimeout(() => {
      sc.acquire(e.name);
      setPressing(false);
    }, 1400);
  }

  return (
    <div className="v3-page v3-record">
      <div className="v3-record__visual">
        <div className="v3-record__sleeve">{art ? <img src={art} alt={`${pack.demonstration.releaseTitle} artwork`} /> : null}</div>
        <div className={`v3-record__disc${state.copy || pressing ? ' is-out' : ''}`}><Disc appearance={e.appearance} label={{ imageUrl: art }} spinning={pressing} /></div>
      </div>
      <div>
        <p className="v3-eyebrow">{pack.artist.name}</p>
        <h1>{pack.demonstration.releaseTitle}</h1>
        <p className="v3-muted">{e.name}</p>
        <Spec3 rows={[
          ['Format', `${e.appearance.size}-inch ${pack.demonstration.format}, ${RPM_LABEL[e.appearance.rpm]} RPM`],
          ['Material', MATERIAL_LABEL[e.appearance.material.kind]],
          ['Edition', e.origin === 'authentic_physical' ? `Authentic edition${source ? ` from ${source.title}` : ''}` : 'Designed by the artist'],
          ['Track', `${rec.title}${rec.durationSec ? ` · ${fmtDuration(rec.durationSec)}` : ''}`],
          ...(rec.isrc ? [['ISRC', rec.isrc] as [string, string]] : []),
          ['Sound', `VinylMode by VinylCode · engine ${state.render!.manifest.engineVersion}`],
        ]} />
        {state.copy ? (
          <div className="v3-owned">
            <Pill tone="ruby">Copy No. {String(state.copy.serial).padStart(4, '0')}</Pill>
            <p>In your collection since {new Date(state.copy.acquiredAt).toLocaleString()}. Demonstration copy: not a sale, not reportable.</p>
            <button type="button" className="v3-btn v3-btn--primary" onClick={() => navigate('/fan/play')}>Play it</button>
          </div>
        ) : (
          <div className="v3-actions">
            <button type="button" className="v3-btn v3-btn--primary" disabled={pressing} onClick={acquire}>{pressing ? 'Pressing your copy…' : 'Add to my collection'}</button>
            <span className="v3-fine">Private demonstration · no payment · not a sale</span>
          </div>
        )}
        {rec.credits && <p className="v3-muted v3-credits">{rec.credits}</p>}
      </div>
    </div>
  );
}

function Spec3({ rows }: { rows: [string, string][] }) {
  return <dl className="v3-spec">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

function Player() {
  const sc = useShowcase();
  const { state } = sc;
  const g = gates(state);
  const art = useDemoArtwork();
  const renderUrl = useBlobUrl(g.acquired ? 'render' : undefined, state.render?.presentationHash);
  const masterUrl = useBlobUrl(g.acquired ? 'master' : undefined, state.master?.descriptor.sha256);
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [cueing, setCueing] = useState(false);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(state.master?.descriptor.durationSec ?? 0);
  const [mode, setMode] = useState<'vinylmode' | 'original'>('vinylmode');
  const [volume, setVolume] = useState(0.9);
  const [rpm, setRpm] = useState<DiscRpm | undefined>();
  const counted = useRef(false);

  const loud = state.render?.manifest.loudness;
  const target = loud ? Math.min(loud.masterLufs, loud.renderLufs) : 0;
  const level = loud ? matchGain(mode === 'vinylmode' ? loud.renderLufs : loud.masterLufs, target) : 1;

  useEffect(() => {
    if (audio.current) audio.current.volume = Math.min(1, volume * level);
  }, [volume, level]);

  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    const at = a.currentTime;
    const was = !a.paused;
    a.src = (mode === 'vinylmode' ? renderUrl : masterUrl) ?? '';
    if (!a.src) return;
    const onMeta = () => {
      a.currentTime = at;
      if (was) void a.play();
    };
    a.addEventListener('loadedmetadata', onMeta, { once: true });
    return () => a.removeEventListener('loadedmetadata', onMeta);
  }, [mode, renderUrl, masterUrl]);

  if (!g.acquired || !state.edition || !state.pack) return <Page eyebrow="Player" title="Now playing"><Locked>Add the record to your collection first.</Locked></Page>;

  const appearance = { ...state.edition.appearance, rpm: rpm ?? state.edition.appearance.rpm };
  const pack = state.pack;

  function toggle() {
    const a = audio.current;
    if (!a) return;
    if (!a.paused) {
      a.pause();
      return;
    }
    // Needle drop: the platter comes up to speed, then the music starts.
    setCueing(true);
    setTimeout(() => {
      setCueing(false);
      void a.play();
      if (!counted.current) {
        counted.current = true;
        sc.recordPlay();
      }
    }, 900);
  }

  return (
    <div className="v3-page v3-player">
      <Turntable3
        appearance={appearance}
        label={{ imageUrl: art }}
        spinning={playing || cueing}
        progress={dur ? pos / dur : 0}
        armDown={playing || cueing || pos > 0}
        onToggle={toggle}
        onRpm={setRpm}
      />
      <div className="v3-player__panel">
        <p className="v3-eyebrow">Now playing · Copy No. {String(state.copy!.serial).padStart(4, '0')}</p>
        <h1>{pack.recordings.find((r) => r.id === pack.demonstration.recordingId)?.title}</h1>
        <p className="v3-feature__artist">{pack.artist.name}</p>
        <div className="v3-ab__transport">
          <button type="button" className="v3-play" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <PauseIcon /> : <PlayIcon />}</button>
          <div className="v3-ab__bar">
            <input type="range" min={0} max={1000} aria-label="Position" aria-valuetext={fmtDuration(pos)} value={dur ? Math.round((pos / dur) * 1000) : 0}
              style={{ '--p': `${dur ? (pos / dur) * 100 : 0}%` } as CSSProperties}
              onChange={(e) => { if (audio.current && dur) audio.current.currentTime = (Number(e.target.value) / 1000) * dur; }} />
            <div className="v3-ab__times"><span>{fmtDuration(pos)}</span><span>{fmtDuration(dur)}</span></div>
          </div>
          <label className="v3-vol"><span className="v3-sr">Volume</span><input type="range" min={0} max={1} step={0.01} value={volume} onChange={(e) => setVolume(Number(e.target.value))} /></label>
        </div>
        <div className="v3-ab__switch" role="radiogroup" aria-label="Listening mode">
          <button type="button" role="radio" aria-checked={mode === 'vinylmode'} onClick={() => setMode('vinylmode')}>VinylMode</button>
          <button type="button" role="radio" aria-checked={mode === 'original'} onClick={() => setMode('original')}>Original</button>
        </div>
        <p className="v3-fine">
          {RPM_LABEL[appearance.rpm]} RPM is how the record turns on screen. The music always plays at its true pitch and tempo.
          {rpm && rpm !== state.edition.appearance.rpm ? ` This edition is cut for ${RPM_LABEL[state.edition.appearance.rpm]}.` : ''}
        </p>
        <p className="v3-fine">{state.edition.name} · {MATERIAL_LABEL[appearance.material.kind]} · engine {state.render!.manifest.engineVersion}</p>
        <audio
          ref={audio}
          preload="auto"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => { setPlaying(false); setPos(0); }}
          onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDur(e.currentTarget.duration)}
        />
      </div>
    </div>
  );
}
