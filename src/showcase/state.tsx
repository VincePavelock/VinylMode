/**
 * Showcase workflow state. Metadata lives in localStorage; audio and artwork live in
 * IndexedDB (lib/blobStore). Everything stays in this browser on this Mac.
 * Demonstration copies are never sales: reportable is always false.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { EngineConnectivity, EngineJobState, EngineMasterDescriptor, EngineRenderManifest } from '../models/engine';
import type { DiscAppearance, EditionOrigin } from '../models/edition';
import type { RightsAttestation } from '../models/catalogIntelligence';
import type { ArtistPack } from './lib/artistPack';
import { clearBlobs, forgetUrl, putBlob } from './lib/blobStore';
import { sha256 } from './lib/inspect';

const KEY = 'vinylmode-showcase-v3';

export type RightKey = keyof Omit<RightsAttestation, 'attestedBy' | 'attestedOn'>;

export interface AuditEntry {
  at: string;
  actor: 'Artist' | 'Engineering' | 'Fan' | 'System';
  action: string;
  detail?: string;
}

export interface ShowcaseState {
  pack?: ArtistPack;
  rights: Partial<Record<RightKey, boolean>>;
  rightsConfirmedAt?: string;
  master?: { descriptor: EngineMasterDescriptor; storedAt: string; source: 'pack' | 'selected' };
  engine: { connectivity?: EngineConnectivity; jobId?: string; state?: EngineJobState; message?: string; submittedAt?: string };
  render?: { manifest: EngineRenderManifest; connectivity: EngineConnectivity; receivedAt: string; renderSha: string; shaMatches: boolean; presentationHash: string };
  engineering?: { decision: 'approved' | 'rejected'; checklist: string[]; notes: string; at: string; presentationHash: string };
  artist?: { decision: 'approved' | 'changes_requested'; notes: string; at: string; presentationHash: string };
  studioDraft?: DiscAppearance;
  edition?: { origin: Exclude<EditionOrigin, 'suggestion'>; name: string; appearance: DiscAppearance; confirmedAt: string };
  authorization?: { at: string; presentationHash: string };
  fan?: { name: string; authorizedAt: string };
  copy?: { serial: number; acquiredAt: string; editionName: string; reportable: false; environment: 'demonstration' };
  plays: number;
  audit: AuditEntry[];
}

const EMPTY: ShowcaseState = { rights: {}, engine: {}, plays: 0, audit: [] };

function load(): ShowcaseState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as ShowcaseState) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

const now = () => new Date().toISOString();

export async function presentationHashOf(m: EngineRenderManifest, renderSha: string) {
  const canonical = JSON.stringify({
    masterSha256: m.masterSha256,
    renderSha256: renderSha,
    engineVersion: m.engineVersion,
    profileHandle: m.profileHandle,
    formatProfileHandle: m.formatProfileHandle ?? null,
    audition: { start: m.audition.startSec, duration: m.audition.durationSec },
  });
  return sha256(new Blob([canonical]));
}

function useShowcaseValue() {
  const [state, setState] = useState<ShowcaseState>(load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or unavailable: keep working in memory */
    }
  }, [state]);

  const log = useCallback((actor: AuditEntry['actor'], action: string, detail?: string) => {
    setState((s) => ({ ...s, audit: [{ at: now(), actor, action, detail }, ...s.audit].slice(0, 200) }));
  }, []);

  const actions = useMemo(
    () => ({
      setPack(pack: ArtistPack) {
        setState((s) => ({ ...EMPTY, audit: s.audit, pack, rights: {} }));
        log('System', 'Artist recognised', `${pack.artist.name}: ${pack.catalog.length} releases, ${pack.recordings.length} recordings from the artist-supplied pack`);
      },
      confirmRights(rights: Partial<Record<RightKey, boolean>>) {
        setState((s) => ({ ...s, rights, rightsConfirmedAt: now() }));
        log('Artist', 'Confirmed identity and rights');
      },
      async setMaster(file: Blob, descriptor: EngineMasterDescriptor, source: 'pack' | 'selected') {
        await putBlob('master', file);
        forgetUrl('master');
        setState((s) => ({
          ...s,
          master: { descriptor, storedAt: now(), source },
          engine: {},
          render: undefined,
          engineering: undefined,
          artist: undefined,
          authorization: undefined,
          copy: undefined,
        }));
        log('Artist', 'Original master supplied', `${descriptor.fileName} · SHA-256 ${descriptor.sha256.slice(0, 12)}…`);
      },
      setEngine(engine: ShowcaseState['engine']) {
        setState((s) => ({ ...s, engine: { ...s.engine, ...engine } }));
      },
      async receiveRender(manifest: EngineRenderManifest, audio: Blob, connectivity: EngineConnectivity) {
        const renderSha = await sha256(audio);
        const presentationHash = await presentationHashOf(manifest, renderSha);
        await putBlob('render', audio);
        forgetUrl('render');
        setState((s) => ({
          ...s,
          render: { manifest, connectivity, receivedAt: now(), renderSha, shaMatches: renderSha === manifest.render.sha256.toLowerCase(), presentationHash },
          engine: { ...s.engine, connectivity, state: 'succeeded' },
          engineering: undefined,
          artist: undefined,
          authorization: undefined,
          copy: undefined,
        }));
        log('Engineering', connectivity === 'live' ? 'Render received from live engine' : 'Render imported by manual transfer', `Engine ${manifest.engineVersion} · presentation ${presentationHash.slice(0, 12)}…`);
      },
      engineeringDecision(decision: 'approved' | 'rejected', checklist: string[], notes: string) {
        setState((s) => (s.render ? { ...s, engineering: { decision, checklist, notes, at: now(), presentationHash: s.render.presentationHash }, artist: decision === 'approved' ? s.artist : undefined } : s));
        log('Engineering', decision === 'approved' ? 'Engineering approval' : 'Engineering rejection', notes || undefined);
      },
      artistDecision(decision: 'approved' | 'changes_requested', notes: string) {
        setState((s) => (s.render ? { ...s, artist: { decision, notes, at: now(), presentationHash: s.render.presentationHash } } : s));
        log('Artist', decision === 'approved' ? 'Artist approval of the audition' : 'Artist requested changes', notes || undefined);
      },
      setStudioDraft(d: DiscAppearance | undefined) {
        setState((s) => ({ ...s, studioDraft: d }));
      },
      confirmEdition(origin: 'authentic_physical' | 'artist_designed', name: string, appearance: DiscAppearance) {
        setState((s) => ({ ...s, edition: { origin, name, appearance, confirmedAt: now() }, authorization: undefined }));
        log('Artist', origin === 'authentic_physical' ? 'Confirmed authentic edition' : 'Confirmed artist-designed edition', name);
      },
      authorize() {
        setState((s) => (s.render ? { ...s, authorization: { at: now(), presentationHash: s.render.presentationHash } } : s));
        log('Engineering', 'Release authorized for the private demonstration');
      },
      authorizeFan(name: string) {
        setState((s) => ({ ...s, fan: { name, authorizedAt: now() } }));
        log('Fan', 'Authorized listener signed in', name);
      },
      acquire(editionName: string) {
        setState((s) => (s.copy ? s : { ...s, copy: { serial: 1, acquiredAt: now(), editionName, reportable: false, environment: 'demonstration' } }));
        log('Fan', 'Demonstration copy acquired', 'No. 0001 · not a sale · not reportable');
      },
      recordPlay() {
        setState((s) => ({ ...s, plays: s.plays + 1 }));
      },
      async reset(keepPack: boolean) {
        if (!keepPack) await clearBlobs();
        ['master', 'render'].forEach(forgetUrl);
        setState((s) => (keepPack && s.pack ? { ...EMPTY, pack: s.pack } : EMPTY));
      },
    }),
    [log],
  );

  return { state, ...actions };
}

type Showcase = ReturnType<typeof useShowcaseValue>;
const Ctx = createContext<Showcase | null>(null);

export function ShowcaseProvider({ children }: { children: ReactNode }) {
  const value = useShowcaseValue();
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useShowcase(): Showcase {
  const v = useContext(Ctx);
  if (!v) throw new Error('useShowcase outside ShowcaseProvider');
  return v;
}

/** Derived gates. Approvals count only when bound to the current presentation. */
export function gates(s: ShowcaseState) {
  const hash = s.render?.presentationHash;
  const rightsOk = !!s.pack && (['identityVerified', 'recordingAuthority', 'artworkRights', 'distributionRights'] as RightKey[]).every((k) => s.rights[k]);
  const engOk = !!hash && s.engineering?.decision === 'approved' && s.engineering.presentationHash === hash;
  const artistOk = engOk && s.artist?.decision === 'approved' && s.artist.presentationHash === hash;
  const authorized = artistOk && !!s.edition && s.authorization?.presentationHash === hash;
  return {
    recognised: !!s.pack,
    uploaded: !!s.master,
    rightsOk,
    masterOk: rightsOk && !!s.master,
    rendered: !!s.render,
    engOk,
    artistOk,
    editionOk: !!s.edition,
    authorized,
    acquired: authorized && !!s.copy,
  };
}

export type Gates = ReturnType<typeof gates>;
