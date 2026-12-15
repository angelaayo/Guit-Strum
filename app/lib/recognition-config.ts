// Minimum coverage (fraction of detected pitch-class energy sitting on the
// chord's tones) to count a strum as correct. This is the noise / wrong-note
// gate: flat noise lands ~0.25, a mostly-wrong chord lands low, a clean chord
// lands high. Completeness ("are all the chord's strings ringing?") is handled
// separately by the per-string detector in useChordDetector, so this only has
// to catch extra/wrong energy. Raise toward 0.6 if matching feels too easy,
// lower toward 0.4 if clean chords get rejected.
export const CORRECT_CONFIDENCE_THRESHOLD = 0.5;

// A chord tone counts as "present" when it carries at least this share of the
// chord's on-tone energy. A genuinely played (even quiet) string clears this; a
// string you missed shows only faint harmonic bleed and stays below it. Raise
// if partial chords still pass; lower if complete chords read as incomplete.
export const MIN_TONE_SHARE = 0.12;

// Strum detection. A chord counts only when its notes arrive *together* (a
// strum), not when they pile up from plucking strings one at a time and letting
// them ring. We watch how many of the chord's tones newly cross into "present"
// in a single frame: a strum lights several at once, a pluck only one.
//   STRUM_MIN_SIMULTANEOUS — tones that must newly appear in one frame to open
//     a strum window. 2 means at least two strings struck at the same moment.
//   STRUM_WINDOW_FRAMES — how long (~120 ms each) the strum stays "live" after
//     that, giving a fast strum a moment to complete the chord.
//   STRUM_MIN_RMS — a strum frame must be at least this loud, so quiet decaying
//     ring doesn't count as a fresh strike.
export const STRUM_MIN_SIMULTANEOUS = 2;
export const STRUM_WINDOW_FRAMES = 3;
export const STRUM_MIN_RMS = 0.03;

// A gap longer than this between mic frames (i.e. a beat of silence) ends the
// current strum "episode", re-arming detection so the next strum can score.
export const REARM_GAP_MS = 250;

// Per-string hint only (never gates correctness). A string counts as "ringing"
// when BOTH hold:
//  - its note energy is a real tonal peak — at least STRING_PEAK_RATIO times the
//    spectrum's background level. This rejects broadband sound (a clap, a thump,
//    typing), which is flat and never peaks here.
//  - it is at least STRING_HELD_FRACTION of the loudest string in the strum, so
//    faint bleed from other strings doesn't light it up.
// Raise STRING_PEAK_RATIO if noise still lights strings; lower it (or
// STRING_HELD_FRACTION) if strings you are playing read as missing. The held
// fraction is intentionally lenient so a lone quiet string — e.g. the single
// open D in a G chord, surrounded by three G strings — still registers rather
// than being drowned out.
export const STRING_PEAK_RATIO = 4;
export const STRING_HELD_FRACTION = 0.18;
export const INCORRECT_CONFIDENCE_THRESHOLD = 0.60; // matches Python's floor — anything reported at all is at least this confident
