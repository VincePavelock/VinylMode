import { ConsoleLayout } from '../../app/ConsoleLayout';
import { ENGINEER_NAV } from '../../app/navigation';
import { useAuth } from '../../lib/auth';
import { EngineerGate } from './EngineerGate';

export function EngineerLayout({ preview }: { preview?: boolean }) {
  const { status } = useAuth();
  const notice =
    status === 'signed_in'
      ? 'Internal · VinylMode engineering staff only'
      : 'Internal · Local development preview — not authenticated, no data access';
  return (
    <EngineerGate preview={preview}>
      <ConsoleLayout product="Engineer" home="/engineer" nav={ENGINEER_NAV} navLabel="Engineering" notice={notice} />
    </EngineerGate>
  );
}
