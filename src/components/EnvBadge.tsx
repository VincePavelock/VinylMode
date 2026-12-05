import { appEnv } from '../lib/env';
import './EnvBadge.css';

/** Marks non-production builds so preview environments are never mistaken for production. */
export function EnvBadge() {
  if (appEnv === 'production') return null;
  return <span className="vm-env-badge">Development preview</span>;
}
