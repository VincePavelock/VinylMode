import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ArtistSocials } from '../models/identity';
import {
  artistById, DEMO_TODAY, INITIAL_COLLECTION, INITIAL_NOTIFICATIONS, USED_LISTINGS, releaseById, variantOf,
  type DemoCopy, type DemoNotification,
} from './data';

/**
 * Demonstration state. Lives only in this browser's localStorage under a demo key.
 * Nothing here touches Firebase, creates ownership, awards a real First Press or
 * records a reportable sale. "Reset demo" restores the starting state.
 */
const KEY = 'vinylmode-demo-v1';

export interface DemoPreOrder { id: string; releaseId: string; variantId: string; placedAt: string }
export interface DemoActivity { id: string; text: string; date: string }
/** One listening session of a record: simple, private to the fan, feeds wear by plays. */
export interface DemoListen { id: string; releaseId: string; copyId?: string; at: string }

interface DemoState {
  collection: DemoCopy[];
  notifications: DemoNotification[];
  mutes: string[];
  preOrders: DemoPreOrder[];
  soldListings: string[];
  activity: DemoActivity[];
  prefs: { inApp: boolean; email: boolean; push: boolean };
  /** Whether the fan has been asked once about email/push (at their first purchase). */
  consentAsked: boolean;
  history: DemoListen[];
  /** Artist-maintained social links (Artist demo edits these). */
  socials: Record<string, ArtistSocials>;
  /** Extra simulated sales per release/variant, so editions visibly sell through. */
  extraSold: Record<string, number>;
  /** Artist-demo state: production steps reached in the release wizard. */
  artistDraft: Record<string, unknown> | null;
  engineer: Record<string, string>;
}

const initial = (): DemoState => ({
  collection: INITIAL_COLLECTION,
  notifications: INITIAL_NOTIFICATIONS,
  mutes: [],
  preOrders: [],
  soldListings: [],
  activity: [],
  prefs: { inApp: true, email: false, push: false },
  consentAsked: false,
  history: [],
  socials: {},
  extraSold: {},
  artistDraft: null,
  engineer: {},
});

/** Demo distinct-owner count for First Press: catalogue figure plus this session's simulated buys. */
export function firstPressOwners(extraSold: Record<string, number>, releaseId: string) {
  const base = releaseById(releaseId).firstPress.distinctOwners;
  return base + Object.entries(extraSold).filter(([k]) => k.startsWith(releaseId + '/')).reduce((a, [, n]) => a + n, 0);
}

function load(): DemoState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initial(), ...(JSON.parse(raw) as Partial<DemoState>) };
  } catch {
    /* private mode or corrupt state: start fresh */
  }
  return initial();
}

export interface PurchaseResult {
  copy: DemoCopy;
  firstPress: boolean;
}

interface DemoApi extends DemoState {
  buyNew(releaseId: string, variantId: string): PurchaseResult;
  buyUsed(listingId: string): PurchaseResult;
  preOrder(releaseId: string, variantId: string): void;
  unseal(copyId: string): void;
  recordPlay(copyId: string): void;
  toggleMute(artistId: string): void;
  markRead(id?: string): void;
  setPref(key: keyof DemoState['prefs'], value: boolean): void;
  setConsentAsked(): void;
  logListen(releaseId: string, copyId?: string): void;
  setSocials(artistId: string, socials: ArtistSocials): void;
  setEngineer(key: string, value: string): void;
  setArtistDraft(d: Record<string, unknown> | null): void;
  soldFor(releaseId: string, variantId: string): number;
  reset(): void;
}

const Ctx = createContext<DemoApi | null>(null);

export function DemoStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(load);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
  }, [state]);

  const soldFor = useCallback(
    (releaseId: string, variantId: string) => {
      const v = variantOf(releaseById(releaseId), variantId);
      return Math.min(v.editionSize, v.sold + (state.extraSold[`${releaseId}/${variantId}`] ?? 0));
    },
    [state.extraSold],
  );

  const api = useMemo<DemoApi>(() => {
    const log = (s: DemoState, text: string): DemoActivity[] =>
      [{ id: `a${Date.now()}`, text, date: DEMO_TODAY }, ...s.activity].slice(0, 30);

    return {
      ...state,
      soldFor,
      buyNew(releaseId, variantId) {
        const r = releaseById(releaseId);
        const v = variantOf(r, variantId);
        const k = `${releaseId}/${variantId}`;
        const serial = v.sold + (state.extraSold[k] ?? 0) + 1;
        // Demo First Press rule (mirrors the policy, simulated): while fewer than 100 distinct owners.
        const owners = firstPressOwners(state.extraSold, releaseId);
        const fp = r.firstPress.open && owners < 100;
        const copy: DemoCopy = {
          id: `c${Date.now()}`, releaseId, variantId, serial, sealed: true, playCount: 0, acquiredAt: DEMO_TODAY,
          firstPress: fp ? { reason: 'first_100_owners', qualifiedAt: DEMO_TODAY, sequence: owners + 1 } : undefined,
          provenance: [{ owner: 'You', date: DEMO_TODAY, type: 'purchase' }],
        };
        setState((s) => ({
          ...s,
          collection: [copy, ...s.collection],
          extraSold: { ...s.extraSold, [k]: (s.extraSold[k] ?? 0) + 1 },
          activity: log(s, `Bought ${r.title} (${v.name}) No. ${serial} — simulated`),
        }));
        return { copy, firstPress: fp };
      },
      buyUsed(listingId) {
        const l = USED_LISTINGS.find((x) => x.id === listingId)!;
        const r = releaseById(l.releaseId);
        const copy: DemoCopy = {
          id: `c${Date.now()}`, releaseId: l.releaseId, variantId: l.variantId, serial: l.serial, sealed: false,
          playCount: l.playCount, acquiredAt: DEMO_TODAY,
          // A First Press mark travels with the copy on resale; resale never creates one.
          firstPress: l.firstPress ? { reason: 'first_24_hours', qualifiedAt: r.releaseDate, sequence: Math.max(1, l.serial % 100) } : undefined,
          provenance: [
            { owner: l.seller, date: r.releaseDate, type: 'purchase' },
            { owner: 'You', date: DEMO_TODAY, type: 'resale' },
          ],
        };
        setState((s) => ({
          ...s,
          collection: [copy, ...s.collection],
          soldListings: [...s.soldListings, listingId],
          activity: log(s, `Bought used ${r.title} No. ${l.serial} — simulated`),
        }));
        return { copy, firstPress: false };
      },
      preOrder(releaseId, variantId) {
        const r = releaseById(releaseId);
        setState((s) => ({
          ...s,
          preOrders: [...s.preOrders, { id: `p${Date.now()}`, releaseId, variantId, placedAt: DEMO_TODAY }],
          activity: log(s, `Pre-ordered ${r.title} — simulated`),
        }));
      },
      unseal(copyId) {
        setState((s) => ({ ...s, collection: s.collection.map((c) => (c.id === copyId ? { ...c, sealed: false } : c)) }));
      },
      recordPlay(copyId) {
        setState((s) => ({
          ...s,
          collection: s.collection.map((c) => (c.id === copyId ? { ...c, sealed: false, playCount: c.playCount + 1 } : c)),
        }));
      },
      toggleMute(artistId) {
        setState((s) => ({ ...s, mutes: s.mutes.includes(artistId) ? s.mutes.filter((m) => m !== artistId) : [...s.mutes, artistId] }));
      },
      markRead(id) {
        setState((s) => ({ ...s, notifications: s.notifications.map((n) => (!id || n.id === id ? { ...n, read: true } : n)) }));
      },
      setPref(key, value) {
        setState((s) => ({ ...s, prefs: { ...s.prefs, [key]: value } }));
      },
      setConsentAsked() {
        setState((s) => ({ ...s, consentAsked: true }));
      },
      logListen(releaseId, copyId) {
        setState((s) => ({
          ...s,
          history: [{ id: `l${Date.now()}`, releaseId, copyId, at: new Date().toISOString() }, ...s.history].slice(0, 50),
        }));
      },
      setSocials(artistId, socials) {
        setState((s) => ({ ...s, socials: { ...s.socials, [artistId]: socials } }));
      },
      setEngineer(key, value) {
        setState((s) => ({ ...s, engineer: { ...s.engineer, [key]: value } }));
      },
      setArtistDraft(d) {
        setState((s) => ({ ...s, artistDraft: d }));
      },
      reset() {
        setState(initial());
      },
    };
  }, [state, soldFor]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useDemo() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useDemo outside DemoStoreProvider');
  return v;
}

/** Artists the demo collector owns at least one record by (the ownership connection). */
export function useCollectedArtists() {
  const { collection } = useDemo();
  return useMemo(() => {
    const m = new Map<string, number>();
    for (const c of collection) {
      const a = releaseById(c.releaseId).artistId;
      m.set(a, (m.get(a) ?? 0) + 1);
    }
    return m;
  }, [collection]);
}

/** An artist's social links: the artist's own edits in this session, else the demo defaults. */
export function useArtistSocials(artistId: string): ArtistSocials {
  const { socials } = useDemo();
  return socials[artistId] ?? artistById(artistId).socials;
}
