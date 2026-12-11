import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { artistById, FORMAT_LABEL, fmtDate, money, pad4, releaseById, USED_LISTINGS, variantOf, type DemoCopy } from '../data';
import { Sleeve, Vinyl } from '../art/Record';
import { firstPressOwners, useDemo } from '../store';
import { usePlayer } from '../audio/PlayerContext';

export type PurchaseIntent =
  | { kind: 'new'; releaseId: string; variantId: string }
  | { kind: 'preorder'; releaseId: string; variantId: string }
  | { kind: 'used'; listingId: string };

/**
 * Simulated checkout. No payment is taken, no ownership or sale is recorded anywhere
 * except this browser's demo state, and First Press here is a demonstration only.
 */
export function PurchaseDialog({ intent, onClose }: { intent: PurchaseIntent; onClose: () => void }) {
  const demo = useDemo();
  const player = usePlayer();
  const navigate = useNavigate();
  const [step, setStep] = useState<'review' | 'processing' | 'done'>('review');
  const [result, setResult] = useState<{ copy?: DemoCopy; firstPress: boolean } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const listing = intent.kind === 'used' ? USED_LISTINGS.find((l) => l.id === intent.listingId)! : null;
  const r = releaseById(listing ? listing.releaseId : (intent as { releaseId: string }).releaseId);
  const v = variantOf(r, listing ? listing.variantId : (intent as { variantId: string }).variantId);
  const a = artistById(r.artistId);
  const price = listing ? listing.price : v.price;
  const nextSerial = demo.soldFor(r.id, v.id) + 1;

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, []);

  const confirm = () => {
    setStep('processing');
    window.setTimeout(() => {
      if (intent.kind === 'new') setResult(demo.buyNew(r.id, v.id));
      else if (intent.kind === 'used') setResult(demo.buyUsed(intent.listingId));
      else { demo.preOrder(r.id, v.id); setResult({ firstPress: false }); }
      setStep('done');
    }, 1300);
  };

  return createPortal(
    <div className="vm-viewer vm-buy" role="dialog" aria-modal="true" aria-label="Checkout (simulated)">
      <div className="vm-viewer__backdrop" onClick={step === 'processing' ? undefined : onClose} />
      <div className="vm-buy__panel" ref={ref}>
        {step !== 'done' && (
          <>
            <p className="vm-eyebrow">{intent.kind === 'preorder' ? 'Pre-order' : intent.kind === 'used' ? 'From a collector' : 'Checkout'}</p>
            <div className="vm-buy__item">
              <div className="vm-buy__sleeve"><Sleeve release={r} /></div>
              <div>
                <h2 className="vm-display vm-display--sm">{r.title}</h2>
                <p className="vm-buy__artist">{a.name}</p>
                <p className="vm-buy__meta">{FORMAT_LABEL[r.format]} · {v.name}</p>
                <p className="vm-buy__meta">
                  {listing ? `Copy No. ${pad4(listing.serial)} of ${pad4(v.editionSize)}` : intent.kind === 'preorder' ? `Ships to your shelf on ${fmtDate(r.releaseDate)}` : `Your copy: No. ${pad4(nextSerial)} of ${pad4(v.editionSize)}`}
                </p>
                {intent.kind === 'new' && r.firstPress.open && firstPressOwners(demo.extraSold, r.id) < 100 && <p className="vm-buy__fp"><span className="vm-fp-mark">First Press</span> This copy qualifies.</p>}
                {intent.kind === 'preorder' && <p className="vm-buy__meta">First Press is decided on release day from authoritative sale records.</p>}
                {listing?.firstPress && <p className="vm-buy__fp"><span className="vm-fp-mark">First Press</span> The original mark travels with this copy.</p>}
              </div>
            </div>
            <dl className="vm-buy__total">
              <div><dt>Record</dt><dd>{money(price)}</dd></div>
              <div><dt>Total</dt><dd>{money(price)}</dd></div>
            </dl>
            <p className="vm-buy__sim">Demonstration checkout: no payment is taken and nothing is sold.</p>
            <div className="vm-buy__actions">
              <button type="button" className="vm-button vm-button--secondary" onClick={onClose} disabled={step === 'processing'}><span>Cancel</span></button>
              <button type="button" className="vm-button vm-button--primary" onClick={confirm} disabled={step === 'processing'} aria-busy={step === 'processing'}>
                <span>{step === 'processing' ? 'Pressing your copy…' : intent.kind === 'preorder' ? `Pre-order · ${money(price)}` : `Buy · ${money(price)}`}</span>
              </button>
            </div>
          </>
        )}
        {step === 'done' && result && (
          <div className="vm-buy__done" aria-live="polite">
            <div className="vm-buy__reveal">
              <div className="vm-buy__reveal-disc"><Vinyl release={r} variant={v} /></div>
              <div className="vm-buy__reveal-sleeve">
                <Sleeve release={r} sealed firstPress={result.copy?.firstPress ? { serial: result.copy.serial, editionSize: v.editionSize } : null} />
              </div>
            </div>
            {intent.kind === 'preorder' ? (
              <>
                <h2 className="vm-display vm-display--sm">Pre-order placed</h2>
                <p className="vm-lede">{r.title} arrives on your shelf on {fmtDate(r.releaseDate)}. We'll let you know.</p>
              </>
            ) : (
              <>
                <h2 className="vm-display vm-display--sm">No. {pad4(result.copy!.serial)} is yours</h2>
                <p className="vm-lede">
                  {result.copy!.firstPress && intent.kind === 'new'
                    ? 'It carries the First Press mark, permanently. It is on your shelf, still sealed.'
                    : 'It is on your shelf now.'}
                  {!demo.collection.some((c) => c.id !== result.copy!.id && releaseById(c.releaseId).artistId === r.artistId) &&
                    (demo.mutes.includes(r.artistId)
                      ? ` Updates from ${a.name} stay off, as you chose; turn them on from their page.`
                      : ` Updates from ${a.name} are now on. Turn them off any time on their page.`)}
                </p>
                {!demo.consentAsked && <ConsentAsk onDone={demo.setConsentAsked} setPref={demo.setPref} />}
              </>
            )}
            <div className="vm-buy__actions">
              {result.copy && (
                <button type="button" className="vm-button vm-button--primary" onClick={() => {
                  player.load({ releaseId: r.id, variantId: v.id, copyId: result.copy!.id, track: 0 });
                  onClose();
                  navigate('/player');
                }}><span>Play it now</span></button>
              )}
              <button type="button" className="vm-button vm-button--secondary" onClick={() => { onClose(); navigate(result.copy ? '/' : '/profile'); }}>
                <span>{result.copy ? 'See it on your shelf' : 'View pre-orders'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Asked once, at the first purchase. In-app updates come with ownership; email and
 * push are separate channels and stay off unless the fan ticks them here.
 */
function ConsentAsk({ onDone, setPref }: { onDone(): void; setPref(k: 'email' | 'push', v: boolean): void }) {
  const [email, setEmail] = useState(false);
  const [push, setPush] = useState(false);
  return (
    <fieldset className="vm-consent">
      <legend>Hear from your artists outside the app too?</legend>
      <label><input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} /> Email</label>
      <label><input type="checkbox" checked={push} onChange={(e) => setPush(e.target.checked)} /> Push notifications</label>
      <div className="vm-consent__actions">
        <button type="button" className="vm-link-btn" onClick={onDone}>Not now</button>
        <button type="button" className="vm-button vm-button--secondary" onClick={() => { setPref('email', email); setPref('push', push); onDone(); }}><span>Save</span></button>
      </div>
      <p>Both stay off unless you tick them. Change this any time in Profile.</p>
    </fieldset>
  );
}
