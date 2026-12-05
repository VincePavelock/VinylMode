import { useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Disc } from '../../components/Disc';
import type { PhysicalFormat } from '../../models/common';
import type { DiscMaterial, DiscMaterialKind } from '../../models/edition';
import { buildPack } from '../lib/artistPack';
import { getBlob, putBlob } from '../lib/blobStore';
import { describeFile, fmtBytes, fmtDuration, isHighResolution } from '../lib/inspect';
import { describeLink, guessFromFileName, readEmbeddedMetadata, type EmbeddedMetadata } from '../lib/metadata';
import { loadEngineSettings } from '../lib/engineClient';
import { gates, useShowcase } from '../state';
import { Pill, Spec, useArtwork } from '../ui';
import type { EngineMasterDescriptor } from '../../models/engine';

const ACCEPT = '.wav,.wave,.bwf,.aif,.aiff,.aifc,.flac,audio/wav,audio/x-wav,audio/aiff,audio/x-aiff,audio/flac';
const LOSSY = /\.(mp3|m4a|aac|ogg|oga|opus|wma|mp4|alac|caf)$/i;

const PLAY_MIME: Record<string, string> = { WAV: 'audio/wav', 'WAV (RF64)': 'audio/wav', AIFF: 'audio/aiff', 'AIFF-C': 'audio/aiff', FLAC: 'audio/flac' };

function canPlayHere(container: string): boolean {
  const mime = PLAY_MIME[container];
  if (!mime) return false;
  try {
    return document.createElement('audio').canPlayType(mime) !== '';
  } catch {
    return false;
  }
}

/** Remembers the opening-screen entry (name or link) until a file is chosen. */
let openingEntry = '';

export function Onboarding() {
  const { state } = useShowcase();
  const g = gates(state);
  const [upload, setUpload] = useState<{ file: File; descriptor: EngineMasterDescriptor; meta: EmbeddedMetadata } | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string>();
  const [editing, setEditing] = useState(false);

  async function accept(file: File | undefined) {
    if (!file) return;
    setError(undefined);
    if (LOSSY.test(file.name)) {
      setError(`${file.name.split('.').pop()!.toUpperCase()} files are compressed or not yet supported as masters. Please upload the WAV, AIFF or FLAC master.`);
      return;
    }
    setReading(true);
    try {
      const [descriptor, meta] = await Promise.all([describeFile(file), readEmbeddedMetadata(file)]);
      if (!/WAV|AIFF|FLAC/.test(descriptor.container)) {
        setError("That file doesn't look like a WAV, AIFF or FLAC master. Please choose the lossless master file.");
        return;
      }
      setUpload({ file, descriptor, meta });
      setEditing(true);
    } catch {
      setError("We couldn't read that file. Please try the master again.");
    } finally {
      setReading(false);
    }
  }

  if (g.masterOk && state.pack && !editing) return <Done onEdit={() => setEditing(true)} onReplace={accept} />;
  if (upload || (editing && state.master) || (state.pack && state.master && !g.rightsOk))
    return <Details upload={upload} onReplace={accept} reading={reading} error={error} />;
  return <Opening onFile={accept} reading={reading} error={error} />;
}

/* ---------------- opening screen ---------------- */

function DropZone({ onFile, reading, children, compact }: { onFile: (f: File | undefined) => void; reading: boolean; children?: ReactNode; compact?: boolean }) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    void onFile(e.dataTransfer.files[0]);
  };
  return (
    <div
      className={`v3-dropzone${over ? ' is-over' : ''}${compact ? ' v3-dropzone--compact' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
    >
      {reading ? (
        <div className="v3-dropzone__reading"><span className="v3-spinner" aria-hidden="true" /> Reading your master…</div>
      ) : (
        children
      )}
      <button type="button" className="v3-btn v3-btn--primary" onClick={() => input.current?.click()} disabled={reading}>
        Choose an audio file
      </button>
      <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} aria-label="Choose an audio file" />
    </div>
  );
}

function Opening({ onFile, reading, error }: { onFile: (f: File | undefined) => void; reading: boolean; error?: string }) {
  const [entry, setEntry] = useState(openingEntry);
  const link = describeLink(entry);
  useEffect(() => {
    openingEntry = entry;
  }, [entry]);
  return (
    <div className="v3-page v3-open">
      <header className="v3-page__head">
        <p className="v3-eyebrow">VinylMode for artists</p>
        <h1>Upload your master.</h1>
        <p className="v3-lede">Bring in the finished master of your song. We'll read what's in the file, ask you to confirm a few details, and get it ready for VinylCode.</p>
      </header>

      <DropZone onFile={onFile} reading={reading}>
        <div className="v3-dropzone__icon" aria-hidden="true"><Disc appearance={{ size: 12, rpm: 33, material: { kind: 'translucent', color: '#9b111e', translucency: 0.5, finish: 'gloss' } }} spinning={reading} /></div>
        <p className="v3-dropzone__title">Drag and drop your audio here</p>
        <p className="v3-muted">or select a file from your computer</p>
      </DropZone>
      {error && <p className="v3-error" role="alert">{error}</p>}

      <div className="v3-formats">
        <p><strong>Lossless masters:</strong> WAV (including Broadcast WAV and RF64), AIFF and FLAC. 24-bit or higher is recommended; any sample rate up to 384 kHz.</p>
        <p className="v3-fine">MP3, AAC and other compressed files can't be used as masters. Apple Lossless (.m4a) isn't supported yet; please export WAV or AIFF. Your file stays on this Mac until it's sent to VinylCode.</p>
      </div>

      <section className="v3-card v3-open__who">
        <label className="v3-field">
          <span>Artist name or an existing release link (optional)</span>
          <input value={entry} onChange={(e) => setEntry(e.target.value)} placeholder="Your artist name, or a Spotify, Apple Music or Bandcamp link" />
        </label>
        {link ? (
          <p className="v3-fine">{link.service} link noted. Catalogue lookup isn't connected in this demonstration, so we'll keep the link with your recording and you'll confirm the details yourself.</p>
        ) : entry.trim() ? (
          <p className="v3-fine">We'll use “{entry.trim()}” as your artist name. Now add your master above.</p>
        ) : null}
      </section>
    </div>
  );
}

/* ---------------- details & confirmation ---------------- */

type Source = 'file' | 'filename' | 'you' | 'engineering' | 'saved';
const SOURCE_LABEL: Record<Source, string> = { file: 'Found in your file', filename: 'From the file name', you: '', engineering: 'Prepared by engineering', saved: 'Saved earlier' };

const KINDS: { kind: DiscMaterialKind; label: string }[] = [
  { kind: 'solid', label: 'Solid colour' },
  { kind: 'translucent', label: 'Translucent' },
  { kind: 'marble', label: 'Marble' },
  { kind: 'splatter', label: 'Splatter' },
  { kind: 'split', label: 'Split' },
];

function Details({ upload, onReplace, reading, error }: {
  upload: { file: File; descriptor: EngineMasterDescriptor; meta: EmbeddedMetadata } | null;
  onReplace: (f: File | undefined) => void;
  reading: boolean;
  error?: string;
}) {
  const sc = useShowcase();
  const { state } = sc;
  const navigate = useNavigate();
  const pack = state.pack;
  const rec = pack?.recordings.find((r) => r.id === pack.demonstration.recordingId);
  const existingRelease = pack?.catalog.find((r) => r.id === pack.demonstration.basedOnReleaseId);
  const existingEdition = existingRelease?.physicalEditions[0];
  const descriptor = upload?.descriptor ?? state.master?.descriptor;
  const meta = upload?.meta;
  const guess = useMemo(() => (descriptor ? guessFromFileName(descriptor.fileName) : {}), [descriptor]);
  const link = describeLink(openingEntry);
  const typedName = !link && openingEntry.trim() ? openingEntry.trim() : undefined;

  const initial = <T,>(fromPack: T | undefined, fromFile: T | undefined, fromName: T | undefined): [T | undefined, Source] =>
    fromPack !== undefined ? [fromPack, state.rightsConfirmedAt ? 'saved' : 'engineering'] : fromFile !== undefined ? [fromFile, 'file'] : fromName !== undefined ? [fromName, 'filename'] : [undefined, 'you'];

  const [artist0, artistSrc] = typedName ? [typedName, 'you' as Source] : initial(pack?.artist.name, meta?.artist, guess.artist);
  const [title0, titleSrc] = initial(rec?.title, meta?.title, guess.title);
  const [isrc0, isrcSrc] = initial(rec?.isrc, meta?.isrc, undefined);

  const [artistName, setArtistName] = useState(artist0 ?? '');
  const [title, setTitle] = useState(title0 ?? '');
  const [isrc, setIsrc] = useState(isrc0 ?? '');
  const [sources, setSources] = useState({ artist: artistSrc, title: titleSrc, isrc: isrcSrc });
  // When the artist swaps the file, refresh suggestions they haven't typed over.
  const auto = useRef({ artist: artist0 ?? '', title: title0 ?? '', isrc: isrc0 ?? '' });
  const firstFile = useRef(upload?.file);
  const [format, setFormat] = useState<PhysicalFormat>(pack?.demonstration.format ?? 'single');
  const [releaseTitle, setReleaseTitle] = useState(pack?.demonstration.releaseTitle ?? '');
  const [linkText, setLinkText] = useState(link?.url ?? pack?.demonstration.link ?? '');
  const linkInfo = describeLink(linkText);

  const packArt = useArtwork(pack?.demonstration.artworkRef);
  const [art, setArt] = useState<{ blob?: Blob; url?: string; source: Source }>(() =>
    meta?.artwork ? { blob: meta.artwork, url: URL.createObjectURL(meta.artwork), source: 'file' } : { source: 'you' },
  );
  useEffect(() => {
    if (!upload || upload.file === firstFile.current) return;
    firstFile.current = upload.file;
    const g2 = guessFromFileName(upload.descriptor.fileName);
    const next = {
      artist: typedName ?? upload.meta.artist ?? g2.artist,
      title: upload.meta.title ?? g2.title,
      isrc: upload.meta.isrc,
    };
    const src = (fromFile: string | undefined, fromName: string | undefined): Source => (fromFile ? 'file' : fromName ? 'filename' : 'you');
    if (artistName === auto.current.artist) { setArtistName(next.artist ?? ''); auto.current.artist = next.artist ?? ''; setSources((s) => ({ ...s, artist: typedName ? 'you' : src(upload.meta.artist, g2.artist) })); }
    if (title === auto.current.title) { setTitle(next.title ?? ''); auto.current.title = next.title ?? ''; setSources((s) => ({ ...s, title: src(upload.meta.title, g2.title) })); }
    if (isrc === auto.current.isrc) { setIsrc(next.isrc ?? ''); auto.current.isrc = next.isrc ?? ''; setSources((s) => ({ ...s, isrc: src(upload.meta.isrc, undefined) })); }
    if (art.source !== 'you' || !art.blob) setArt(upload.meta.artwork ? { blob: upload.meta.artwork, url: URL.createObjectURL(upload.meta.artwork), source: 'file' } : { source: 'you' });
  }, [upload]);
  const artUrl = art.url ?? packArt;

  const [hasVinyl, setHasVinyl] = useState(!!existingEdition);
  const [exTitle, setExTitle] = useState(existingRelease?.title ?? meta?.album ?? '');
  const [exFormat, setExFormat] = useState<PhysicalFormat>(existingRelease?.format ?? 'album');
  const [exName, setExName] = useState(existingEdition?.name ?? '');
  const exMat = existingEdition?.appearance.material;
  const [kind, setKind] = useState<DiscMaterialKind>(exMat && exMat.kind !== 'prysm' ? exMat.kind : 'solid');
  const [color, setColor] = useState(exMat && exMat.kind !== 'prysm' ? exMat.color : '#e06a1b');
  const [second, setSecond] = useState(exMat && 'second' in exMat ? exMat.second : '#f6f3ef');

  const [rights, setRights] = useState({ identityVerified: false, recordingAuthority: false, artworkRights: false, distributionRights: false });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  const material: DiscMaterial =
    kind === 'solid' ? { kind, color, finish: 'gloss' }
    : kind === 'translucent' ? { kind, color, translucency: 0.5, finish: 'gloss' }
    : { kind: kind as 'marble' | 'splatter' | 'split', color, second, finish: 'gloss' };

  const isrcOk = !isrc.trim() || /^[A-Z]{2}-?[A-Z0-9]{3}-?\d{2}-?\d{5}$/i.test(isrc.trim());
  const ready = artistName.trim() && title.trim() && isrcOk && Object.values(rights).every(Boolean) && (!hasVinyl || (exTitle.trim() && exName.trim()));
  const playable = descriptor ? canPlayHere(descriptor.container) : true;
  const engine = loadEngineSettings();

  async function submit() {
    if (!descriptor || !ready) return;
    setBusy(true);
    setProblem(undefined);
    try {
      let artworkRef = pack?.demonstration.artworkRef;
      if (art.blob) {
        artworkRef = `artwork-${Date.now()}`;
        await putBlob(`art:${artworkRef}`, art.blob);
      }
      const masterBlob: Blob | undefined = upload?.file ?? (await getBlob('master'));
      if (!masterBlob) throw new Error('Your master is no longer in this browser. Please upload it again.');
      const newPack = buildPack({
        artistName, title, isrc: isrc.trim().toUpperCase() || undefined, releaseTitle, format,
        link: linkInfo?.url, artworkRef, masterFileName: descriptor.fileName, durationSec: descriptor.durationSec,
        rights: { ...rights, attestedBy: artistName.trim(), attestedOn: new Date().toISOString().slice(0, 10) },
        existing: hasVinyl ? { releaseTitle: exTitle, format: exFormat, editionName: exName, material } : undefined,
      });
      sc.setPack(newPack);
      sc.confirmRights(rights);
      await sc.setMaster(masterBlob, descriptor, upload ? 'selected' : state.master?.source ?? 'selected');
      navigate('/artist/status');
    } catch (e) {
      setProblem(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (!descriptor) return null;
  const firstName = artistName.trim().split(/\s+/)[0];

  return (
    <div className="v3-page">
      <header className="v3-page__head">
        <p className="v3-eyebrow">Step 2 · Your details</p>
        <h1>{firstName ? `Thanks, ${firstName}.` : 'Your master is in.'}</h1>
        <p className="v3-lede">Here's what we found. Confirm or correct anything below. It takes about a minute.</p>
      </header>

      <div className="v3-onb">
        <aside className="v3-onb__aside">
          <section className="v3-card">
            <div className="v3-row">
              <h2>Your master</h2>
              {isHighResolution(descriptor) ? <Pill tone="good">High resolution</Pill> : <Pill tone="warn">{(descriptor.bitDepth ?? 0) < 24 ? `${descriptor.bitDepth ?? '?'}-bit` : 'Check file'}</Pill>}
            </div>
            <Spec rows={[
              ['File', <span className="v3-mono">{descriptor.fileName}</span>],
              ['Format', `${descriptor.container}${descriptor.sampleRate ? ` · ${(descriptor.sampleRate / 1000).toLocaleString()} kHz` : ''}${descriptor.bitDepth ? ` · ${descriptor.bitDepth}-bit` : ''}${descriptor.channels ? ` · ${descriptor.channels === 2 ? 'stereo' : descriptor.channels === 1 ? 'mono' : `${descriptor.channels} ch`}` : ''}`],
              ['Length', fmtDuration(descriptor.durationSec)],
              ['Size', fmtBytes(descriptor.byteLength)],
            ]} />
            {(descriptor.bitDepth ?? 24) < 24 && <p className="v3-fine">16-bit works, but a 24-bit master gives VinylCode more to work with.</p>}
            {!playable && <p className="v3-warn">This browser can't play {descriptor.container} files. Your master will still go to VinylCode unchanged; to hear the side-by-side audition here, open VinylMode in Safari or upload a WAV or FLAC copy.</p>}
            {meta && meta.sources.length > 0 && <p className="v3-fine">Read from: {meta.sources.join(', ')}.</p>}
            {meta && meta.sources.length === 0 && <p className="v3-fine">This file has no embedded song information, so please fill in the details.</p>}
            <DropZone onFile={onReplace} reading={reading} compact>
              <span className="v3-muted">Wrong file? Drop another here.</span>
            </DropZone>
            {error && <p className="v3-error" role="alert">{error}</p>}
          </section>

          <section className="v3-card v3-artcard">
            <h2>Artwork</h2>
            <ArtworkDrop url={artUrl} onImage={(blob) => setArt({ blob, url: URL.createObjectURL(blob), source: 'you' })} />
            {art.source === 'file' && <p className="v3-fine">Found in your file.</p>}
            {!artUrl && <p className="v3-fine">Optional. Square JPEG or PNG works best. You can add it later.</p>}
          </section>
        </aside>

        <section className="v3-card v3-onb__form">
          <h2>About the song</h2>
          <div className="v3-form">
            <Field label="Artist name" source={sources.artist} value={artistName} onChange={setArtistName} required autoComplete="name" />
            <Field label="Song title" source={sources.title} value={title} onChange={setTitle} required />
            <Field label="ISRC (optional)" source={sources.isrc} value={isrc} onChange={setIsrc} placeholder="e.g. USABC2600001" error={isrcOk ? undefined : 'ISRCs look like CC-XXX-YY-NNNNN.'} />
            <label className="v3-field">
              <span>Release it as</span>
              <select value={format} onChange={(e) => setFormat(e.target.value as PhysicalFormat)}>
                <option value="single">Single (7-inch, 45 RPM)</option>
                <option value="ep">EP (10-inch, 33⅓ RPM)</option>
                <option value="album">Album (12-inch, 33⅓ RPM)</option>
              </select>
            </label>
            <Field label="Release title" value={releaseTitle} onChange={setReleaseTitle} placeholder={title || 'Same as the song'} />
            <label className="v3-field">
              <span>Existing release link (optional)</span>
              <input value={linkText} onChange={(e) => setLinkText(e.target.value)} placeholder="https://…" inputMode="url" />
              {linkInfo && <small className="v3-fine">{linkInfo.service} link saved. Catalogue lookup isn't connected in this demonstration; nothing is fetched.</small>}
            </label>
          </div>

          <div className="v3-vinylq">
            <label className="v3-inline v3-inline--strong">
              <input type="checkbox" checked={hasVinyl} onChange={(e) => setHasVinyl(e.target.checked)} />
              This song was released on vinyl before
            </label>
            {hasVinyl && (
              <div className="v3-vinylq__body">
                <div className="v3-form">
                  <Field label="Release it appeared on" value={exTitle} onChange={setExTitle} source={exTitle && meta?.album === exTitle && !existingRelease ? 'file' : 'you'} required />
                  <label className="v3-field">
                    <span>That release was</span>
                    <select value={exFormat} onChange={(e) => setExFormat(e.target.value as PhysicalFormat)}>
                      <option value="single">a single</option>
                      <option value="ep">an EP</option>
                      <option value="album">an album</option>
                    </select>
                  </label>
                  <Field label="Name of the vinyl edition" value={exName} onChange={setExName} placeholder="e.g. Sunset Orange" required />
                  <label className="v3-field">
                    <span>Vinyl look</span>
                    <select value={kind} onChange={(e) => setKind(e.target.value as DiscMaterialKind)}>
                      {KINDS.map((k) => <option key={k.kind} value={k.kind}>{k.label}</option>)}
                    </select>
                  </label>
                </div>
                <div className="v3-vinylq__look">
                  <div className="v3-vinylq__disc"><Disc appearance={{ size: 7, rpm: 45, material }} label={{ imageUrl: artUrl }} spinning /></div>
                  <div className="v3-vinylq__colors">
                    <label className="v3-color"><span>Colour</span><input type="color" value={color} onChange={(e) => setColor(e.target.value)} /></label>
                    {(kind === 'marble' || kind === 'splatter' || kind === 'split') && (
                      <label className="v3-color"><span>Second colour</span><input type="color" value={second} onChange={(e) => setSecond(e.target.value)} /></label>
                    )}
                  </div>
                </div>
                <p className="v3-fine">We'll recommend this original edition for your VinylMode record. You can still design something new later.</p>
              </div>
            )}
          </div>

          <div className="v3-rights">
            <h2>Before we continue</h2>
            <ul className="v3-checks">
              {([
                ['identityVerified', `I am ${artistName.trim() || 'this artist'}, or I'm authorised to act for them.`],
                ['recordingAuthority', 'I have the right to release this recording.'],
                ['artworkRights', artUrl ? 'I have the rights to this artwork.' : 'I have the rights to any artwork I add.'],
                ['distributionRights', 'I can make this music available digitally on VinylMode.'],
              ] as [keyof typeof rights, string][]).map(([k, label]) => (
                <li key={k}><label><input type="checkbox" checked={rights[k]} onChange={(e) => setRights({ ...rights, [k]: e.target.checked })} /><span>{label}</span></label></li>
              ))}
            </ul>
            <p className="v3-fine">In this private demonstration your confirmation is recorded on this Mac. At launch, VinylMode will verify artist identity and rights.</p>
          </div>

          {problem && <p className="v3-error" role="alert">{problem}</p>}
          <div className="v3-actions">
            <button type="button" className="v3-btn v3-btn--primary v3-btn--lg" disabled={!ready || busy} onClick={() => void submit()}>
              {busy ? 'Saving…' : 'Continue to VinylCode'}
            </button>
            <span className="v3-fine">{engine.endpoint ? 'VinylCode connection set up by engineering.' : 'VinylCode processing is handled by engineering. You can follow progress here.'}</span>
          </div>
        </section>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, source, required, placeholder, error, autoComplete }: {
  label: string; value: string; onChange: (v: string) => void; source?: Source; required?: boolean; placeholder?: string; error?: string; autoComplete?: string;
}) {
  const hint = source && source !== 'you' && value ? SOURCE_LABEL[source] : '';
  return (
    <label className="v3-field">
      <span>{label}{hint && <small className="v3-found-hint">{hint}</small>}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} required={required} placeholder={placeholder} autoComplete={autoComplete} aria-invalid={error ? true : undefined} />
      {error && <small className="v3-error">{error}</small>}
    </label>
  );
}

function ArtworkDrop({ url, onImage }: { url?: string; onImage: (b: Blob) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [err, setErr] = useState<string>();
  const take = (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) return setErr('Please choose an image (JPEG or PNG).');
    setErr(undefined);
    onImage(f);
  };
  return (
    <div
      className={`v3-artdrop${over ? ' is-over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}
    >
      {url ? <img src={url} alt="Release artwork" /> : <span className="v3-muted">Drop artwork here</span>}
      <button type="button" className="v3-btn" onClick={() => input.current?.click()}>{url ? 'Replace artwork' : 'Choose artwork'}</button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/*" hidden onChange={(e) => take(e.target.files?.[0])} aria-label="Choose artwork" />
      {err && <p className="v3-error">{err}</p>}
    </div>
  );
}

/* ---------------- after onboarding ---------------- */

function Done({ onEdit, onReplace }: { onEdit: () => void; onReplace: (f: File | undefined) => void }) {
  const { state } = useShowcase();
  const g = gates(state);
  const pack = state.pack!;
  const rec = pack.recordings.find((r) => r.id === pack.demonstration.recordingId);
  const art = useArtwork(pack.demonstration.artworkRef);
  const m = state.master!.descriptor;
  return (
    <div className="v3-page">
      <section className="v3-hero">
        <div className="v3-hero__photo v3-hero__photo--square">{art ? <img src={art} alt="" /> : <span>{pack.artist.name.slice(0, 1)}</span>}</div>
        <div>
          <p className="v3-eyebrow">Your recording</p>
          <h1>{rec?.title}</h1>
          <p className="v3-feature__artist">{pack.artist.name}</p>
          <p className="v3-muted">{m.container} · {m.sampleRate ? `${m.sampleRate / 1000} kHz` : ''} · {m.bitDepth}-bit · {fmtDuration(m.durationSec)}</p>
          <div className="v3-actions">
            <Link className="v3-btn v3-btn--primary" to={g.engOk ? '/artist/audition' : '/artist/status'}>{g.engOk ? 'Hear your audition' : 'Follow progress'}</Link>
            <button type="button" className="v3-btn" onClick={onEdit}>Edit details</button>
            <label className="v3-btn">
              Upload a different master
              <input type="file" accept={ACCEPT} hidden onChange={(e) => void onReplace(e.target.files?.[0])} />
            </label>
          </div>
          <p className="v3-fine">Changing the master starts processing and approvals again.</p>
        </div>
      </section>
    </div>
  );
}
