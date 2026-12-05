import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RUBY_REFERENCE_DISC } from '../../models/edition';
import { ABControls } from '../ABControls';
import { Turntable3 } from '../Turntable3';
import { useAB } from '../useAB';
import { gates, useShowcase } from '../state';
import { Locked, Page, Pill, useDemoArtwork } from '../ui';

export function Audition() {
  const sc = useShowcase();
  const { state } = sc;
  const g = gates(state);
  const ab = useAB(true);
  const navigate = useNavigate();
  const art = useDemoArtwork();
  const [notes, setNotes] = useState('');
  const pack = state.pack;

  if (!g.engOk || !state.render)
    return <Page eyebrow="Step 5 · Artist" title="Your audition"><Locked>Your audition opens once engineering has approved the VinylCode render.</Locked></Page>;

  const a = state.render.manifest.audition;
  const rec = pack?.recordings.find((r) => r.id === pack.demonstration.recordingId);
  const prog = ab.region ? (ab.pos - ab.region.start) / (ab.region.end - ab.region.start) : 0;

  return (
    <Page
      eyebrow="Step 5 · Artist · Ruby Red reference"
      title={`Hear ${rec?.title ?? 'your recording'} in VinylMode`}
      lede={<>Thirty seconds{a.section ? <>, from the {a.section}</> : null}, chosen by VinylCode from the complete song. Switch between your original master and VinylMode at any moment.</>}
    >
      <div className="v3-audition">
        <Turntable3
          appearance={RUBY_REFERENCE_DISC}
          label={{ imageUrl: art, title: rec?.title, subtitle: pack?.artist.name }}
          spinning={ab.playing}
          progress={prog}
          armDown={ab.playing}
          onToggle={() => void ab.toggle()}
          reference
        />
        <div className="v3-audition__panel">
          <div className="v3-row">
            <Pill tone="ruby">Ruby Red reference disc</Pill>
            <Pill tone={state.render.connectivity === 'live' ? 'good' : 'warn'}>{state.render.connectivity === 'live' ? 'Live VinylCode' : 'Manual transfer'}</Pill>
          </div>
          <ABControls ab={ab} />
          <p className="v3-fine">Engine {state.render.manifest.engineVersion} · engineering approved {new Date(state.engineering!.at).toLocaleString()}</p>

          {g.artistOk ? (
            <div className="v3-approved">
              <strong>You approved this presentation.</strong>
              <span className="v3-muted">Approved {new Date(state.artist!.at).toLocaleString()}. Any change to the audio needs your approval again.</span>
              <button type="button" className="v3-btn v3-btn--primary" onClick={() => navigate('/artist/edition')}>Choose your edition</button>
            </div>
          ) : (
            <div className="v3-decide">
              <label className="v3-field">
                <span>Notes for engineering (optional)</span>
                <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </label>
              <div className="v3-actions">
                <button type="button" className="v3-btn v3-btn--primary" onClick={() => { sc.artistDecision('approved', notes); }}>
                  Approve how my music is presented
                </button>
                <button type="button" className="v3-btn" onClick={() => sc.artistDecision('changes_requested', notes)}>Request changes</button>
              </div>
              {state.artist?.decision === 'changes_requested' && <p className="v3-warn">Changes requested. Engineering has your notes.</p>}
              <p className="v3-fine">Your approval is separate from engineering's and never replaces it.</p>
            </div>
          )}
        </div>
      </div>
    </Page>
  );
}
