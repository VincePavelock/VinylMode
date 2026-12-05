import { ConsoleLayout } from './ConsoleLayout';
import { ARTIST_NAV } from './navigation';

/**
 * VinylMode Artist environment.
 *
 * ACCESS: in Build 01 this shell is reachable by anyone and shows empty states
 * only — it reads and writes no data. Build 02A gates it behind the server-set
 * `artist` custom claim; Firestore rules already restrict all artist data.
 */
export function ArtistLayout() {
  return <ConsoleLayout product="Artist" home="/artist" nav={ARTIST_NAV} navLabel="Artist" />;
}
