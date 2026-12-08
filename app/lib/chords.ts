import type { Chord } from "./chord-data";

export function getRandomChord(pool: Chord[], exclude?: string): Chord {
  const options = exclude ? pool.filter((c) => c.id !== exclude) : pool;
  const source = options.length ? options : pool;
  const index = Math.floor(Math.random() * source.length);
  return source[index];
}

// Practice structure for the Play picker: three difficulty tiers, each holding
// several small sub-groups (5-10 related chords). A chord belongs to one group
// via its `group` field in chord-data.ts; the tier is the group's `tier`.

export type Tier = "beginner" | "intermediate" | "advanced";

export interface TierInfo {
  id: Tier;
  label: string;
  tagline: string;
}

export interface ChordGroup {
  id: string;
  label: string;
  tier: Tier;
  blurb: string;
}

export const tiers: TierInfo[] = [
  { id: "beginner", label: "Beginner", tagline: "Open chords & first shapes" },
  { id: "intermediate", label: "Intermediate", tagline: "Barre chords & sevenths" },
  { id: "advanced", label: "Advanced", tagline: "Movable shapes up the neck" },
];

export const chordGroups: ChordGroup[] = [
  // Beginner
  { id: "beg-open-majors", label: "Open Majors", tier: "beginner", blurb: "The five essential open major shapes." },
  { id: "beg-open-minors-sus", label: "Open Minors & Suspended", tier: "beginner", blurb: "Open minor shapes plus sus2/sus4 colour chords." },
  { id: "beg-7ths", label: "Beginner 7ths", tier: "beginner", blurb: "Easy dominant and minor sevenths in open position." },
  { id: "beg-maj7-power", label: "Easy Maj7 & Power", tier: "beginner", blurb: "Mellow major sevenths and your first power chords." },
  // Intermediate
  { id: "int-first-barre", label: "First Barre Chords", tier: "intermediate", blurb: "The movable E- and A-shape barres down low." },
  { id: "int-7ths", label: "Seventh Chords", tier: "intermediate", blurb: "Dominant, minor and major sevenths across the neck." },
  { id: "int-power", label: "Power Chords", tier: "intermediate", blurb: "Movable fifth shapes up the neck." },
  // Advanced
  { id: "adv-barre-majors", label: "Barre Majors (Up the Neck)", tier: "advanced", blurb: "Full barre majors from C# to G#." },
  { id: "adv-barre-minors", label: "Barre Minors", tier: "advanced", blurb: "Movable minor barres all over the fretboard." },
  { id: "adv-7ths-dim", label: "Advanced 7ths & Diminished", tier: "advanced", blurb: "Tricky sevenths and a diminished shape." },
];

/** The fully-random "All Chords" set keeps a reserved id, not a real group. */
export const ALL_MODE_ID = "all";

export function getGroupById(id: string): ChordGroup | undefined {
  return chordGroups.find((g) => g.id === id);
}

export function getGroupsForTier(tier: Tier): ChordGroup[] {
  return chordGroups.filter((g) => g.tier === tier);
}
