import { recommendEdition } from '../../models/catalogIntelligence';
import { parsePack } from './artistPack';

describe('artist pack', () => {
  const pack = {
    schema: 'vinylmode.artist-pack/1',
    artist: { name: 'Test Artist' },
    recordings: [{ id: 'r1', title: 'Test Song' }],
    catalog: [{ id: 'a1', title: 'Test Album', format: 'album', recordings: ['r1'], physicalEditions: [{ name: 'Sunset', material: { kind: 'translucent', color: '#ff8800' } }] }],
    demonstration: { recording: 'r1', basedOn: 'a1' },
  };
  it('parses a pack and recommends the authentic edition first', () => {
    const p = parsePack(pack);
    expect(p.demonstration.format).toBe('single');
    const ed = recommendEdition(p.catalog[0]);
    expect(ed?.name).toBe('Sunset');
    expect(ed?.appearance.material.kind).toBe('translucent');
    expect(ed?.appearance.rpm).toBe(33);
  });
  it('rejects a pack whose demonstration names no recording', () => {
    expect(() => parsePack({ ...pack, demonstration: { recording: 'nope' } })).toThrow(/demonstration.recording/);
  });
});
