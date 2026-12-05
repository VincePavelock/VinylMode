import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RIGHTS_LABEL, recommendEdition } from '../../models/catalogIntelligence';
import { RPM_LABEL } from '../../models/edition';
import { Disc } from '../../components/Disc';
import { loadPackFiles } from '../lib/artistPack';
import { describeFile, fmtDuration } from '../lib/inspect';
import { gates, useShowcase, type RightKey } from '../state';
import { Page, Pill, useArtwork } from '../ui';

const RIGHT_KEYS = Object.keys(RIGHTS_LABEL) as RightKey[];

export function Recognise() {
  const sc = useShowcase();
  const { state } = sc;
  const navigate = useNavigate();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState<string[]>([]);

  async function onFiles(list: FileList | null) {
    if (!list?.length) return;
    setBusy(true);
    setError(undefined);
    try {
      const loaded = await loadPackFiles([...list]);
      // A master in the pack is inspected now but stored only after the artist confirms rights.
      pendingMaster = loaded.master ? { file: loaded.master, descriptor: await describeFile(loaded.master) } : undefined;
      sc.setPack(loaded.pack);
      setMissing(loaded.missing);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (!state.pack) {
    return (
      <Page
        eyebrow="Step 1 · Artist"
        title="Welcome to VinylMode"
        lede="Open your artist pack and VinylMode will recognise you, your catalogue and the recording you are bringing in. The pack stays on this Mac."
      >
        <div className="v3-drop">
          <label className="v3-btn v3-btn--primary">
            {busy ? 'Reading…' : 'Open artist pack folder'}
            <input type="file" multiple
              webkitdirectory=""
              onChange={(e) => void onFiles(e.target.files)} hidden />
          </label>
          <label className="v3-btn">
            Choose files instead
            <input type="file" multiple accept=".json,image/*,.wav,.aif,.aiff,.flac" onChange={(e) => void onFiles(e.target.files)} hidden />
          </label>
          <p className="v3-fine">A folder with <code>artist.json</code>, the official artwork and, optionally, the master. See docs/SHOWCASE.md.</p>
          {error && <p className="v3-error" role="alert">{error}</p>}
        </div>
      </Page>
    );
  }

  return <Recognised missing={missing} onContinue={() => navigate('/artist/master')} />;
}

/** A master found inside the pack, carried to the Master step for confirmation. */
export let pendingMaster: { file: File; descriptor: Awaited<ReturnType<typeof describeFile>> } | undefined;
export function peekPendingMaster() {
  return pendingMaster;
}
export function clearPendingMaster() {
  pendingMaster = undefined;
}

function Recognised({ missing, onContinue }: { missing: string[]; onContinue: () => void }) {
  const sc = useShowcase();
  const { state } = sc;
  const pack = state.pack!;
  const g = gates(state);
  const photo = useArtwork(pack.artist.photoRef);
  const rec = pack.recordings.find((r) => r.id === pack.demonstration.recordingId)!;
  const source = pack.catalog.find((r) => r.id === pack.demonstration.basedOnReleaseId) ?? pack.catalog.find((r) => r.recordingIds.includes(rec.id));
  const edition = recommendEdition(source);
  const [rights, setRights] = useState<Partial<Record<RightKey, boolean>>>(() =>
    Object.keys(state.rights).length ? state.rights : Object.fromEntries(RIGHT_KEYS.map((k) => [k, false])),
  );
  const allChecked = RIGHT_KEYS.every((k) => rights[k]);
  const firstName = pack.artist.name.split(' ')[0];

  return (
    <div className="v3-page">
      <section className="v3-hero">
        <div className="v3-hero__photo">{photo ? <img src={photo} alt={pack.artist.name} /> : <span>{pack.artist.name.slice(0, 1)}</span>}</div>
        <div>
          <p className="v3-eyebrow">Step 1 · We know your work</p>
          <h1>Welcome, {firstName}.</h1>
          <p className="v3-lede">
            {pack.catalog.length > 0 ? (
              <>We found {pack.catalog.length === 1 ? 'your release' : `${pack.catalog.length} of your releases`}{source ? <>, including <em>{source.title}</em></> : null}. You're bringing in <strong>{rec.title}</strong>.</>
            ) : (
              <>You're bringing in <strong>{rec.title}</strong>.</>
            )}
          </p>
          {pack.artist.bio && <p className="v3-bio">{pack.artist.bio}</p>}
          <p className="v3-fine">Source: {pack.authority.attestedBy ? `artist-supplied pack, prepared by ${pack.authority.attestedBy}` : 'artist-supplied pack'} · on this Mac only</p>
        </div>
      </section>

      {missing.length > 0 && <p className="v3-warn" role="status">Not found in the folder: {missing.join(', ')}.</p>}

      {pack.catalog.length > 0 && (
        <section className="v3-section">
          <h2>Your catalogue</h2>
          <div className="v3-catalog">
            {pack.catalog.map((r) => (
              <CatalogCard key={r.id} title={r.title} year={r.year} format={r.format} artworkRef={r.artworkRef} editions={r.physicalEditions.map((e) => e.name)} highlight={r.id === source?.id} />
            ))}
          </div>
        </section>
      )}

      <section className="v3-section v3-grid2">
        <div className="v3-card">
          <h2>The recording</h2>
          <dl className="v3-spec">
            <div><dt>Title</dt><dd>{rec.title}</dd></div>
            {rec.isrc && <div><dt>ISRC</dt><dd className="v3-mono">{rec.isrc}</dd></div>}
            {rec.durationSec && <div><dt>Length</dt><dd>{fmtDuration(rec.durationSec)}</dd></div>}
            {rec.writers?.length ? <div><dt>Written by</dt><dd>{rec.writers.join(', ')}</dd></div> : null}
            {rec.producers?.length ? <div><dt>Produced by</dt><dd>{rec.producers.join(', ')}</dd></div> : null}
            <div><dt>Demonstration</dt><dd>{pack.demonstration.releaseTitle} · private {pack.demonstration.format}</dd></div>
          </dl>
        </div>
        {edition && (
          <div className="v3-card v3-card--edition">
            <div className="v3-card__disc"><Disc appearance={{ ...edition.appearance, size: 7, rpm: 45 }} spinning /></div>
            <div>
              <h2>{edition.name}</h2>
              <p className="v3-muted">We'll recommend this authentic edition as a 7-inch, {RPM_LABEL[45]} RPM demonstration single. You decide in step 6.</p>
            </div>
          </div>
        )}
      </section>

      <section className="v3-section v3-card">
        <h2>Confirm your rights</h2>
        <p className="v3-muted">Before any audio is processed, confirm each item. Your pack's attestation is shown beside it.</p>
        <ul className="v3-checks">
          {RIGHT_KEYS.map((k) => (
            <li key={k}>
              <label>
                <input type="checkbox" checked={!!rights[k]} onChange={(e) => setRights({ ...rights, [k]: e.target.checked })} />
                <span>{RIGHTS_LABEL[k]}</span>
                {pack.authority[k] ? <Pill tone="good">Attested in pack</Pill> : <Pill tone="warn">Not attested</Pill>}
              </label>
            </li>
          ))}
        </ul>
        <p className="v3-fine">This private demonstration records your confirmation locally. Production releases will require server-side identity and rights verification.</p>
        <div className="v3-actions">
          <button type="button" className="v3-btn v3-btn--primary" disabled={!allChecked} onClick={() => { sc.confirmRights(rights); onContinue(); }}>
            {g.rightsOk ? 'Continue to the master' : 'Confirm and continue'}
          </button>
        </div>
      </section>
    </div>
  );
}

function CatalogCard({ title, year, format, artworkRef, editions, highlight }: { title: string; year?: number; format: string; artworkRef?: string; editions: string[]; highlight: boolean }) {
  const art = useArtwork(artworkRef);
  return (
    <article className={`v3-cat${highlight ? ' is-highlight' : ''}`}>
      <div className="v3-cat__art">{art ? <img src={art} alt="" /> : <span>{title.slice(0, 1)}</span>}</div>
      <h3>{title}</h3>
      <p>{[year, format].filter(Boolean).join(' · ')}</p>
      {editions.length > 0 && <p className="v3-cat__ed">{editions.join(' · ')}</p>}
    </article>
  );
}
