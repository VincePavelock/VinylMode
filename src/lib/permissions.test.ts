import { canAccessEngineering, hasEngineeringRole, actsForArtist } from './permissions';
import type { AuthClaims } from '../models';

describe('permission categories', () => {
  const fan: AuthClaims = {};
  const artist: AuthClaims = { artist: true, artistIds: ['a'] };
  const qc: AuthClaims = { engineeringRole: 'qc_reviewer' };
  const eng: AuthClaims = { engineeringRole: 'engineer' };
  const pm: AuthClaims = { engineeringRole: 'production_manager' };
  const admin: AuthClaims = { admin: true };

  it('fans and artists have no engineering access', () => {
    expect(canAccessEngineering(fan)).toBe(false);
    expect(canAccessEngineering(artist)).toBe(false);
  });

  it('engineering roles are cumulative', () => {
    expect(hasEngineeringRole(qc, 'engineer')).toBe(false);
    expect(hasEngineeringRole(eng, 'engineer')).toBe(true);
    expect(hasEngineeringRole(eng, 'production_manager')).toBe(false);
    expect(hasEngineeringRole(pm, 'qc_reviewer')).toBe(true);
    expect(hasEngineeringRole(admin, 'production_manager')).toBe(true);
  });

  it('unknown role strings grant nothing', () => {
    expect(canAccessEngineering({ engineeringRole: 'super' as never })).toBe(false);
  });

  it('artists act only for their own artist profiles', () => {
    expect(actsForArtist(artist, 'a')).toBe(true);
    expect(actsForArtist(artist, 'b')).toBe(false);
    expect(actsForArtist({ artistIds: ['a'] }, 'a')).toBe(false);
  });
});
