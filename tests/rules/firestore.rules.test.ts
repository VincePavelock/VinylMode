import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

/**
 * Firestore rules tests against the local emulator (project "demo-vinylmode" —
 * cannot reach live services). Fixtures exist only inside the emulator for the
 * duration of the test; nothing here is production data.
 */
let env: RulesTestEnvironment;

const FAN = { uid: 'fan-1' };
const ARTIST = { uid: 'artist-user-1', claims: { artist: true, artistIds: ['artist-a'] } };
const OTHER_ARTIST = { uid: 'artist-user-2', claims: { artist: true, artistIds: ['artist-b'] } };
const QC = { uid: 'eng-qc', claims: { engineeringRole: 'qc_reviewer' } };
const ENGINEER = { uid: 'eng-1', claims: { engineeringRole: 'engineer' } };
const ADMIN = { uid: 'admin-1', claims: { admin: true } };

const db = (who?: { uid: string; claims?: Record<string, unknown> }) =>
  who ? env.authenticatedContext(who.uid, who.claims ?? {}).firestore() : env.unauthenticatedContext().firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-vinylmode',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});
afterAll(async () => env?.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'releases/draft-a'), { artistId: 'artist-a', status: 'draft' });
    await setDoc(doc(d, 'releases/pub-a'), { artistId: 'artist-a', status: 'published' });
    await setDoc(doc(d, 'productions/p-a'), { artistId: 'artist-a', stage: 'processed', status: 'in_progress' });
    await setDoc(doc(d, 'engineeringReviews/r-a'), { productionId: 'p-a', decision: 'approved' });
    await setDoc(doc(d, 'qcReports/q-a'), { productionId: 'p-a', result: 'pass' });
    await setDoc(doc(d, 'processingProfiles/pp-a'), { productionId: 'p-a' });
    await setDoc(doc(d, 'artistApprovals/aa-a'), { artistId: 'artist-a', decision: 'approved' });
    await setDoc(doc(d, 'copies/c-1'), { ownerId: FAN.uid, releaseId: 'pub-a' });
    await setDoc(doc(d, 'listeningEvents/le-1'), { userId: FAN.uid, artistId: 'artist-a' });
    await setDoc(doc(d, 'artistAnalytics/artist-a/periods/2027-07'), { artistId: 'artist-a' });
    await setDoc(doc(d, 'artistConnections/fan-1_artist-a'), { userId: FAN.uid, artistId: 'artist-a', recordsOwned: 1, eligible: true });
    await setDoc(doc(d, 'users/fan-1/notifications/n-1'), { type: 'artist_new_release', artistId: 'artist-a', releaseId: 'pub-a' });
  });
});

describe('role self-elevation is impossible', () => {
  it('a user may create their own profile only as a fan', async () => {
    await assertSucceeds(setDoc(doc(db(FAN), 'users/fan-1'), { displayName: 'A', email: 'a@x.test', role: 'fan' }));
    for (const role of ['artist', 'engineer', 'admin']) {
      await env.clearFirestore();
      await assertFails(setDoc(doc(db(FAN), 'users/fan-1'), { displayName: 'A', email: 'a@x.test', role }));
    }
  });

  it('a user cannot change their role afterwards', async () => {
    await assertSucceeds(setDoc(doc(db(FAN), 'users/fan-1'), { displayName: 'A', email: 'a@x.test', role: 'fan' }));
    await assertFails(updateDoc(doc(db(FAN), 'users/fan-1'), { role: 'engineer' }));
    await assertSucceeds(updateDoc(doc(db(FAN), 'users/fan-1'), { displayName: 'B' }));
  });

  it('nobody can write staff records from a client', async () => {
    await assertFails(setDoc(doc(db(FAN), 'staff/fan-1'), { engineeringRole: 'production_manager', active: true }));
    await assertFails(setDoc(doc(db(ADMIN), 'staff/x'), { engineeringRole: 'engineer' }));
  });
});

describe('engineering data is private', () => {
  for (const path of ['engineeringReviews/r-a', 'qcReports/q-a', 'processingProfiles/pp-a']) {
    it(`${path}: fans and artists denied, engineers allowed`, async () => {
      await assertFails(getDoc(doc(db(), path)));
      await assertFails(getDoc(doc(db(FAN), path)));
      await assertFails(getDoc(doc(db(ARTIST), path)));
      await assertSucceeds(getDoc(doc(db(QC), path)));
      await assertSucceeds(getDoc(doc(db(ENGINEER), path)));
    });
  }

  it('a bogus engineering role claim grants nothing', async () => {
    const fake = { uid: 'x', claims: { engineeringRole: 'super_engineer' } };
    await assertFails(getDoc(doc(db(fake), 'qcReports/q-a')));
  });
});

describe('approvals are server-authoritative', () => {
  it('no client — not even an engineer or admin — can record approvals or authorizations', async () => {
    for (const who of [ARTIST, ENGINEER, ADMIN]) {
      await assertFails(setDoc(doc(db(who), 'engineeringReviews/new'), { productionId: 'p-a', decision: 'approved' }));
      await assertFails(setDoc(doc(db(who), 'artistApprovals/new'), { artistId: 'artist-a', decision: 'approved' }));
      await assertFails(setDoc(doc(db(who), 'releaseAuthorizations/new'), { artistId: 'artist-a', decision: 'authorized' }));
      await assertFails(updateDoc(doc(db(who), 'productions/p-a'), { stage: 'scheduled_or_published' }));
    }
  });

  it('artists see their own production summary and approvals, not others\'', async () => {
    await assertSucceeds(getDoc(doc(db(ARTIST), 'productions/p-a')));
    await assertSucceeds(getDoc(doc(db(ARTIST), 'artistApprovals/aa-a')));
    await assertFails(getDoc(doc(db(OTHER_ARTIST), 'productions/p-a')));
  });
});

describe('catalogue visibility', () => {
  it('published releases are public; drafts are not', async () => {
    await assertSucceeds(getDoc(doc(db(), 'releases/pub-a')));
    await assertFails(getDoc(doc(db(FAN), 'releases/draft-a')));
    await assertSucceeds(getDoc(doc(db(ARTIST), 'releases/draft-a')));
    await assertFails(getDoc(doc(db(OTHER_ARTIST), 'releases/draft-a')));
    await assertFails(setDoc(doc(db(ARTIST), 'releases/new'), { artistId: 'artist-a', status: 'published' }));
  });
});

describe('ownership and analytics', () => {
  it('copies: owner can read; nobody can write', async () => {
    await assertSucceeds(getDoc(doc(db(FAN), 'copies/c-1')));
    await assertFails(getDoc(doc(db({ uid: 'fan-2' }), 'copies/c-1')));
    await assertFails(setDoc(doc(db(FAN), 'copies/c-2'), { ownerId: FAN.uid, releaseId: 'pub-a', serialNumber: 1 }));
  });

  it('raw listening events are not readable by fans or artists', async () => {
    await assertFails(getDoc(doc(db(FAN), 'listeningEvents/le-1')));
    await assertFails(getDoc(doc(db(ARTIST), 'listeningEvents/le-1')));
    await assertFails(setDoc(doc(db(FAN), 'listeningEvents/le-2'), { userId: FAN.uid }));
  });

  it('artists read only their own aggregate analytics', async () => {
    await assertSucceeds(getDoc(doc(db(ARTIST), 'artistAnalytics/artist-a/periods/2027-07')));
    await assertFails(getDoc(doc(db(OTHER_ARTIST), 'artistAnalytics/artist-a/periods/2027-07')));
    await assertFails(setDoc(doc(db(ARTIST), 'artistAnalytics/artist-a/periods/2027-08'), { artistId: 'artist-a' }));
  });
});

describe('First Press and ownership-based notifications', () => {
  it('no client can award First Press', async () => {
    await assertFails(updateDoc(doc(db(FAN), 'copies/c-1'), { firstPress: { ownerOrdinal: 1 } }));
    await assertFails(updateDoc(doc(db(ADMIN), 'copies/c-1'), { firstPress: { ownerOrdinal: 1 } }));
  });

  it('a fan can mute and unmute an artist for themselves only', async () => {
    await assertSucceeds(setDoc(doc(db(FAN), 'users/fan-1/artistMutes/artist-a'), { createdAt: new Date() }));
    await assertSucceeds(deleteDoc(doc(db(FAN), 'users/fan-1/artistMutes/artist-a')));
    await assertFails(setDoc(doc(db({ uid: 'fan-2' }), 'users/fan-1/artistMutes/artist-a'), { createdAt: new Date() }));
  });

  it('notifications: server-created, owner may only mark read, artists cannot see them', async () => {
    await assertFails(setDoc(doc(db(FAN), 'users/fan-1/notifications/n-2'), { type: 'artist_new_release' }));
    await assertSucceeds(updateDoc(doc(db(FAN), 'users/fan-1/notifications/n-1'), { readAt: new Date() }));
    await assertFails(updateDoc(doc(db(FAN), 'users/fan-1/notifications/n-1'), { releaseId: 'other' }));
    await assertFails(getDoc(doc(db(ARTIST), 'users/fan-1/notifications/n-1')));
  });
});

describe('ownership-based connections and communication consent', () => {
  it('connections: the fan reads their own; artists and other fans cannot; nobody writes', async () => {
    await assertSucceeds(getDoc(doc(db(FAN), 'artistConnections/fan-1_artist-a')));
    await assertFails(getDoc(doc(db(ARTIST), 'artistConnections/fan-1_artist-a')));
    await assertFails(getDoc(doc(db({ uid: 'fan-2' }), 'artistConnections/fan-1_artist-a')));
    await assertFails(setDoc(doc(db(FAN), 'artistConnections/fan-1_artist-b'), { userId: FAN.uid, artistId: 'artist-b', eligible: true }));
  });

  it('push/email cannot be enabled without recorded consent', async () => {
    const ref = doc(db(FAN), 'users/fan-1/settings/communication');
    await assertFails(setDoc(ref, { artistReleaseNotifications: true, push: { enabled: true }, email: { enabled: false } }));
    await assertSucceeds(setDoc(ref, { artistReleaseNotifications: true, push: { enabled: true, consentedAt: new Date() }, email: { enabled: false } }));
    await assertFails(getDoc(doc(db(ARTIST), 'users/fan-1/settings/communication')));
  });

  it('First Press purchaser sequences are not client-accessible', async () => {
    await assertFails(setDoc(doc(db(FAN), 'releasePurchasers/pub-a_fan-1'), { sequence: 1 }));
    await assertFails(getDoc(doc(db(FAN), 'releasePurchasers/pub-a_fan-1')));
  });
});
