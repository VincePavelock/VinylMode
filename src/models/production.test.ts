import { isClearedForPublication, PRODUCTION_STAGES } from './production';

const ts = { seconds: 0, nanoseconds: 0 };
const base = {
  status: 'in_progress' as const,
  presentationHash: 'h1',
  engineeringApprovalId: 'e1',
  artistApprovalId: 'a1',
  releaseAuthorizationId: 'r1',
};
const eng = { decision: 'approved' as const, presentationHash: 'h1' };
const art = { decision: 'approved' as const, presentationHash: 'h1' };

describe('publication gate — two independent approvals', () => {
  it('has 13 ordered production stages', () => {
    expect(PRODUCTION_STAGES).toHaveLength(13);
    expect(PRODUCTION_STAGES.indexOf('engineering_approved')).toBeLessThan(PRODUCTION_STAGES.indexOf('audition_available'));
    expect(PRODUCTION_STAGES.indexOf('artist_approved')).toBeLessThan(PRODUCTION_STAGES.indexOf('packaged'));
  });

  it('clears only with engineering approval, artist approval and release authorization', () => {
    expect(isClearedForPublication(base, { engineering: eng, artist: art })).toBe(true);
  });

  it('engineering approval alone is not enough', () => {
    expect(isClearedForPublication({ ...base, artistApprovalId: undefined }, { engineering: eng })).toBe(false);
  });

  it('artist approval alone is not enough', () => {
    expect(isClearedForPublication({ ...base, engineeringApprovalId: undefined }, { artist: art })).toBe(false);
  });

  it('approvals for a different presentation (e.g. after an engine update) do not count', () => {
    expect(isClearedForPublication({ ...base, presentationHash: 'h2' }, { engineering: eng, artist: art })).toBe(false);
  });

  it('invalidated approvals do not count', () => {
    expect(isClearedForPublication(base, { engineering: { ...eng, invalidatedAt: ts }, artist: art })).toBe(false);
    expect(isClearedForPublication(base, { engineering: eng, artist: { ...art, invalidatedAt: ts } })).toBe(false);
  });

  it('rejected, changes-requested or non-active productions are not cleared', () => {
    expect(isClearedForPublication(base, { engineering: { ...eng, decision: 'rejected' }, artist: art })).toBe(false);
    expect(isClearedForPublication(base, { engineering: eng, artist: { ...art, decision: 'changes_requested' } })).toBe(false);
    for (const status of ['paused', 'failed', 'superseded', 'withdrawn'] as const) {
      expect(isClearedForPublication({ ...base, status }, { engineering: eng, artist: art })).toBe(false);
    }
  });

  it('missing release authorization blocks publication', () => {
    expect(isClearedForPublication({ ...base, releaseAuthorizationId: undefined }, { engineering: eng, artist: art })).toBe(false);
  });
});
