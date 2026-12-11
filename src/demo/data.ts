/**
 * VinylMode DEMONSTRATION DATA — fictional artists, releases, editions and activity.
 *
 * Exists only in demo builds (VITE_DEMO=true). Never imported by the production
 * app, never written to Firestore, never counted as commercial activity. Every
 * name, record, sale and statistic here is invented for founder evaluation.
 */

import type { ArtistSocials } from '../models/identity';

export type DemoFormat = 'single' | 'ep' | 'album';
export type Motif = 'sun' | 'waves' | 'bauhaus' | 'type' | 'rings' | 'blocks' | 'arches' | 'dots' | 'grid';
export type DiscStyle = 'solid' | 'marble' | 'split' | 'clear' | 'splatter';
export type MusicFeel = 'folk' | 'soul' | 'jazz' | 'electronic' | 'indie' | 'americana' | 'bossa';

export interface CoverSpec {
  motif: Motif;
  bg: string;
  ink: string;
  accent: string;
  accent2: string;
  type: 'serif' | 'sans';
}

export interface MusicSpec {
  feel: MusicFeel;
  bpm: number;
  /** MIDI note of the tonic. */
  root: number;
  scale: 'major' | 'minor' | 'dorian' | 'mixolydian';
  /** Chord roots as scale degrees (0-based), one per bar, cycling. */
  progression: number[];
}

export interface DemoTrack {
  title: string;
  duration: number;
  lyrics?: string;
}

export interface DemoVariant {
  id: string;
  name: string;
  disc: string;
  disc2?: string;
  style: DiscStyle;
  editionSize: number;
  sold: number;
  price: number; // cents
}

export interface DemoArtist {
  id: string;
  name: string;
  genre: string;
  home: string;
  bio: string;
  palette: [string, string, string];
  /** Fictional handles. Shown, never linked: they could collide with real accounts. */
  socials: ArtistSocials;
}

export interface DemoRelease {
  id: string;
  artistId: string;
  title: string;
  format: DemoFormat;
  releaseDate: string; // ISO date
  status: 'released' | 'upcoming';
  label: string;
  catalog: string;
  cover: CoverSpec;
  music: MusicSpec;
  tracks: DemoTrack[];
  linerNotes: string;
  credits: [string, string][];
  variants: DemoVariant[];
  /** Demo First Press state for new purchases. */
  firstPress: { open: boolean; distinctOwners: number };
  featured?: boolean;
  blurb: string;
}

export const DEMO_TODAY = '2026-12-05';

export const ARTISTS: DemoArtist[] = [
  { id: 'juniper-hale', socials: { instagram: 'https://www.instagram.com/juniperhale', tiktok: 'https://www.tiktok.com/@juniperhale', youtube: 'https://www.youtube.com/@juniperhale', website: 'https://juniperhale.example' },
    name: 'Juniper Hale', genre: 'Folk & Soul', home: 'Asheville, North Carolina', palette: ['#d9843b', '#3b2a4a', '#f2d7a6'],
    bio: 'Juniper Hale writes small songs about large weather — kitchen-table folk carried by a voice that sounds like it learned to sing in church and unlearned it in bars. Self-produced, mostly live, always in the small hours.' },
  { id: 'low-meridians', socials: { instagram: 'https://www.instagram.com/thelowmeridians', tiktok: 'https://www.tiktok.com/@thelowmeridians', youtube: 'https://www.youtube.com/@thelowmeridians', website: 'https://lowmeridians.example' },
    name: 'The Low Meridians', genre: 'Indie Rock', home: 'Leeds, England', palette: ['#8c2f2b', '#e9dcc4', '#2b3a4a'],
    bio: 'Four friends, one rehearsal room above a launderette, and a decade of patient, widescreen guitar records. The Low Meridians make music for the drive home after the party.' },
  { id: 'odessa-rae', socials: { instagram: 'https://www.instagram.com/odessarae', tiktok: 'https://www.tiktok.com/@odessarae', youtube: 'https://www.youtube.com/@odessarae', website: 'https://odessarae.example' },
    name: 'Odessa Rae', genre: 'R&B / Neo-Soul', home: 'Atlanta, Georgia', palette: ['#b8653a', '#1f2b38', '#e7b98f'],
    bio: 'Odessa Rae layers warm Rhodes, close harmonies and unhurried grooves into songs that feel like late summer. Every release is recorded to tape before it is anything else.' },
  { id: 'theo-marchetti', socials: { website: 'https://marchettiquartet.example' },
    name: 'Theo Marchetti Quartet', genre: 'Jazz', home: 'Chicago, Illinois', palette: ['#1d3557', '#e8dcc0', '#c9973f'],
    bio: 'Pianist Theo Marchetti leads a working quartet that has held down the same Tuesday residency for nine years. Melodic, swinging, and in no hurry at all.' },
  { id: 'halcyon-static', socials: { instagram: 'https://www.instagram.com/halcyonstatic', youtube: 'https://www.youtube.com/@halcyonstatic', website: 'https://halcyonstatic.example' },
    name: 'Halcyon Static', genre: 'Electronic / Ambient', home: 'Berlin, Germany', palette: ['#2f6b4f', '#0f1412', '#9fe0b4'],
    bio: 'Halcyon Static is the studio name of a sound designer who builds slow, luminous electronic music from modular patches and field recordings of public gardens.' },
  { id: 'wren-ferrymen', socials: { instagram: 'https://www.instagram.com/wrenandtheferrymen', youtube: 'https://www.youtube.com/@wrenandtheferrymen', website: 'https://wrenferrymen.example' },
    name: 'Wren & the Ferrymen', genre: 'Americana', home: 'Portland, Maine', palette: ['#6b4f2f', '#efe6d2', '#c48a2c'],
    bio: 'Harmony-heavy Americana from a coastal town, led by Wren Ashby\'s fiddle and a rhythm section that grew up on dance halls.' },
  { id: 'sol-arden', socials: { instagram: 'https://www.instagram.com/solarden', tiktok: 'https://www.tiktok.com/@solarden', youtube: 'https://www.youtube.com/@solarden', website: 'https://solarden.example' },
    name: 'Sol Arden', genre: 'Bossa / Latin Jazz', home: 'Lisbon, Portugal', palette: ['#e0b24a', '#16324a', '#f4e6c8'],
    bio: 'Guitarist and singer Sol Arden blends bossa nova, fado and late-night jazz. "Mar Abierto" is a debut album, years in the making.' },
];

const L = (s: string) => s.trim().replace(/^ +/gm, '');

export const RELEASES: DemoRelease[] = [
  {
    id: 'small-hours', artistId: 'juniper-hale', title: 'Small Hours', format: 'album', releaseDate: '2026-04-17', status: 'released',
    label: 'Lamplight Records', catalog: 'LMP-031', featured: true,
    blurb: 'A late-night folk-soul record, mostly recorded live around a single microphone.',
    cover: { motif: 'sun', bg: '#2c1f2e', ink: '#f2d7a6', accent: '#d9843b', accent2: '#8a3f3a', type: 'serif' },
    music: { feel: 'folk', bpm: 76, root: 57, scale: 'major', progression: [0, 5, 3, 4] },
    tracks: [
      { title: 'Kitchen Light', duration: 214, lyrics: L(`
        The kettle\'s singing low again
        the window\'s full of rain
        you said you\'d stay till morning
        and the morning never came

        So leave the kitchen light on
        leave it burning through the blue
        I know the way home in the dark
        but I like to see it through`) },
      { title: 'Small Hours', duration: 241, lyrics: L(`
        Two a.m. and the radio hums
        an old song nobody knows
        I count the cars on the overpass
        I count the ways it goes

        In the small hours, everything is honest
        in the small hours, nothing needs a name`) },
      { title: 'Paper Boats', duration: 198 },
      { title: 'The River Remembers', duration: 263 },
      { title: 'Ashes, Ashes', duration: 187 },
      { title: 'Winter Coat', duration: 229 },
      { title: 'Lantern Song', duration: 205 },
      { title: 'Northbound', duration: 248 },
      { title: 'All the Way Down', duration: 276 },
      { title: 'Goodnight, Asheville', duration: 192 },
    ],
    linerNotes: 'Recorded over eleven nights in a converted feed store outside Asheville, almost entirely between midnight and dawn. Most vocals are first takes. The creak you hear at the end of "Northbound" is the floor, and we decided it was part of the band.',
    credits: [['Vocals, guitar', 'Juniper Hale'], ['Upright bass', 'Marcus Bell'], ['Pedal steel', 'Annie Ruiz'], ['Produced by', 'Juniper Hale'], ['Mixed by', 'Dell Okafor'], ['Mastered by', 'Ines Kowalski']],
    variants: [
      { id: 'black', name: 'Classic Black', disc: '#141110', style: 'solid', editionSize: 500, sold: 431, price: 2800 },
      { id: 'amber-smoke', name: 'Amber Smoke', disc: '#c27a2c', disc2: '#3a2416', style: 'marble', editionSize: 300, sold: 300, price: 3400 },
    ],
    firstPress: { open: false, distinctOwners: 100 },
  },
  {
    id: 'harbor-lights', artistId: 'juniper-hale', title: 'Harbor Lights', format: 'single', releaseDate: '2026-11-20', status: 'released',
    label: 'Lamplight Records', catalog: 'LMP-034',
    blurb: 'A coastal single with a B-side recorded on the ferry home.',
    cover: { motif: 'waves', bg: '#16324a', ink: '#f2ede4', accent: '#6fb3b8', accent2: '#d9843b', type: 'serif' },
    music: { feel: 'folk', bpm: 84, root: 62, scale: 'major', progression: [0, 3, 0, 4] },
    tracks: [
      { title: 'Harbor Lights', duration: 226, lyrics: L(`
        Harbor lights on the water
        like a promise somebody kept
        I was the last one on the ferry
        and the first one to forget`) },
      { title: 'Crossing (Ferry Demo)', duration: 171 },
    ],
    linerNotes: 'Written in a single afternoon on Ocracoke. The B-side was recorded on a phone on the ferry back, then rebuilt in the studio around the original vocal.',
    credits: [['Vocals, guitar', 'Juniper Hale'], ['Produced by', 'Juniper Hale'], ['Mastered by', 'Ines Kowalski']],
    variants: [{ id: 'sea-glass', name: 'Sea Glass', disc: '#7fb8a8', style: 'clear', editionSize: 250, sold: 148, price: 800 }],
    firstPress: { open: true, distinctOwners: 92 },
  },
  {
    id: 'cartographer', artistId: 'juniper-hale', title: 'Cartographer', format: 'album', releaseDate: '2027-02-14', status: 'upcoming',
    label: 'Lamplight Records', catalog: 'LMP-036',
    blurb: 'The new album. Pre-orders are open; First Press goes to the earliest collectors on release day.',
    cover: { motif: 'arches', bg: '#efe2c8', ink: '#2c1f2e', accent: '#d9843b', accent2: '#3b2a4a', type: 'serif' },
    music: { feel: 'folk', bpm: 92, root: 60, scale: 'mixolydian', progression: [0, 6, 3, 0] },
    tracks: [
      { title: 'Legend', duration: 233 }, { title: 'Contour Lines', duration: 247 }, { title: 'True North', duration: 219 },
      { title: 'Blue Ridge, Blue Ridge', duration: 262 }, { title: 'The Map Is Not the Territory', duration: 284 },
      { title: 'Compass Rose', duration: 201 }, { title: 'Here Be Dragons', duration: 238 }, { title: 'Scale 1:1', duration: 256 },
    ],
    linerNotes: 'A record about getting lost on purpose. Full notes arrive with the release.',
    credits: [['Vocals, guitar', 'Juniper Hale'], ['Produced by', 'Juniper Hale & Dell Okafor']],
    variants: [
      { id: 'black', name: 'Classic Black', disc: '#141110', style: 'solid', editionSize: 750, sold: 212, price: 3000 },
      { id: 'topographic', name: 'Topographic', disc: '#d9b36a', disc2: '#5a6b3a', style: 'splatter', editionSize: 400, sold: 187, price: 3600 },
    ],
    firstPress: { open: false, distinctOwners: 0 },
  },
  {
    id: 'afterglow-country', artistId: 'low-meridians', title: 'Afterglow Country', format: 'album', releaseDate: '2025-09-05', status: 'released',
    label: 'Northbound Sound', catalog: 'NBS-112',
    blurb: 'Widescreen guitar record for the drive home after the party.',
    cover: { motif: 'blocks', bg: '#e9dcc4', ink: '#2b1a17', accent: '#8c2f2b', accent2: '#d98a4a', type: 'sans' },
    music: { feel: 'indie', bpm: 118, root: 52, scale: 'major', progression: [0, 4, 5, 3] },
    tracks: [
      { title: 'Motorway Hymn', duration: 251 }, { title: 'Afterglow Country', duration: 274 }, { title: 'Launderette', duration: 203 },
      { title: 'Every Light in Leeds', duration: 238 }, { title: 'Fieldwork', duration: 296 }, { title: 'Second Wind', duration: 215 },
      { title: 'Low Meridian', duration: 331 },
    ],
    linerNotes: 'Tracked live to eight-track in the rehearsal room, with overdubs done the following winter. "Low Meridian" is the song the band was named after a decade before it existed.',
    credits: [['Guitar, vocals', 'Callum Reid'], ['Guitar', 'Priya Nandakumar'], ['Bass', 'Joe Whitaker'], ['Drums', 'Sam Okoro'], ['Produced by', 'The Low Meridians']],
    variants: [
      { id: 'black', name: 'Classic Black', disc: '#141110', style: 'solid', editionSize: 1500, sold: 1388, price: 2600 },
      { id: 'oxblood', name: 'Oxblood', disc: '#6e1f22', style: 'solid', editionSize: 500, sold: 500, price: 3200 },
    ],
    firstPress: { open: false, distinctOwners: 100 },
  },
  {
    id: 'static-on-the-line', artistId: 'low-meridians', title: 'Static on the Line', format: 'ep', releaseDate: '2026-06-12', status: 'released',
    label: 'Northbound Sound', catalog: 'NBS-118',
    blurb: 'Five louder, faster songs written on tour.',
    cover: { motif: 'type', bg: '#8c2f2b', ink: '#f2ede4', accent: '#f2c46a', accent2: '#2b1a17', type: 'sans' },
    music: { feel: 'indie', bpm: 132, root: 57, scale: 'minor', progression: [0, 5, 2, 6] },
    tracks: [{ title: 'Static on the Line', duration: 198 }, { title: 'Ring Road', duration: 211 }, { title: 'Hold Music', duration: 176 }, { title: 'Signal Lost', duration: 233 }, { title: 'Dial Tone', duration: 189 }],
    linerNotes: 'Written in soundchecks across a twenty-date tour and recorded in three days when we got home.',
    credits: [['Performed by', 'The Low Meridians'], ['Recorded by', 'Hattie Lowe']],
    variants: [{ id: 'red', name: 'Signal Red', disc: '#b23a2e', style: 'solid', editionSize: 600, sold: 412, price: 1600 }],
    firstPress: { open: false, distinctOwners: 100 },
  },
  {
    id: 'copper-and-rain', artistId: 'odessa-rae', title: 'Copper & Rain', format: 'ep', releaseDate: '2026-03-27', status: 'released',
    label: 'Ember Room Recordings', catalog: 'ERR-020', featured: true,
    blurb: 'Six warm, unhurried songs built on Rhodes and tape.',
    cover: { motif: 'rings', bg: '#1f2b38', ink: '#f2d4b4', accent: '#b8653a', accent2: '#e7b98f', type: 'serif' },
    music: { feel: 'soul', bpm: 82, root: 53, scale: 'dorian', progression: [0, 3, 1, 4] },
    tracks: [
      { title: 'Copper', duration: 236, lyrics: L(`
        You wear the evening like a copper ring
        turning green where it touches skin
        I don\'t mind the color, baby
        I just want to let you in

        Slow down, let it rain
        copper and rain, copper and rain`) },
      { title: 'Rain Delay', duration: 254 }, { title: 'Porch Swing', duration: 219 }, { title: 'Patina', duration: 241 },
      { title: 'Humidity', duration: 228 }, { title: 'After the Storm', duration: 266 },
    ],
    linerNotes: 'Everything was cut to two-inch tape at Ember Room in a single week of thunderstorms. You can hear one of them on "After the Storm"; we left the window open.',
    credits: [['Vocals, Rhodes', 'Odessa Rae'], ['Bass', 'Darnell Price'], ['Drums', 'Keisha Moore'], ['Produced by', 'Odessa Rae & Lou Castellano'], ['Mastered by', 'Ines Kowalski']],
    variants: [
      { id: 'copper', name: 'Copper', disc: '#b8653a', disc2: '#6e3a1f', style: 'marble', editionSize: 400, sold: 371, price: 1800 },
      { id: 'rain', name: 'Rain', disc: '#7d9cb8', disc2: '#b8653a', style: 'split', editionSize: 200, sold: 200, price: 2200 },
    ],
    firstPress: { open: false, distinctOwners: 100 },
  },
  {
    id: 'slow-bloom', artistId: 'odessa-rae', title: 'Slow Bloom', format: 'single', releaseDate: '2026-12-03', status: 'released',
    label: 'Ember Room Recordings', catalog: 'ERR-023',
    blurb: 'New single — First Press is open for the first 100 collectors.',
    cover: { motif: 'dots', bg: '#e7b98f', ink: '#1f2b38', accent: '#b8653a', accent2: '#1f2b38', type: 'serif' },
    music: { feel: 'soul', bpm: 76, root: 55, scale: 'dorian', progression: [0, 4, 3, 1] },
    tracks: [
      { title: 'Slow Bloom', duration: 248, lyrics: L(`
        I\'m not the kind to rush the spring
        I let the frost say everything
        but when I open, I open wide
        a slow bloom, a slow bloom inside`) },
      { title: 'Slow Bloom (Tape Version)', duration: 262 },
    ],
    linerNotes: 'The first song from the next record. The B-side is the original demo, bounced straight from a cassette four-track.',
    credits: [['Vocals, Rhodes', 'Odessa Rae'], ['Produced by', 'Odessa Rae']],
    variants: [{ id: 'blush', name: 'Blush', disc: '#e3a38a', style: 'solid', editionSize: 300, sold: 64, price: 800 }],
    firstPress: { open: true, distinctOwners: 61 },
  },
  {
    id: 'blue-hour-sessions', artistId: 'theo-marchetti', title: 'Blue Hour Sessions', format: 'album', releaseDate: '2024-10-11', status: 'released',
    label: 'Ember Room Recordings', catalog: 'ERR-011',
    blurb: 'A Tuesday-night residency, captured at its best.',
    cover: { motif: 'bauhaus', bg: '#1d3557', ink: '#e8dcc0', accent: '#c9973f', accent2: '#e8dcc0', type: 'sans' },
    music: { feel: 'jazz', bpm: 112, root: 50, scale: 'dorian', progression: [1, 4, 0, 5] },
    tracks: [
      { title: 'Blue Hour', duration: 352 }, { title: 'Ember Room Shuffle', duration: 298 }, { title: 'For Lou', duration: 401 },
      { title: 'Twelve Bars to Midnight', duration: 334 }, { title: 'Lake Effect', duration: 377 }, { title: 'Last Call Waltz', duration: 289 },
    ],
    linerNotes: 'Recorded live over three consecutive Tuesdays at the Ember Room, Chicago. No overdubs, no edits within tunes. The applause has been left in where it earned its place.',
    credits: [['Piano', 'Theo Marchetti'], ['Tenor saxophone', 'Ray Delacroix'], ['Bass', 'Hiro Tanaka'], ['Drums', 'Gloria Mbeki'], ['Recorded by', 'Lou Castellano']],
    variants: [
      { id: 'black', name: 'Classic Black', disc: '#141110', style: 'solid', editionSize: 1000, sold: 1000, price: 3000 },
      { id: 'midnight-blue', name: 'Midnight Blue', disc: '#1f3a6b', style: 'solid', editionSize: 600, sold: 588, price: 3400 },
    ],
    firstPress: { open: false, distinctOwners: 100 },
  },
  {
    id: 'signal-garden', artistId: 'halcyon-static', title: 'Signal Garden', format: 'album', releaseDate: '2026-08-21', status: 'released',
    label: 'Coldframe', catalog: 'CF-009', featured: true,
    blurb: 'Slow, luminous electronics grown from modular patches and garden recordings.',
    cover: { motif: 'grid', bg: '#0f1412', ink: '#cdeed8', accent: '#3fae74', accent2: '#9fe0b4', type: 'sans' },
    music: { feel: 'electronic', bpm: 100, root: 48, scale: 'minor', progression: [0, 5, 3, 6] },
    tracks: [
      { title: 'Germination', duration: 312 }, { title: 'Phosphor', duration: 287 }, { title: 'Signal Garden', duration: 344 },
      { title: 'Cold Frame', duration: 263 }, { title: 'Photoperiod', duration: 298 }, { title: 'Root System', duration: 371 }, { title: 'Dew Point', duration: 255 },
    ],
    linerNotes: 'Every track began as a field recording made in a Berlin allotment garden, re-pitched and re-grown on a modular synthesizer over one long winter.',
    credits: [['Composed & produced by', 'Halcyon Static'], ['Mastered by', 'Ines Kowalski']],
    variants: [
      { id: 'phosphor', name: 'Phosphor', disc: '#6fd39a', style: 'solid', editionSize: 400, sold: 289, price: 3000 },
      { id: 'clear', name: 'Glasshouse Clear', disc: '#cfd8d2', style: 'clear', editionSize: 300, sold: 140, price: 3000 },
    ],
    firstPress: { open: false, distinctOwners: 100 },
  },
  {
    id: 'low-orbit', artistId: 'halcyon-static', title: 'Low Orbit', format: 'ep', releaseDate: '2025-05-30', status: 'released',
    label: 'Coldframe', catalog: 'CF-006',
    blurb: 'Four long tracks for night drives and late trains.',
    cover: { motif: 'rings', bg: '#13192a', ink: '#dfe7ff', accent: '#7b8fd6', accent2: '#c9973f', type: 'sans' },
    music: { feel: 'electronic', bpm: 90, root: 50, scale: 'dorian', progression: [0, 2, 4, 3] },
    tracks: [{ title: 'Apogee', duration: 341 }, { title: 'Low Orbit', duration: 389 }, { title: 'Perigee', duration: 312 }, { title: 'Re-entry', duration: 296 }],
    linerNotes: 'Made on overnight trains between Berlin and Vienna, mostly on headphones.',
    credits: [['Composed & produced by', 'Halcyon Static']],
    variants: [{ id: 'clear', name: 'Starlight Clear', disc: '#c8cfe6', style: 'clear', editionSize: 500, sold: 466, price: 1700 }],
    firstPress: { open: false, distinctOwners: 100 },
  },
  {
    id: 'lanterns', artistId: 'wren-ferrymen', title: 'Lanterns for the Crossing', format: 'album', releaseDate: '2026-07-10', status: 'released',
    label: 'Northbound Sound', catalog: 'NBS-121',
    blurb: 'Harmony-heavy Americana from a coastal town.',
    cover: { motif: 'arches', bg: '#2a2219', ink: '#efe6d2', accent: '#c48a2c', accent2: '#6b4f2f', type: 'serif' },
    music: { feel: 'americana', bpm: 104, root: 55, scale: 'major', progression: [0, 3, 4, 0] },
    tracks: [
      { title: 'Lanterns', duration: 224 },
      { title: 'Ferryman\'s Daughter', duration: 247, lyrics: L(`
        She keeps a lantern by the landing
        she keeps the ledger by the door
        every soul who crossed the water
        paid a song and nothing more`) },
      { title: 'Low Tide Reel', duration: 189 }, { title: 'Fog Bell', duration: 266 }, { title: 'Old Port', duration: 231 },
      { title: 'Sea Smoke', duration: 252 }, { title: 'The Crossing', duration: 305 },
    ],
    linerNotes: 'Recorded in a decommissioned ferry terminal, which turned out to have the best natural reverb in New England.',
    credits: [['Fiddle, vocals', 'Wren Ashby'], ['Guitar, vocals', 'Eli Thornton'], ['Banjo', 'Ruth Calder'], ['Bass', 'Amos Pike'], ['Produced by', 'Wren Ashby']],
    variants: [
      { id: 'bone', name: 'Bone', disc: '#e6dcc6', style: 'solid', editionSize: 700, sold: 523, price: 2700 },
      { id: 'lantern-gold', name: 'Lantern Gold', disc: '#d4a13a', disc2: '#6b4f2f', style: 'marble', editionSize: 250, sold: 250, price: 3500 },
    ],
    firstPress: { open: false, distinctOwners: 100 },
  },
  {
    id: 'mar-abierto', artistId: 'sol-arden', title: 'Mar Abierto', format: 'album', releaseDate: '2027-01-23', status: 'upcoming',
    label: 'Lamplight Records', catalog: 'LMP-035',
    blurb: 'A debut album of bossa, fado and late-night jazz. Pre-order now.',
    cover: { motif: 'sun', bg: '#16324a', ink: '#f4e6c8', accent: '#e0b24a', accent2: '#c96a3a', type: 'serif' },
    music: { feel: 'bossa', bpm: 128, root: 57, scale: 'major', progression: [1, 4, 0, 0] },
    tracks: [{ title: 'Mar Abierto', duration: 244 }, { title: 'Alfama', duration: 228 }, { title: 'Saudade de Domingo', duration: 263 }, { title: 'Tejo', duration: 219 }, { title: 'Luz de Inverno', duration: 251 }, { title: 'Volta', duration: 236 }],
    linerNotes: 'Recorded in Lisbon and Rio across two summers.',
    credits: [['Guitar, vocals', 'Sol Arden'], ['Produced by', 'Sol Arden']],
    variants: [
      { id: 'black', name: 'Classic Black', disc: '#141110', style: 'solid', editionSize: 800, sold: 96, price: 2900 },
      { id: 'atlantic', name: 'Atlantic', disc: '#2f6f8f', disc2: '#e0b24a', style: 'marble', editionSize: 300, sold: 71, price: 3500 },
    ],
    firstPress: { open: false, distinctOwners: 0 },
  },
];

// ---------------------------------------------------------------- the demo collector

export interface DemoCopy {
  id: string;
  releaseId: string;
  variantId: string;
  serial: number;
  sealed: boolean;
  playCount: number;
  acquiredAt: string;
  firstPress?: { reason: 'first_24_hours' | 'first_100_owners'; qualifiedAt: string; sequence: number };
  provenance: { owner: string; date: string; type: 'purchase' | 'pre_order' | 'resale' | 'gift' }[];
}

export const INITIAL_COLLECTION: DemoCopy[] = [
  { id: 'c1', releaseId: 'small-hours', variantId: 'amber-smoke', serial: 42, sealed: false, playCount: 37, acquiredAt: '2026-04-17',
    firstPress: { reason: 'first_24_hours', qualifiedAt: '2026-04-17', sequence: 38 }, provenance: [{ owner: 'You', date: '2026-04-17', type: 'purchase' }] },
  { id: 'c2', releaseId: 'harbor-lights', variantId: 'sea-glass', serial: 118, sealed: true, playCount: 0, acquiredAt: '2026-11-22',
    firstPress: { reason: 'first_100_owners', qualifiedAt: '2026-11-22', sequence: 71 }, provenance: [{ owner: 'You', date: '2026-11-22', type: 'purchase' }] },
  { id: 'c3', releaseId: 'afterglow-country', variantId: 'black', serial: 1203, sealed: false, playCount: 12, acquiredAt: '2026-02-08',
    provenance: [{ owner: 'Collector #4821', date: '2025-09-19', type: 'purchase' }, { owner: 'You', date: '2026-02-08', type: 'resale' }] },
  { id: 'c4', releaseId: 'static-on-the-line', variantId: 'red', serial: 311, sealed: false, playCount: 5, acquiredAt: '2026-06-12',
    firstPress: { reason: 'first_24_hours', qualifiedAt: '2026-06-12', sequence: 54 }, provenance: [{ owner: 'You', date: '2026-06-12', type: 'purchase' }] },
  { id: 'c5', releaseId: 'copper-and-rain', variantId: 'copper', serial: 77, sealed: false, playCount: 21, acquiredAt: '2026-03-27',
    firstPress: { reason: 'first_24_hours', qualifiedAt: '2026-03-27', sequence: 66 }, provenance: [{ owner: 'You', date: '2026-03-27', type: 'purchase' }] },
  { id: 'c6', releaseId: 'blue-hour-sessions', variantId: 'midnight-blue', serial: 560, sealed: false, playCount: 48, acquiredAt: '2025-01-03',
    provenance: [{ owner: 'You', date: '2025-01-03', type: 'gift' }] },
  { id: 'c7', releaseId: 'signal-garden', variantId: 'phosphor', serial: 204, sealed: true, playCount: 0, acquiredAt: '2026-09-02',
    provenance: [{ owner: 'You', date: '2026-09-02', type: 'purchase' }] },
  { id: 'c8', releaseId: 'lanterns', variantId: 'lantern-gold', serial: 19, sealed: false, playCount: 9, acquiredAt: '2026-07-10',
    firstPress: { reason: 'first_24_hours', qualifiedAt: '2026-07-10', sequence: 12 }, provenance: [{ owner: 'You', date: '2026-07-10', type: 'purchase' }] },
  { id: 'c9', releaseId: 'low-orbit', variantId: 'clear', serial: 430, sealed: false, playCount: 3, acquiredAt: '2025-11-14',
    provenance: [{ owner: 'You', date: '2025-11-14', type: 'purchase' }] },
];

export interface DemoNotification {
  id: string;
  artistId: string;
  releaseId?: string;
  type: 'new_release' | 'pre_order_available' | 'premiere' | 'new_edition';
  title: string;
  body: string;
  date: string;
  read: boolean;
}

export const INITIAL_NOTIFICATIONS: DemoNotification[] = [
  { id: 'n1', artistId: 'odessa-rae', releaseId: 'slow-bloom', type: 'new_release', title: 'New single: Slow Bloom',
    body: 'The first song from Odessa Rae\'s next record. First Press is open for the first 100 collectors.', date: '2026-12-03', read: false },
  { id: 'n2', artistId: 'juniper-hale', releaseId: 'cartographer', type: 'pre_order_available', title: 'Pre-orders open: Cartographer',
    body: 'Juniper Hale\'s new album arrives February 14. Two editions, including the Topographic splatter.', date: '2026-11-30', read: false },
  { id: 'n3', artistId: 'theo-marchetti', type: 'premiere', title: 'Premiere tonight: Live from the Ember Room',
    body: 'An artist-authorized listening premiere of a new live set, for collectors of the quartet\'s records.', date: '2026-11-26', read: true },
];

export interface DemoListing {
  id: string;
  releaseId: string;
  variantId: string;
  serial: number;
  price: number;
  seller: string;
  playCount: number;
  firstPress: boolean;
  listedAt: string;
}

export const USED_LISTINGS: DemoListing[] = [
  { id: 'u1', releaseId: 'blue-hour-sessions', variantId: 'black', serial: 88, price: 6400, seller: 'Collector #2290', playCount: 61, firstPress: true, listedAt: '2026-11-28' },
  { id: 'u2', releaseId: 'small-hours', variantId: 'black', serial: 217, price: 2600, seller: 'Collector #0917', playCount: 14, firstPress: false, listedAt: '2026-12-01' },
  { id: 'u3', releaseId: 'afterglow-country', variantId: 'oxblood', serial: 45, price: 4100, seller: 'Collector #3378', playCount: 22, firstPress: true, listedAt: '2026-11-19' },
  { id: 'u4', releaseId: 'lanterns', variantId: 'bone', serial: 233, price: 2200, seller: 'Collector #5104', playCount: 4, firstPress: false, listedAt: '2026-12-02' },
  { id: 'u5', releaseId: 'copper-and-rain', variantId: 'rain', serial: 12, price: 5200, seller: 'Collector #0466', playCount: 9, firstPress: true, listedAt: '2026-11-24' },
];

// ---------------------------------------------------------------- helpers

export const artistById = (id: string) => ARTISTS.find((a) => a.id === id)!;
export const releaseById = (id: string) => RELEASES.find((r) => r.id === id)!;
export const variantOf = (r: DemoRelease, variantId: string) => r.variants.find((v) => v.id === variantId) ?? r.variants[0]!;
export const releasesBy = (artistId: string) => RELEASES.filter((r) => r.artistId === artistId);

export const FORMAT_LABEL: Record<DemoFormat, string> = { single: '7" Single', ep: '10" EP', album: '12" Album' };
export const FORMAT_SHORT: Record<DemoFormat, string> = { single: 'Single', ep: 'EP', album: 'Album' };

export const money = (cents: number) => `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
export const pad4 = (n: number) => String(n).padStart(4, '0');
export const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const fmtDate = (iso: string) =>
  new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
/** A record side: the tracks cut into one face of the disc. */
export interface DemoSide { label: string; start: number; tracks: DemoTrack[] }

/** Sides of a release: the first half of the running order on side A, the rest on B. */
export function sidesOf(r: DemoRelease): DemoSide[] {
  const half = Math.ceil(r.tracks.length / 2);
  return [
    { label: 'A', start: 0, tracks: r.tracks.slice(0, half) },
    { label: 'B', start: half, tracks: r.tracks.slice(half) },
  ].filter((side) => side.tracks.length > 0);
}
export function sideOfTrack(r: DemoRelease, track: number): DemoSide {
  const sides = sidesOf(r);
  return [...sides].reverse().find((side) => track >= side.start) ?? sides[0]!;
}
/** "A1", "B3"… */
export const trackCode = (r: DemoRelease, track: number) => {
  const side = sideOfTrack(r, track);
  return `${side.label}${track - side.start + 1}`;
};

export const totalDuration = (r: DemoRelease) => r.tracks.reduce((a, t) => a + t.duration, 0);
