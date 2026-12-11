import { validateSocialLink } from './identity';

describe('artist social links (Build 02)', () => {
  it('accepts the four supported kinds on their own services', () => {
    expect(validateSocialLink('instagram', 'https://www.instagram.com/someone')).toBeNull();
    expect(validateSocialLink('tiktok', 'https://tiktok.com/@someone')).toBeNull();
    expect(validateSocialLink('youtube', 'https://youtube.com/@someone')).toBeNull();
    expect(validateSocialLink('website', 'https://someone.example')).toBeNull();
  });

  it('never accepts streaming services, even as a website', () => {
    for (const url of ['https://open.spotify.com/artist/x', 'https://music.apple.com/us/artist/x', 'https://music.youtube.com/channel/x', 'https://tidal.com/artist/1']) {
      expect(validateSocialLink('website', url)).toMatch(/Streaming/);
    }
    expect(validateSocialLink('youtube', 'https://music.youtube.com/channel/x')).toMatch(/Streaming/);
  });

  it('rejects the wrong service, plain http and malformed addresses', () => {
    expect(validateSocialLink('instagram', 'https://tiktok.com/@x')).toMatch(/Instagram/);
    expect(validateSocialLink('website', 'http://someone.example')).toMatch(/https/);
    expect(validateSocialLink('website', 'someone')).toMatch(/full web address/);
  });
});
