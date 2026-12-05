import type { ReactNode } from 'react';
import './WoodShelf.css';

interface WoodShelfProps {
  /**
   * Record spines standing on the shelf. Build 03 supplies real, owned records;
   * Build 01 renders the shelf empty — never with mock records.
   */
  children?: ReactNode;
  /** Accessible description of the shelf. */
  label?: string;
  /** Show the walnut bookend at the left end. */
  bookend?: boolean;
}

/**
 * A floating walnut record shelf: a records "stage", a lit top surface, a front
 * edge with grain, and a soft shadow on the wall beneath.
 * Spine heights are scaled from physical formats (7", 10", 12").
 */
export function WoodShelf({ children, label = 'Record shelf', bookend = true }: WoodShelfProps) {
  const empty = !children;
  return (
    <figure className={`vm-shelf${empty ? ' vm-shelf--empty' : ''}`} aria-label={label}>
      <div className="vm-shelf__stage">
        {bookend && (
          <div className="vm-shelf__bookend" aria-hidden="true">
            <span className="vm-shelf__bookend-face" />
          </div>
        )}
        <div className="vm-shelf__records">{children}</div>
      </div>
      <div className="vm-shelf__plank" aria-hidden="true">
        <div className="vm-shelf__top" />
        <div className="vm-shelf__front" />
      </div>
      <div className="vm-shelf__shadow" aria-hidden="true" />
    </figure>
  );
}
