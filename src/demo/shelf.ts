import { artistById, releaseById, type DemoCopy } from './data';

/** How the Collection shelf is arranged. Grouped arrangements insert shelf dividers. */
export type ShelfSort = 'artist' | 'title' | 'added' | 'format' | 'firstPress' | 'sealed';

export const SHELF_SORTS: [ShelfSort, string][] = [
  ['artist', 'Artist'],
  ['title', 'Title'],
  ['added', 'Date added'],
  ['format', 'Format'],
  ['firstPress', 'First Press'],
  ['sealed', 'Sealed'],
];

/** Alphabetical name, filing "The Low Meridians" under L as record shops do. */
export const fileName = (name: string) => name.replace(/^the\s+/i, '');

const byArtist = (a: DemoCopy, b: DemoCopy) => {
  const ra = releaseById(a.releaseId), rb = releaseById(b.releaseId);
  return fileName(artistById(ra.artistId).name).localeCompare(fileName(artistById(rb.artistId).name)) || ra.releaseDate.localeCompare(rb.releaseDate);
};

export interface ShelfGroup { label: string; copies: DemoCopy[] }

/** Arrange copies for the shelf. Ungrouped arrangements return one unlabelled group. */
export function arrangeShelf(copies: DemoCopy[], sort: ShelfSort): ShelfGroup[] {
  const list = [...copies];
  switch (sort) {
    case 'artist':
      return [{ label: '', copies: list.sort(byArtist) }];
    case 'title':
      return [{ label: '', copies: list.sort((a, b) => fileName(releaseById(a.releaseId).title).localeCompare(fileName(releaseById(b.releaseId).title))) }];
    case 'added': {
      list.sort((a, b) => b.acquiredAt.localeCompare(a.acquiredAt));
      const years = [...new Set(list.map((c) => c.acquiredAt.slice(0, 4)))];
      return years.map((y) => ({ label: y, copies: list.filter((c) => c.acquiredAt.startsWith(y)) }));
    }
    case 'format':
      return ([['album', '12-inch'], ['ep', '10-inch'], ['single', '7-inch']] as const)
        .map(([f, label]) => ({ label, copies: list.filter((c) => releaseById(c.releaseId).format === f).sort(byArtist) }))
        .filter((g) => g.copies.length);
    case 'firstPress':
      return [
        { label: 'First Press', copies: list.filter((c) => c.firstPress).sort(byArtist) },
        { label: 'Other copies', copies: list.filter((c) => !c.firstPress).sort(byArtist) },
      ].filter((g) => g.copies.length);
    case 'sealed':
      return [
        { label: 'Still sealed', copies: list.filter((c) => c.sealed).sort(byArtist) },
        { label: 'Played', copies: list.filter((c) => !c.sealed).sort(byArtist) },
      ].filter((g) => g.copies.length);
  }
}

/** The shelf in its everyday order (by artist), used for Up Next from your shelf. */
export const shelfOrder = (copies: DemoCopy[]) => arrangeShelf(copies, 'artist')[0]!.copies;
