import { defaultRpm, defaultSize, secondsPerRevolution } from './edition';
import { matchGain, validateRenderManifest } from './engine';

describe('record geometry and speed', () => {
  it('defaults singles to 7-inch 45 RPM and albums to 12-inch 33⅓ RPM', () => {
    expect([defaultSize('single'), defaultRpm('single')]).toEqual([7, 45]);
    expect([defaultSize('album'), defaultRpm('album')]).toEqual([12, 33]);
  });
  it('uses true rotational speeds', () => {
    expect(secondsPerRevolution(33)).toBeCloseTo(1.8);
    expect(secondsPerRevolution(45)).toBeCloseTo(1.3333);
    expect(secondsPerRevolution(78)).toBeCloseTo(0.7692);
  });
});

describe('engine contract', () => {
  const good = {
    jobId: 'j1', engineVersion: 'x', profileHandle: 'p', masterSha256: 'a',
    render: { fileName: 'r', sha256: 'b' }, loudness: { masterLufs: -10, renderLufs: -12 },
    audition: { startSec: 60, durationSec: 30 },
  };
  it('accepts a complete manifest and rejects missing engine measurements', () => {
    expect(validateRenderManifest(good)).toEqual([]);
    expect(validateRenderManifest({ ...good, loudness: undefined })).toHaveLength(1);
    expect(validateRenderManifest({ ...good, audition: { startSec: 0, durationSec: 45 } })).toHaveLength(1);
  });
  it('matches loudness by attenuation only', () => {
    expect(matchGain(-10, -12)).toBeCloseTo(0.794, 3);
    expect(matchGain(-12, -12)).toBe(1);
  });
});
