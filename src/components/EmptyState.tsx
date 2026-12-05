import type { ReactNode } from 'react';
import './EmptyState.css';

interface EmptyStateProps {
  /** The exact, approved empty-state copy. */
  message: string;
  action?: ReactNode;
  /** Optional illustration rendered above the message (shelf, crate, turntable…). */
  children?: ReactNode;
  align?: 'center' | 'start';
}

/** Consistent empty state: an object from the room, one line of copy, one action. */
export function EmptyState({ message, action, children, align = 'center' }: EmptyStateProps) {
  return (
    <section className={`vm-empty vm-empty--${align}`} aria-label="Empty state">
      {children && <div className="vm-empty__object">{children}</div>}
      <p className="vm-empty__message">{message}</p>
      {action && <div className="vm-empty__action">{action}</div>}
    </section>
  );
}
