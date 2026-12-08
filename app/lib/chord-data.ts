// Static chord catalog. This is reference data, not per-user state, so it lives
// in code: adding a chord is a one-line entry below — no DB re-seed. Per-user
// progress (ChordMastery) stays in Postgres and is merged in by chord-queries.ts.
//
// Chord shapes are stored in canonical right-handed string order:
//   low E, A, D, G, B, high E.
// The diagram component reverses these for a left-handed user's display.
//
// `frets` are ABSOLUTE fret numbers (0 = open, -1 = muted). This keeps the
// matcher correct: chord-match.ts maps STANDARD_TUNING[i] + frets[i] to a pitch.
// `baseFret` is only a display hint for the diagram — the lowest fret of the
// 4-fret window to draw. Open/first-position chords use 1 (the nut); movable
// shapes up the neck set it higher (e.g. a barre at fret 4 -> baseFret 4).
// `group` ties the chord to a practice set in the Play picker (see chords.ts).

export type ChordDifficulty = "beginner" | "intermediate" | "advanced";

export interface Chord {
  id: string;
  name: string;
  family: string;
  difficulty: ChordDifficulty;
  frets: number[]; // 6 entries, low-E to high-E; 0 = open, -1 = muted
  fingers: number[]; // not currently rendered; kept to mirror the old schema
  isBarre: boolean;
  barreFret: number | null;
  barreStart: number | null;
  barreEnd: number | null;
  baseFret: number; // lowest fret shown in the diagram window (1 = nut)
  group: string; // practice-set id (see chordGroups in chords.ts)
}

// One-line chord definition. Pass `barreFret` for a barre chord (the diagram
// infers which strings the barre spans from the frets). `baseFret` defaults to
// the barre fret, else 1 — override it only for a non-barre shape played up the
// neck (e.g. a movable power chord).
function chord(c: {
  id: string;
  name: string;
  family: string;
  difficulty: ChordDifficulty;
  frets: number[];
  group: string;
  barreFret?: number;
  baseFret?: number;
}): Chord {
  return {
    id: c.id,
    name: c.name,
    family: c.family,
    difficulty: c.difficulty,
    frets: c.frets,
    fingers: [],
    isBarre: c.barreFret != null,
    barreFret: c.barreFret ?? null,
    barreStart: null,
    barreEnd: null,
    baseFret: c.baseFret ?? c.barreFret ?? 1,
    group: c.group,
  };
}

export const chords: Chord[] = [
  // ----- Major (open & barre) -----
  chord({ id: "a-major-open", name: "A Major", family: "A", difficulty: "beginner", frets: [-1, 0, 2, 2, 2, 0], group: "beg-open-majors" }),
  chord({ id: "b-major-barre", name: "B Major", family: "B", difficulty: "intermediate", frets: [-1, 2, 4, 4, 4, 2], barreFret: 2, group: "int-first-barre" }),
  chord({ id: "c-major-open", name: "C Major", family: "C", difficulty: "beginner", frets: [-1, 3, 2, 0, 1, 0], group: "beg-open-majors" }),
  chord({ id: "c-sharp-major-barre", name: "C# Major", family: "C#", difficulty: "advanced", frets: [-1, 4, 6, 6, 6, 4], barreFret: 4, group: "adv-barre-majors" }),
  chord({ id: "d-major-open", name: "D Major", family: "D", difficulty: "beginner", frets: [-1, -1, 0, 2, 3, 2], group: "beg-open-majors" }),
  chord({ id: "e-flat-major-barre", name: "Eb Major", family: "Eb", difficulty: "advanced", frets: [-1, 6, 8, 8, 8, 6], barreFret: 6, group: "adv-barre-majors" }),
  chord({ id: "e-major-open", name: "E Major", family: "E", difficulty: "beginner", frets: [0, 2, 2, 1, 0, 0], group: "beg-open-majors" }),
  chord({ id: "f-major-barre", name: "F Major", family: "F", difficulty: "advanced", frets: [1, 3, 3, 2, 1, 1], barreFret: 1, group: "adv-barre-majors" }),
  chord({ id: "f-sharp-major-barre", name: "F# Major", family: "F#", difficulty: "advanced", frets: [2, 4, 4, 3, 2, 2], barreFret: 2, group: "adv-barre-majors" }),
  chord({ id: "g-major-open", name: "G Major", family: "G", difficulty: "beginner", frets: [3, 2, 0, 0, 0, 3], group: "beg-open-majors" }),
  chord({ id: "g-sharp-major-barre", name: "G# Major", family: "G#", difficulty: "advanced", frets: [4, 6, 6, 5, 4, 4], barreFret: 4, group: "adv-barre-majors" }),
  chord({ id: "bb-major-barre", name: "Bb Major", family: "Bb", difficulty: "intermediate", frets: [-1, 1, 3, 3, 3, 1], barreFret: 1, group: "int-first-barre" }),

  // ----- Minor (open & barre) -----
  chord({ id: "a-minor-open", name: "A Minor", family: "Am", difficulty: "beginner", frets: [-1, 0, 2, 2, 1, 0], group: "beg-open-minors-sus" }),
  chord({ id: "b-flat-minor-barre", name: "Bb Minor", family: "Bbm", difficulty: "intermediate", frets: [-1, 1, 3, 3, 2, 1], barreFret: 1, group: "int-first-barre" }),
  chord({ id: "b-minor-barre", name: "B Minor", family: "Bm", difficulty: "intermediate", frets: [-1, 2, 4, 4, 3, 2], barreFret: 2, group: "int-first-barre" }),
  chord({ id: "c-minor-barre", name: "C Minor", family: "Cm", difficulty: "advanced", frets: [-1, 3, 5, 5, 4, 3], barreFret: 3, group: "adv-barre-minors" }),
  chord({ id: "c-sharp-minor-barre", name: "C# Minor", family: "C#m", difficulty: "advanced", frets: [-1, 4, 6, 6, 5, 4], barreFret: 4, group: "adv-barre-minors" }),
  chord({ id: "d-minor-open", name: "D Minor", family: "Dm", difficulty: "beginner", frets: [-1, -1, 0, 2, 3, 1], group: "beg-open-minors-sus" }),
  chord({ id: "e-flat-minor-barre", name: "Eb Minor", family: "Ebm", difficulty: "advanced", frets: [-1, 6, 8, 8, 7, 6], barreFret: 6, group: "adv-barre-minors" }),
  chord({ id: "e-minor-open", name: "E Minor", family: "Em", difficulty: "beginner", frets: [0, 2, 2, 0, 0, 0], group: "beg-open-minors-sus" }),
  chord({ id: "f-minor-barre", name: "F Minor", family: "Fm", difficulty: "advanced", frets: [1, 3, 3, 1, 1, 1], barreFret: 1, group: "adv-barre-minors" }),
  chord({ id: "f-sharp-minor-barre", name: "F# Minor", family: "F#m", difficulty: "advanced", frets: [2, 4, 4, 2, 2, 2], barreFret: 2, group: "adv-barre-minors" }),
  chord({ id: "g-minor-barre", name: "G Minor", family: "Gm", difficulty: "advanced", frets: [3, 5, 5, 3, 3, 3], barreFret: 3, group: "adv-barre-minors" }),
  chord({ id: "g-sharp-minor-barre", name: "G# Minor", family: "G#m", difficulty: "advanced", frets: [4, 6, 6, 4, 4, 4], barreFret: 4, group: "adv-barre-minors" }),

  // ----- Dominant 7 -----
  chord({ id: "a-dominant-7", name: "A Dominant 7", family: "A7", difficulty: "beginner", frets: [-1, 0, 2, 0, 2, 0], group: "beg-7ths" }),
  chord({ id: "b-dominant-7", name: "B Dominant 7", family: "B7", difficulty: "intermediate", frets: [-1, 2, 1, 2, 0, 2], group: "int-7ths" }),
  chord({ id: "c-dominant-7", name: "C Dominant 7", family: "C7", difficulty: "intermediate", frets: [-1, 3, 2, 3, 1, 0], group: "int-7ths" }),
  chord({ id: "d-dominant-7", name: "D Dominant 7", family: "D7", difficulty: "beginner", frets: [-1, -1, 0, 2, 1, 2], group: "beg-7ths" }),
  chord({ id: "e-dominant-7", name: "E Dominant 7", family: "E7", difficulty: "beginner", frets: [0, 2, 0, 1, 0, 0], group: "beg-7ths" }),
  chord({ id: "f-dominant-7", name: "F Dominant 7", family: "F7", difficulty: "advanced", frets: [1, 3, 1, 2, 1, 1], barreFret: 1, group: "adv-7ths-dim" }),
  chord({ id: "g-dominant-7", name: "G Dominant 7", family: "G7", difficulty: "beginner", frets: [3, 2, 0, 0, 0, 1], group: "beg-7ths" }),
  chord({ id: "bb-dominant-7", name: "Bb Dominant 7", family: "Bb7", difficulty: "intermediate", frets: [-1, 1, 3, 1, 3, 1], barreFret: 1, group: "int-7ths" }),

  // ----- Major 7 -----
  chord({ id: "a-major-7", name: "A Major 7", family: "Amaj7", difficulty: "intermediate", frets: [-1, 0, 2, 1, 2, 0], group: "int-7ths" }),
  chord({ id: "c-major-7", name: "C Major 7", family: "Cmaj7", difficulty: "beginner", frets: [-1, 3, 2, 0, 0, 0], group: "beg-maj7-power" }),
  chord({ id: "d-major-7", name: "D Major 7", family: "Dmaj7", difficulty: "intermediate", frets: [-1, -1, 0, 2, 2, 2], group: "int-7ths" }),
  chord({ id: "e-major-7", name: "E Major 7", family: "Emaj7", difficulty: "intermediate", frets: [0, 2, 1, 1, 0, 0], group: "int-7ths" }),
  chord({ id: "f-major-7", name: "F Major 7", family: "Fmaj7", difficulty: "beginner", frets: [-1, -1, 3, 2, 1, 0], group: "beg-maj7-power" }),
  chord({ id: "g-major-7", name: "G Major 7", family: "Gmaj7", difficulty: "intermediate", frets: [3, 2, 0, 0, 0, 2], group: "int-7ths" }),

  // ----- Minor 7 -----
  chord({ id: "a-minor-7", name: "A Minor 7", family: "Am7", difficulty: "beginner", frets: [-1, 0, 2, 0, 1, 0], group: "beg-7ths" }),
  chord({ id: "b-minor-7", name: "B Minor 7", family: "Bm7", difficulty: "intermediate", frets: [-1, 2, 0, 2, 0, 2], group: "int-7ths" }),
  chord({ id: "c-minor-7", name: "C Minor 7", family: "Cm7", difficulty: "advanced", frets: [-1, 3, 5, 3, 4, 3], barreFret: 3, group: "adv-7ths-dim" }),
  chord({ id: "d-minor-7", name: "D Minor 7", family: "Dm7", difficulty: "intermediate", frets: [-1, -1, 0, 2, 1, 1], group: "int-7ths" }),
  chord({ id: "e-minor-7", name: "E Minor 7", family: "Em7", difficulty: "beginner", frets: [0, 2, 0, 0, 0, 0], group: "beg-7ths" }),
  chord({ id: "f-minor-7", name: "F Minor 7", family: "Fm7", difficulty: "advanced", frets: [1, 3, 1, 1, 1, 1], barreFret: 1, group: "adv-7ths-dim" }),
  chord({ id: "g-minor-7", name: "G Minor 7", family: "Gm7", difficulty: "advanced", frets: [3, 5, 3, 3, 3, 3], barreFret: 3, group: "adv-7ths-dim" }),

  // ----- Suspended -----
  chord({ id: "a-sus2", name: "A Suspended 2", family: "Asus2", difficulty: "beginner", frets: [-1, 0, 2, 2, 0, 0], group: "beg-open-minors-sus" }),
  chord({ id: "a-sus4", name: "A Suspended 4", family: "Asus4", difficulty: "beginner", frets: [-1, 0, 2, 2, 3, 0], group: "beg-open-minors-sus" }),
  chord({ id: "d-sus2", name: "D Suspended 2", family: "Dsus2", difficulty: "beginner", frets: [-1, -1, 0, 2, 3, 0], group: "beg-open-minors-sus" }),
  chord({ id: "d-sus4", name: "D Suspended 4", family: "Dsus4", difficulty: "beginner", frets: [-1, -1, 0, 2, 3, 3], group: "beg-open-minors-sus" }),
  chord({ id: "e-sus4", name: "E Suspended 4", family: "Esus4", difficulty: "beginner", frets: [0, 2, 2, 2, 0, 0], group: "beg-open-minors-sus" }),

  // ----- Power chords (5) -----
  chord({ id: "e-5", name: "E Power Chord", family: "E5", difficulty: "beginner", frets: [0, 2, 2, -1, -1, -1], group: "beg-maj7-power" }),
  chord({ id: "a-5", name: "A Power Chord", family: "A5", difficulty: "beginner", frets: [-1, 0, 2, 2, -1, -1], group: "beg-maj7-power" }),
  chord({ id: "d-5", name: "D Power Chord", family: "D5", difficulty: "beginner", frets: [-1, -1, 0, 2, 3, -1], group: "beg-maj7-power" }),
  chord({ id: "f-5", name: "F Power Chord", family: "F5", difficulty: "intermediate", frets: [1, 3, 3, -1, -1, -1], group: "int-power" }),
  chord({ id: "g-5", name: "G Power Chord", family: "G5", difficulty: "intermediate", frets: [3, 5, 5, -1, -1, -1], baseFret: 3, group: "int-power" }),
  chord({ id: "b-5", name: "B Power Chord", family: "B5", difficulty: "intermediate", frets: [-1, 2, 4, 4, -1, -1], baseFret: 2, group: "int-power" }),

  // ----- Diminished -----
  chord({ id: "b-diminished", name: "B Diminished", family: "Bdim", difficulty: "advanced", frets: [-1, 2, 3, 4, 3, -1], group: "adv-7ths-dim" }),
];

/** Catalog lookup by id. */
export function getChordById(id: string): Chord | undefined {
  return chords.find((c) => c.id === id);
}
