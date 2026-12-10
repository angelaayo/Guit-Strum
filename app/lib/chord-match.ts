// Turns the recognizer's detected notes into a match against a target chord's
// fret shape. The recognizer sends an 88-length activation array where index i
// corresponds to MIDI note 21 + i (A0). The chord decision is made on pitch
// classes (octave-robust); per-string results keep exact octaves for feedback.

// Open-string MIDI notes for standard tuning, low-E to high-E (E A D G B E).
export const STANDARD_TUNING = [40, 45, 50, 55, 59, 64];

// The recognizer's note profile starts at MIDI 21 (A0).
const NOTE_BASE_MIDI = 21;

// How strong a note must be to count as "held" on its string. SVM-era value is
// gone; this is a first guess to be tuned against real recordings.
const PER_STRING_FLOOR = 0.1;

export interface StringResult {
  stringIndex: number; // 0 = low E ... 5 = high E
  expected: number | null; // expected MIDI note, or null if the string is muted
  strength: number; // detected activation at that exact note (0 if absent)
  held: boolean; // strength is above PER_STRING_FLOOR
}

export interface ChordMatch {
  score: number; // 0..1 fraction of detected pitch-class energy landing on the chord's tones
  strings: StringResult[];
}

/** Expected MIDI note for each strummed string; muted strings (fret < 0) are omitted. */
export function fretsToNotes(frets: number[]): number[] {
  const notes: number[] = [];
  for (let i = 0; i < frets.length; i++) {
    if (frets[i] < 0) continue; // muted string
    notes.push(STANDARD_TUNING[i] + frets[i]);
  }
  return notes;
}

/** Activation of a specific MIDI note in the 88-length profile (0 if out of range). */
function activationAt(notes: number[], midi: number): number {
  const idx = midi - NOTE_BASE_MIDI;
  return idx >= 0 && idx < notes.length ? notes[idx] : 0;
}

/** Fold the 88-note profile into a 12-bin pitch-class vector (0 = C). */
function pitchClassProfile(notes: number[]): number[] {
  const pc = new Array(12).fill(0);
  for (let i = 0; i < notes.length; i++) {
    pc[(NOTE_BASE_MIDI + i) % 12] += notes[i];
  }
  return pc;
}

/**
 * Chroma coverage: the fraction of the detected pitch-class energy that lands on
 * the chord's tones. `target` is a 12-bin mask (1 = chord tone, 0 = not).
 *
 * This is deliberately tolerant, the way a real chord trainer (e.g. GuitarTuna)
 * is: extra energy spilling onto non-chord classes — overtones, ringing strings,
 * neighbouring notes — only dilutes the fraction rather than tanking it, and one
 * weak or missing tone still leaves most of the energy on-chord. What it is NOT
 * tolerant of is flat, broadband sound (talking, hum, room noise): that spreads
 * energy evenly across all 12 classes, so an N-tone chord captures only ~N/12 of
 * it (≈0.25 for a triad) — comfortably below the pass threshold.
 */
function coverage(detected: number[], target: number[]): number {
  let total = 0;
  let onChord = 0;
  for (let pc = 0; pc < 12; pc++) {
    total += detected[pc];
    if (target[pc]) onChord += detected[pc];
  }
  if (total <= 0) return 0;
  return onChord / total;
}

/** Build a 12-bin mask (1 = chord tone) from a chord's fret shape. */
function targetMask(frets: number[]): number[] {
  const mask = new Array(12).fill(0);
  for (const midi of fretsToNotes(frets)) mask[midi % 12] = 1;
  return mask;
}

/**
 * Score a 12-bin chroma vector (e.g. from the on-device FFT path in chroma.ts)
 * against a chord's fret shape. The chroma is already pitch-class folded, so
 * there is no per-string feedback.
 *
 * score = coverage × completeness:
 *  - coverage    — fraction of the detected energy sitting on the chord's tones.
 *                  Rejects broadband noise and wrong notes.
 *  - completeness — fraction of the chord's distinct tones that are actually
 *                  present (each carrying at least `minToneShare` of the on-tone
 *                  energy). Rejects partial chords — a dyad standing in for a
 *                  triad, or a missed string that drops a note entirely.
 */
export function scoreChroma(
  chroma: number[],
  frets: number[],
  minToneShare = 0,
): number {
  const mask = targetMask(frets);

  let total = 0;
  let onChord = 0;
  for (let pc = 0; pc < 12; pc++) {
    total += chroma[pc];
    if (mask[pc]) onChord += chroma[pc];
  }
  if (total <= 0 || onChord <= 0) return 0;
  const cover = onChord / total;

  let tones = 0;
  let present = 0;
  for (let pc = 0; pc < 12; pc++) {
    if (!mask[pc]) continue;
    tones++;
    if (chroma[pc] / onChord >= minToneShare) present++;
  }
  const completeness = tones > 0 ? present / tones : 0;

  return cover * completeness;
}

/**
 * Score how well a detected note profile matches a target chord's fret shape.
 * `notes` is the recognizer's 88-length activation array (index i -> MIDI 21 + i).
 * `frets` is the chord's per-string fret array (6 strings, -1 = muted).
 */
export function matchChord(notes: number[], frets: number[]): ChordMatch {
  // Chord decision: chroma coverage over pitch classes. Octave-robust (folded to
  // 12 bins), tolerant of harmonic spill and uneven string energy the way a real
  // chord trainer is, yet still immune to the broadband-noise floor that let any
  // sound clear the threshold (flat noise captures only ~N/12 of its energy).
  const detectedPC = pitchClassProfile(notes);
  const score = coverage(detectedPC, targetMask(frets));

  // Per-string feedback uses exact-octave activation. This is the flaky part
  // (octave confusion), so it is reported but does not gate correctness.
  const strings: StringResult[] = frets.map((fret, i) => {
    if (fret < 0) {
      return { stringIndex: i, expected: null, strength: 0, held: false };
    }
    const midi = STANDARD_TUNING[i] + fret;
    const strength = activationAt(notes, midi);
    return { stringIndex: i, expected: midi, strength, held: strength >= PER_STRING_FLOOR };
  });

  return { score, strings };
}
