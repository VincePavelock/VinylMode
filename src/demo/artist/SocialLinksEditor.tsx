import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SOCIAL_KINDS, SOCIAL_LABEL, validateSocialLink, type ArtistSocials, type SocialKind } from '../../models/identity';
import { useArtistSocials, useDemo } from '../store';

/**
 * The artist keeps their own links up to date: Instagram, TikTok, YouTube and
 * their website. Streaming-service links are refused; artist pages never show them.
 */
export function SocialLinksEditor({ artistId }: { artistId: string }) {
  const current = useArtistSocials(artistId);
  const { setSocials } = useDemo();
  const [draft, setDraft] = useState<ArtistSocials>(current);
  const [saved, setSaved] = useState(false);
  const errors = Object.fromEntries(
    SOCIAL_KINDS.map((k) => [k, draft[k]?.trim() ? validateSocialLink(k, draft[k]!.trim()) : null]),
  ) as Record<SocialKind, string | null>;
  const invalid = SOCIAL_KINDS.some((k) => errors[k]);
  return (
    <section className="vm-panel vm-links">
      <p className="vm-eyebrow">Your artist page</p>
      <h2 className="vm-display vm-display--sm">Links</h2>
      <p className="vm-links__note">Shown on your page in the Marketplace. Streaming links are not shown on VinylMode.</p>
      <form onSubmit={(e) => {
        e.preventDefault();
        if (invalid) return;
        setSocials(artistId, Object.fromEntries(SOCIAL_KINDS.filter((k) => draft[k]?.trim()).map((k) => [k, draft[k]!.trim()])));
        setSaved(true);
      }}>
        {SOCIAL_KINDS.map((k) => (
          <label key={k} className="vm-links__field">
            <span>{SOCIAL_LABEL[k]}</span>
            <input type="url" inputMode="url" value={draft[k] ?? ''} placeholder="https://"
              aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `err-${k}` : undefined}
              onChange={(e) => { setDraft((d) => ({ ...d, [k]: e.target.value })); setSaved(false); }} />
            {errors[k] && <em id={`err-${k}`}>{errors[k]}</em>}
          </label>
        ))}
        <div className="vm-links__actions">
          <button type="submit" className="vm-button vm-button--secondary" disabled={invalid}><span>Save links</span></button>
          {saved && <span role="status">Saved. <Link to={`/artists/${artistId}`}>See your page</Link></span>}
        </div>
      </form>
    </section>
  );
}
