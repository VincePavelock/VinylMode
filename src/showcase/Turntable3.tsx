import { Disc, type DiscLabel } from '../components/Disc';
import { DISC_GEOMETRY, DISC_RPMS, RPM_LABEL, type DiscAppearance, type DiscRpm } from '../models/edition';

/*
 * Geometry in units of the plinth width (kept in step with Turntable3 CSS):
 * platter centre, platter radius, tonearm pivot and effective length.
 */
const PLATTER_C = { x: 0.41, y: 0.06 + 0.36 };
const PLATTER_R = 0.36;
const PIVOT = { x: 0.88, y: 0.1 };
const ARM = 0.6;

/** Clockwise arm angle (degrees from parked, pointing down) that puts the stylus at radius r. */
function stylusAngle(r: number): number {
  const dist = (deg: number) => {
    const t = (deg * Math.PI) / 180;
    const x = PIVOT.x - ARM * Math.sin(t);
    const y = PIVOT.y + ARM * Math.cos(t);
    return Math.hypot(x - PLATTER_C.x, y - PLATTER_C.y);
  };
  // Distance to centre falls as the arm swings in; bisect between parked and over-centre.
  let lo = 0;
  let hi = 70;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (dist(mid) > r) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

interface Props {
  appearance: DiscAppearance;
  label?: DiscLabel;
  spinning: boolean;
  /** 0…1 position through the side, for the tonearm. */
  progress: number;
  onRpm?: (rpm: DiscRpm) => void;
  onToggle?: () => void;
  armDown: boolean;
  reference?: boolean;
}

/**
 * A contemporary turntable. The record's rotation follows the selected speed; the
 * audio always plays at its true pitch and tempo.
 */
export function Turntable3({ appearance, label, spinning, progress, onRpm, onToggle, armDown, reference }: Props) {
  const scale = appearance.size / 12;
  const g = DISC_GEOMETRY[appearance.size];
  const outer = stylusAngle(PLATTER_R * scale * g.grooveOuter);
  const inner = stylusAngle(PLATTER_R * scale * g.grooveInner);
  const angle = armDown ? outer + (inner - outer) * Math.min(1, Math.max(0, progress)) : 0;
  return (
    <div className={`v3-tt${reference ? ' v3-tt--reference' : ''}`}>
      <div className="v3-tt__plinth">
        <div className="v3-tt__platter">
          <div className="v3-tt__mat" />
          <div className="v3-tt__disc">
            <Disc appearance={appearance} label={label} spinning={spinning} trueScale title={`${appearance.size}-inch record at ${RPM_LABEL[appearance.rpm]} RPM`} />
          </div>
          <div className="v3-tt__spindle" />
        </div>
        <div className="v3-tt__arm" style={{ transform: `rotate(${angle}deg)` }} aria-hidden="true">
          <div className="v3-tt__arm-base" />
          <div className="v3-tt__arm-tube" />
          <div className="v3-tt__arm-head" />
        </div>
        {onToggle && (
          <button type="button" className="v3-tt__start" onClick={onToggle} aria-pressed={spinning}>
            {spinning ? 'Stop' : 'Start'}
          </button>
        )}
        {onRpm && (
          <div className="v3-tt__speed" role="radiogroup" aria-label="Record speed (visual)">
            {DISC_RPMS.map((r) => (
              <button key={r} type="button" role="radio" aria-checked={appearance.rpm === r} onClick={() => onRpm(r)}>
                {RPM_LABEL[r]}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
