import { useMemo, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { Disc, materialSwatch } from '../../components/Disc';
import { recommendEdition } from '../../models/catalogIntelligence';
import {
  DEFAULT_PRYSM,
  DISC_RPMS,
  DISC_SIZES,
  MATERIAL_LABEL,
  RPM_LABEL,
  defaultRpm,
  defaultSize,
  type DiscAppearance,
  type DiscFinish,
  type DiscMaterial,
  type DiscMaterialKind,
  type PrysmCalibration,
} from '../../models/edition';
import { gates, useShowcase } from '../state';
import { Locked, Page, Pill, useDemoArtwork } from '../ui';

export function Edition() {
  const sc = useShowcase();
  const { state } = sc;
  const g = gates(state);
  const navigate = useNavigate();
  const pack = state.pack;
  const art = useDemoArtwork();
  const demo = pack?.demonstration;
  const source = pack?.catalog.find((r) => r.id === demo?.basedOnReleaseId);
  const authentic = recommendEdition(source);
  const format = demo?.format ?? 'single';
  const recommended: DiscAppearance | undefined = authentic && {
    ...authentic.appearance,
    size: defaultSize(format),
    rpm: defaultRpm(format),
  };
  const [studio, setStudio] = useState(!authentic || state.edition?.origin === 'artist_designed');

  if (!g.artistOk) return <Page eyebrow="Step 6 · Artist" title="Your edition"><Locked>Approve your audition in step 5 first.</Locked></Page>;

  const label = { imageUrl: art, title: demo?.releaseTitle, subtitle: pack?.artist.name };
  const confirmed = state.edition;

  return (
    <Page
      eyebrow="Step 6 · Artist · Edition"
      title="How your record looks"
      lede={authentic ? <>Your original <em>{source?.title}</em> was pressed as <strong>{authentic.name}</strong>. We recommend carrying that identity into this {format}.</> : 'Design the digital record your fans will own.'}
    >
      {confirmed && (
        <p className="v3-confirmed">
          <Pill tone="good">Confirmed</Pill> {confirmed.name} · {confirmed.appearance.size}″ · {RPM_LABEL[confirmed.appearance.rpm]} RPM · {MATERIAL_LABEL[confirmed.appearance.material.kind]}
          {g.authorized ? null : <span className="v3-muted"> · awaiting release authorization by engineering</span>}
        </p>
      )}

      {authentic && recommended && (
        <section className={`v3-card v3-edition-rec${!studio ? ' is-open' : ''}`}>
          <div className="v3-edition-rec__disc"><Disc appearance={recommended} label={label} spinning title={`${authentic.name}, ${recommended.size}-inch`} /></div>
          <div>
            <Pill tone="ruby">Recommended · authentic edition</Pill>
            <h2>{authentic.name}</h2>
            <p className="v3-muted">{recommended.size}-inch · {RPM_LABEL[recommended.rpm]} RPM · {MATERIAL_LABEL[recommended.material.kind]}{authentic.notes ? ` · ${authentic.notes}` : ''}</p>
            <div className="v3-actions">
              <button type="button" className="v3-btn v3-btn--primary" onClick={() => sc.confirmEdition('authentic_physical', `${authentic.name} · ${recommended.size}-inch demonstration ${format}`, recommended)}>
                Confirm {authentic.name}
              </button>
              {!studio && <button type="button" className="v3-btn" onClick={() => setStudio(true)}>Explore a PRYSM alternative</button>}
            </div>
          </div>
        </section>
      )}

      {studio && (
        <EditionStudio
          format={format}
          seed={state.studioDraft ?? suggestion(recommended, format)}
          label={label}
          onDraft={sc.setStudioDraft}
          onSave={(name, a) => sc.confirmEdition('artist_designed', name, a)}
          defaultName={`${demo?.releaseTitle ?? 'Edition'} · PRYSM`}
        />
      )}

      {confirmed && (
        <div className="v3-actions">
          <button type="button" className="v3-btn v3-btn--primary" onClick={() => navigate(g.authorized ? '/fan' : '/artist/status')}>
            {g.authorized ? 'See it in the store' : 'Done'}
          </button>
        </div>
      )}
    </Page>
  );
}

/** A PRYSM suggestion that takes its dominant colour from the authentic edition. */
function suggestion(rec: DiscAppearance | undefined, format: 'single' | 'ep' | 'album'): DiscAppearance {
  const dominant = rec ? materialSwatch(rec.material) : DEFAULT_PRYSM.dominant;
  return { size: rec?.size ?? defaultSize(format), rpm: rec?.rpm ?? defaultRpm(format), material: { kind: 'prysm', prysm: { ...DEFAULT_PRYSM, dominant } } };
}

const KINDS: DiscMaterialKind[] = ['prysm', 'solid', 'translucent', 'marble', 'splatter', 'split'];
const FINISHES: DiscFinish[] = ['gloss', 'satin', 'matte'];

function convert(m: DiscMaterial, kind: DiscMaterialKind): DiscMaterial {
  const c = materialSwatch(m);
  const second = 'second' in m ? m.second : '#f2ede4';
  const finish: DiscFinish = m.kind === 'prysm' ? m.prysm.finish : m.finish;
  switch (kind) {
    case 'prysm': return { kind, prysm: { ...DEFAULT_PRYSM, dominant: c, finish } };
    case 'solid': return { kind, color: c, finish };
    case 'translucent': return { kind, color: c, translucency: 0.5, finish };
    default: return { kind, color: c, second, finish };
  }
}

export function EditionStudio({ format, seed, label, onDraft, onSave, defaultName }: {
  format: 'single' | 'ep' | 'album';
  seed: DiscAppearance;
  label: { imageUrl?: string; title?: string; subtitle?: string };
  onDraft: (a: DiscAppearance) => void;
  onSave: (name: string, a: DiscAppearance) => void;
  defaultName: string;
}) {
  const [a, setA] = useState<DiscAppearance>(seed);
  const [name, setName] = useState(defaultName);
  const [spin, setSpin] = useState(true);
  const update = (next: DiscAppearance) => {
    setA(next);
    onDraft(next);
  };
  const m = a.material;
  const setMat = (mat: DiscMaterial) => update({ ...a, material: mat });
  const p = m.kind === 'prysm' ? m.prysm : null;
  const setP = (patch: Partial<PrysmCalibration>) => p && setMat({ kind: 'prysm', prysm: { ...p, ...patch } });
  const finish = p ? p.finish : (m as Exclude<DiscMaterial, { kind: 'prysm' }>).finish;
  const setFinish = (f: DiscFinish) => (p ? setP({ finish: f }) : setMat({ ...(m as Exclude<DiscMaterial, { kind: 'prysm' }>), finish: f }));

  const preview = useMemo(() => a, [a]);

  return (
    <section className="v3-studio" aria-label="Edition Studio">
      <div className="v3-studio__stage">
        <div className="v3-studio__platter" style={{ '--disc-hole-bg': '#1b181d' } as CSSProperties}>
          <Disc appearance={preview} label={label} spinning={spin} trueScale title="Edition preview" />
        </div>
        <div className="v3-row v3-studio__under">
          <button type="button" className="v3-chip" aria-pressed={spin} onClick={() => setSpin(!spin)}>{spin ? 'Pause rotation' : 'Rotate'}</button>
          <span className="v3-fine">Rotation is visual. Audio always plays at its true pitch and tempo.</span>
        </div>
      </div>

      <div className="v3-studio__controls">
        <h2>Edition Studio</h2>
        <fieldset>
          <legend>Material</legend>
          <div className="v3-seg">
            {KINDS.map((k) => (
              <button key={k} type="button" aria-pressed={m.kind === k} onClick={() => setMat(convert(m, k))}>{MATERIAL_LABEL[k]}</button>
            ))}
          </div>
        </fieldset>

        {p ? (
          <fieldset className="v3-sliders">
            <legend>PRYSM calibration</legend>
            <Color label="Dominant colour" value={p.dominant} onChange={(v) => setP({ dominant: v })} />
            <Slider label="Spectral bias" min={-1} max={1} step={0.01} value={p.spectralBias} onChange={(v) => setP({ spectralBias: v })} text={p.spectralBias < -0.15 ? 'Cool' : p.spectralBias > 0.15 ? 'Warm' : 'Balanced'} />
            <Slider label="Saturation" min={0} max={1} step={0.01} value={p.saturation} onChange={(v) => setP({ saturation: v })} text={`${Math.round(p.saturation * 100)}%`} />
            <Slider label="Translucency" min={0} max={1} step={0.01} value={p.translucency} onChange={(v) => setP({ translucency: v })} text={`${Math.round(p.translucency * 100)}%`} />
          </fieldset>
        ) : (
          <fieldset className="v3-sliders">
            <legend>Colour</legend>
            <Color label={m.kind === 'split' ? 'First half' : 'Colour'} value={materialSwatch(m)} onChange={(v) => setMat({ ...(m as Exclude<DiscMaterial, { kind: 'prysm' }>), color: v })} />
            {'second' in m && <Color label={m.kind === 'split' ? 'Second half' : m.kind === 'marble' ? 'Swirl' : 'Splatter'} value={m.second} onChange={(v) => setMat({ ...m, second: v })} />}
            {m.kind === 'translucent' && <Slider label="Translucency" min={0} max={1} step={0.01} value={m.translucency} onChange={(v) => setMat({ ...m, translucency: v })} text={`${Math.round(m.translucency * 100)}%`} />}
          </fieldset>
        )}

        <fieldset>
          <legend>Finish</legend>
          <div className="v3-seg">
            {FINISHES.map((f) => <button key={f} type="button" aria-pressed={finish === f} onClick={() => setFinish(f)}>{f[0]!.toUpperCase() + f.slice(1)}</button>)}
          </div>
        </fieldset>

        <fieldset>
          <legend>Size</legend>
          <div className="v3-seg">
            {DISC_SIZES.map((s) => <button key={s} type="button" aria-pressed={a.size === s} onClick={() => update({ ...a, size: s })}>{s}″{s === defaultSize(format) ? ' · default' : ''}</button>)}
          </div>
          {a.size === 7 && (
            <label className="v3-inline"><input type="checkbox" checked={!!a.largeHole} onChange={(e) => update({ ...a, largeHole: e.target.checked })} /> Large centre hole</label>
          )}
        </fieldset>

        <fieldset>
          <legend>Speed</legend>
          <div className="v3-seg">
            {DISC_RPMS.map((r) => <button key={r} type="button" aria-pressed={a.rpm === r} onClick={() => update({ ...a, rpm: r })}>{RPM_LABEL[r]}{r === defaultRpm(format) ? ' · default' : ''}</button>)}
          </div>
        </fieldset>

        <label className="v3-field">
          <span>Edition name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="v3-actions">
          <button type="button" className="v3-btn v3-btn--primary" disabled={!name.trim()} onClick={() => onSave(name.trim(), a)}>Make this my edition</button>
        </div>
        <p className="v3-fine">Suggestions never replace an edition you've approved. Only what you confirm reaches fans.</p>
      </div>
    </section>
  );
}

function Slider({ label, min, max, step, value, onChange, text }: { label: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void; text: string }) {
  return (
    <label className="v3-slider">
      <span>{label}<output>{text}</output></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

function Color({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="v3-color">
      <span>{label}</span>
      <input type="color" value={value.length === 7 ? value : '#888888'} onChange={(e) => onChange(e.target.value)} />
      <code>{value}</code>
    </label>
  );
}
