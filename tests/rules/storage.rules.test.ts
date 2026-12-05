import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { getBytes, ref, uploadBytes } from 'firebase/storage';

let env: RulesTestEnvironment;
const ARTIST = { uid: 'artist-user-1', claims: { artist: true, artistIds: ['artist-a'] } };
const ENGINEER = { uid: 'eng-1', claims: { engineeringRole: 'production_manager' } };
const ADMIN = { uid: 'admin-1', claims: { admin: true } };
const bytes = new Uint8Array([0x52, 0x49, 0x46, 0x46]);

const storage = (who?: { uid: string; claims?: Record<string, unknown> }) =>
  who ? env.authenticatedContext(who.uid, who.claims ?? {}).storage() : env.unauthenticatedContext().storage();

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-vinylmode',
    storage: { rules: readFileSync('storage.rules', 'utf8') },
  });
});
afterAll(async () => env?.cleanup());

describe('original masters', () => {
  const path = 'masters/artist-a/rel-1/track01.wav';

  it('the owning artist can upload a WAV; other artists cannot', async () => {
    await assertSucceeds(uploadBytes(ref(storage(ARTIST), path), bytes, { contentType: 'audio/wav' }));
    const other = { uid: 'u2', claims: { artist: true, artistIds: ['artist-b'] } };
    await assertFails(uploadBytes(ref(storage(other), 'masters/artist-a/rel-1/x.wav'), bytes, { contentType: 'audio/wav' }));
  });

  it('non-audio uploads are refused', async () => {
    await assertFails(uploadBytes(ref(storage(ARTIST), 'masters/artist-a/rel-1/x.png'), bytes, { contentType: 'image/png' }));
  });

  it('nobody can read a master from a client — artist, engineer, admin or public', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await uploadBytes(ref(ctx.storage(), path), bytes, { contentType: 'audio/wav' });
    });
    for (const who of [undefined, ARTIST, ENGINEER, ADMIN]) {
      await assertFails(getBytes(ref(storage(who), path)));
    }
  });

  it('masters cannot be overwritten', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await uploadBytes(ref(ctx.storage(), path), bytes, { contentType: 'audio/wav' });
    });
    await assertFails(uploadBytes(ref(storage(ARTIST), path), bytes, { contentType: 'audio/wav' }));
  });
});

describe('renders and engineering files', () => {
  it('are never client-readable or writable', async () => {
    for (const p of ['renders/p-1/a-1/full.flac', 'engineering/p-1/qc.json']) {
      for (const who of [undefined, ARTIST, ENGINEER]) {
        await assertFails(getBytes(ref(storage(who), p)));
        await assertFails(uploadBytes(ref(storage(who), p), bytes));
      }
    }
  });
});
