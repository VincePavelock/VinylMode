import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FORMAT_LABEL, fmtDate, money, type CoverSpec, type DemoFormat, type DemoRelease, type DiscStyle, type Motif } from '../data';
import { Sleeve, Vinyl } from '../art/Record';
import { BackCover } from '../art/CoverArt';
import { STAGES, S } from '../production';
import { Audition } from './Audition';
import './artist.css';

const STEPS = ['Details', 'Masters', 'Editions', 'Artwork & notes', 'Production', 'Audition & approval', 'Schedule'];
const MOTIFS: Motif[] = ['sun', 'waves', 'arches', 'rings', 'dots', 'bauhaus', 'blocks', 'grid', 'type'];
const PALETTES: Omit<CoverSpec, 'motif' | 'type'>[] = [
  { bg: '#2c1f2e', ink: '#f2d7a6', accent: '#d9843b', accent2: '#8a3f3a' },
  { bg: '#16324a', ink: '#f2ede4', accent: '#6fb3b8', accent2: '#d9843b' },
  { bg: '#efe2c8', ink: '#2c1f2e', accent: '#c96a3a', accent2: '#3b2a4a' },
  { bg: '#1d3557', ink: '#e8dcc0', accent: '#c9973f', accent2: '#e8dcc0' },
  { bg: '#0f1412', ink: '#cdeed8', accent: '#3fae74', accent2: '#9fe0b4' },
  { bg: '#8c2f2b', ink: '#f2ede4', accent: '#f2c46a', accent2: '#2b1a17' },
];
const DISCS = ['#141110', '#c27a2c', '#7fb8a8', '#6e1f22', '#e3a38a', '#d9b36a', '#1f3a6b', '#e6dcc6', '#6fd39a'];

interface Ed { name: string; disc: string; disc2: string; style: DiscStyle; size: number; price: number }
interface Master { title: string; progress: number }

export function NewReleaseWizard() {
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('Night Ferry');
  const [format, setFormat] = useState<DemoFormat>('ep');
  const [date, setDate] = useState('2027-04-16');
  const [masters, setMasters] = useState<Master[]>([
    { title: 'Night Ferry', progress: 0 }, { title: 'Port Wine', progress: 0 }, { title: 'Breakwater', progress: 0 }, { title: 'Last Boat Home', progress: 0 },
  ]);
  const [eds, setEds] = useState<Ed[]>([
    { name: 'Classic Black', disc: '#141110', disc2: '#141110', style: 'solid', size: 500, price: 1800 },
    { name: 'Harbor Fog', disc: '#7fb8a8', disc2: '#e6dcc6', style: 'marble', size: 250, price: 2200 },
  ]);
  const [motif, setMotif] = useState<Motif>('waves');
  const [pal, setPal] = useState(1);
  const [notes, setNotes] = useState('Four songs written on the overnight ferry between Portland and Yarmouth. Recorded live in one room.');
  const [prodStage, setProdStage] = useState(-1);
  const [approved, setApproved] = useState<boolean[]>([]);
  const [preorders, setPreorders] = useState(true);
  const [scheduled, setScheduled] = useState(false);

  const release: DemoRelease = useMemo(() => ({
    id: 'draft', artistId: 'juniper-hale', title: title || 'Untitled', format, releaseDate: date, status: 'upcoming', label: 'Lamplight Records', catalog: 'LMP-DRAFT',
    cover: { motif, type: 'serif', ...PALETTES[pal]! }, music: { feel: 'folk', bpm: 88, root: 59, scale: 'major', progression: [0, 3, 5, 4] },
    tracks: masters.map((m, i) => ({ title: m.title || `Track ${i + 1}`, duration: 200 + i * 17 })),
    linerNotes: notes, credits: [['Vocals, guitar', 'Juniper Hale']],
    variants: eds.map((e, i) => ({ id: `e${i}`, name: e.name, disc: e.disc, disc2: e.disc2, style: e.style, editionSize: e.size, sold: 0, price: e.price })),
    firstPress: { open: false, distinctOwners: 0 }, blurb: '',
  }), [title, format, date, masters, eds, motif, pal, notes]);

  // Simulated uploads
  useEffect(() => {
    if (!masters.some((m) => m.progress > 0 && m.progress < 100)) return;
    const id = window.setInterval(() => setMasters((ms) => ms.map((m) => (m.progress > 0 && m.progress < 100 ? { ...m, progress: Math.min(100, m.progress + 9) } : m))), 120);
    return () => window.clearInterval(id);
  }, [masters]);
  // Simulated production up to engineering approval and audition
  useEffect(() => {
    if (step !== 4 || prodStage >= S.audition) return;
    const id = window.setTimeout(() => setProdStage((s) => s + 1), prodStage < 0 ? 300 : 650);
    return () => window.clearTimeout(id);
  }, [step, prodStage]);

  const uploaded = masters.length > 0 && masters.every((m) => m.progress >= 100);
  const allApproved = approved.length === masters.length && approved.every(Boolean);
  const canNext = [title.trim() !== '', uploaded, eds.length > 0, true, prodStage >= S.audition, allApproved, true][step];

  if (scheduled) {
    return (
      <div className="vm-wizard-done">
        <div className="vm-wizard-done__art"><div className="vm-hero__disc"><Vinyl release={release} variant={release.variants[0]!} /></div><Sleeve release={release} /></div>
        <p className="vm-eyebrow">Release scheduled · demonstration</p>
        <h1 className="vm-display vm-display--md">{release.title} is set for {fmtDate(date)}</h1>
        <p className="vm-lede">
          All {masters.length} recordings carry two approvals: VinylMode Engineering and yours. {preorders ? 'Pre-orders open now; ' : ''}collectors who own your records will hear about it once. In this prototype nothing is published.
        </p>
        <div className="vm-row"><Link to="/artist" className="vm-button vm-button--primary"><span>Back to dashboard</span></Link>
          <button type="button" className="vm-button vm-button--secondary" onClick={() => { setScheduled(false); setStep(0); setProdStage(-1); setApproved([]); setMasters((m) => m.map((x) => ({ ...x, progress: 0 }))); }}><span>Start another</span></button></div>
      </div>
    );
  }

  return (
    <div className="vm-wizard">
      <header className="vm-console-head">
        <p className="vm-eyebrow">New Release</p>
        <h1 className="vm-display vm-display--md">{title || 'Untitled'}</h1>
      </header>
      <ol className="vm-steps" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s} className={i === step ? 'is-current' : i < step ? 'is-done' : ''} aria-current={i === step ? 'step' : undefined}>
            <span className="vm-steps__n">{i + 1}</span><span className="vm-steps__l">{s}</span>
          </li>
        ))}
      </ol>

      <div className="vm-wizard__body">
        <div className="vm-wizard__form">
          {step === 0 && (
            <div className="vm-form">
              <label className="vm-field"><span>Title</span><input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
              <fieldset className="vm-field">
                <legend>Format</legend>
                <div className="vm-chips">
                  {(['single', 'ep', 'album'] as DemoFormat[]).map((f) => (
                    <button key={f} type="button" className={`vm-chip${format === f ? ' is-active' : ''}`} aria-pressed={format === f} onClick={() => setFormat(f)}>{FORMAT_LABEL[f]}</button>
                  ))}
                </div>
                <p className="vm-help">Releases are sold whole. Never as individual tracks.</p>
              </fieldset>
              <label className="vm-field"><span>Release date</span><input type="date" value={date} min="2027-01-01" onChange={(e) => setDate(e.target.value)} /></label>
              <p className="vm-help">ISRCs and UPC are assigned per recording and release in the full product.</p>
            </div>
          )}

          {step === 1 && (
            <div className="vm-form">
              <p className="vm-help">Upload your finished masters. VinylMode never alters them: the originals are kept exactly as delivered. <strong>Demonstration: no audio is uploaded.</strong></p>
              <ul className="vm-masters">
                {masters.map((m, i) => (
                  <li key={i}>
                    <span className="vm-masters__n">{i + 1}</span>
                    <input aria-label={`Track ${i + 1} title`} value={m.title} onChange={(e) => setMasters(masters.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                    {m.progress === 0 ? (
                      <button type="button" className="vm-chip" onClick={() => setMasters(masters.map((x, j) => (j === i ? { ...x, progress: 1 } : x)))}>Choose master</button>
                    ) : m.progress < 100 ? (
                      <span className="vm-masters__bar" aria-label={`Uploading ${m.progress}%`}><span style={{ width: `${m.progress}%` }} /></span>
                    ) : (
                      <span className="vm-masters__ok">WAV · 24-bit · {i % 2 ? '48' : '96'} kHz ✓</span>
                    )}
                    <button type="button" className="vm-link-btn" aria-label={`Remove track ${i + 1}`} onClick={() => setMasters(masters.filter((_, j) => j !== i))}>Remove</button>
                  </li>
                ))}
              </ul>
              <div className="vm-row">
                <button type="button" className="vm-button vm-button--secondary" onClick={() => setMasters([...masters, { title: '', progress: 0 }])}><span>Add a track</span></button>
                <button type="button" className="vm-button vm-button--secondary" onClick={() => setMasters(masters.map((m) => ({ ...m, progress: m.progress || 1 })))}><span>Upload all</span></button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="vm-form">
              {eds.map((e, i) => (
                <fieldset key={i} className="vm-edition">
                  <legend>Edition {i + 1}</legend>
                  <label className="vm-field"><span>Name</span><input value={e.name} onChange={(ev) => setEds(eds.map((x, j) => (j === i ? { ...x, name: ev.target.value } : x)))} /></label>
                  <div className="vm-field">
                    <span>Colour</span>
                    <div className="vm-swatches">
                      {DISCS.map((c) => (
                        <button key={c} type="button" className={`vm-swatch${e.disc === c ? ' is-active' : ''}`} style={{ background: c }} aria-label={`Colour ${c}`} aria-pressed={e.disc === c}
                          onClick={() => setEds(eds.map((x, j) => (j === i ? { ...x, disc: c } : x)))} />
                      ))}
                    </div>
                  </div>
                  <label className="vm-field"><span>Style</span>
                    <select value={e.style} onChange={(ev) => setEds(eds.map((x, j) => (j === i ? { ...x, style: ev.target.value as DiscStyle } : x)))}>
                      <option value="solid">Solid</option><option value="marble">Marble</option><option value="split">Split</option><option value="clear">Clear</option><option value="splatter">Splatter</option>
                    </select>
                  </label>
                  <div className="vm-field-row">
                    <label className="vm-field"><span>Edition size</span><input type="number" min={1} value={e.size} onChange={(ev) => setEds(eds.map((x, j) => (j === i ? { ...x, size: Number(ev.target.value) } : x)))} /></label>
                    <label className="vm-field"><span>Price (USD)</span><input type="number" min={1} value={e.price / 100} onChange={(ev) => setEds(eds.map((x, j) => (j === i ? { ...x, price: Math.round(Number(ev.target.value) * 100) } : x)))} /></label>
                  </div>
                  <p className="vm-help">Copies are numbered 0001–{String(e.size).padStart(4, '0')}.</p>
                  {eds.length > 1 && <button type="button" className="vm-link-btn" onClick={() => setEds(eds.filter((_, j) => j !== i))}>Remove edition</button>}
                </fieldset>
              ))}
              {eds.length < 3 && (
                <button type="button" className="vm-button vm-button--secondary" onClick={() => setEds([...eds, { name: 'New edition', disc: '#c27a2c', disc2: '#141110', style: 'splatter', size: 100, price: 2400 }])}>
                  <span>Add an edition</span>
                </button>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="vm-form">
              <p className="vm-help">In the full product you upload your own artwork. This prototype offers generated designs.</p>
              <div className="vm-field"><span>Design</span>
                <div className="vm-motifs">
                  {MOTIFS.map((m) => (
                    <button key={m} type="button" className={`vm-motif${motif === m ? ' is-active' : ''}`} aria-pressed={motif === m} aria-label={`Design ${m}`} onClick={() => setMotif(m)}>
                      <Sleeve release={{ ...release, cover: { ...release.cover, motif: m } }} bare />
                    </button>
                  ))}
                </div>
              </div>
              <div className="vm-field"><span>Palette</span>
                <div className="vm-swatches">
                  {PALETTES.map((p, i) => (
                    <button key={i} type="button" className={`vm-swatch vm-swatch--pal${pal === i ? ' is-active' : ''}`} aria-label={`Palette ${i + 1}`} aria-pressed={pal === i}
                      style={{ background: `linear-gradient(90deg, ${p.bg} 0 50%, ${p.accent} 50% 100%)` }} onClick={() => setPal(i)} />
                  ))}
                </div>
              </div>
              <label className="vm-field"><span>Liner notes</span><textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
            </div>
          )}

          {step === 4 && (
            <div className="vm-form">
              <p className="vm-help">Each recording gets its own processing, chosen for that recording. <strong>Simulated:</strong> no audio is processed in this prototype.</p>
              <ol className="vm-prod-list">
                {STAGES.slice(0, S.audition + 1).map((s, i) => (
                  <li key={s} className={i <= prodStage ? 'is-done' : i === prodStage + 1 ? 'is-current' : ''}>
                    <span className="vm-prod-list__dot" />{s}{i === S.engApproved && i <= prodStage ? ' · VinylMode Engineering (simulated)' : ''}
                  </li>
                ))}
              </ol>
              {prodStage >= S.audition && <p className="vm-help">Engineering approved all {masters.length} recordings. Your audition is ready.</p>}
            </div>
          )}

          {step === 5 && (
            <div className="vm-form">
              <p className="vm-help">Thirty seconds per recording, chosen from the whole song. Both versions start and end at the same moment and play at matched loudness.</p>
              {masters.map((m, i) => (
                <div key={i} className="vm-approve">
                  <Audition music={release.music} track={i} section={['First chorus', 'Bridge into chorus', 'Final chorus', 'Instrumental climax'][i % 4]!} start={60 + i * 9} title={m.title || `Track ${i + 1}`} />
                  <label className="vm-check">
                    <input type="checkbox" checked={!!approved[i]} onChange={(e) => { const a = [...approved]; while (a.length < masters.length) a.push(false); a[i] = e.target.checked; setApproved(a); }} />
                    <span>I approve this VinylMode presentation of "{m.title || `Track ${i + 1}`}".</span>
                  </label>
                </div>
              ))}
            </div>
          )}

          {step === 6 && (
            <div className="vm-form">
              <label className="vm-field"><span>Release date</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
              <label className="vm-check"><input type="checkbox" checked={preorders} onChange={(e) => setPreorders(e.target.checked)} /><span>Open pre-orders now</span></label>
              <div className="vm-fp-note"><span className="vm-fp-mark">First Press</span><p>Collectors who buy within 24 hours of release, or are among the first 100 owners, receive a permanent First Press mark on their copy's sleeve.</p></div>
              <div className="vm-summary">
                <p><strong>Announcement</strong> · one message to collectors who own your records and haven't muted you (about 1,200, illustrative).</p>
                <p><strong>Editions</strong> · {eds.map((e) => `${e.name} (${e.size}, ${money(e.price)})`).join(' · ')}</p>
                <p><strong>Approvals</strong> · engineering ✓ · artist ✓ · release authorization follows from VinylMode production.</p>
              </div>
            </div>
          )}
        </div>

        <aside className="vm-wizard__preview" aria-label="Preview">
          <div className="vm-wizard__art">
            <div className="vm-hero__disc"><Vinyl release={release} variant={release.variants[0]!} /></div>
            {step === 3 ? <Sleeve release={release} /> : step === 1 ? <div className="vm-sleeve"><div className="vm-sleeve__art"><BackCover release={release} /></div></div> : <Sleeve release={release} />}
          </div>
          {release.variants.length > 1 && (
            <div className="vm-wizard__discs">{release.variants.map((v) => <div key={v.id} title={v.name}><Vinyl release={release} variant={v} /></div>)}</div>
          )}
          <p className="vm-help">{FORMAT_LABEL[format]} · {masters.length} {masters.length === 1 ? 'track' : 'tracks'} · {fmtDate(date)}</p>
        </aside>
      </div>

      <div className="vm-wizard__nav">
        <button type="button" className="vm-button vm-button--secondary" disabled={step === 0} onClick={() => setStep(step - 1)}><span>Back</span></button>
        {step < STEPS.length - 1 ? (
          <button type="button" className="vm-button vm-button--primary" disabled={!canNext} onClick={() => setStep(step + 1)}><span>Continue</span></button>
        ) : (
          <button type="button" className="vm-button vm-button--primary" onClick={() => setScheduled(true)}><span>Schedule release</span></button>
        )}
      </div>
    </div>
  );
}
