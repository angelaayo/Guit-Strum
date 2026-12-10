// Minimum match score (chord-match.ts scoreChroma, 0..1) to count a strum as
// correct. The score is coverage × completeness: coverage is the fraction of
// detected pitch-class energy sitting on the chord's tones (rejects noise and
// wrong notes), completeness is the fraction of the chord's distinct tones that
// are actually sounding (rejects "missed a string / played a partial chord").
// A clean, complete chord lands high; a dyad standing in for a triad or flat
// noise lands low. Tune against live play: raise toward 0.6 if matching still
// feels too easy, lower toward 0.4 if genuine chords get rejected.
export const CORRECT_CONFIDENCE_THRESHOLD = 0.5;

// A chord tone counts as "present" when it carries at least this share of the
// chord's on-tone energy. A genuinely played (even quiet) string clears this; a
// string you missed shows only faint harmonic bleed and stays below it. Raise
// if partial chords still pass; lower if complete chords read as incomplete.
export const MIN_TONE_SHARE = 0.12;

// How many consecutive passing frames (~120 ms each) before a strum counts. A
// held chord easily sustains; a fleeting spike from talking or a bump does not.
export const MATCH_SUSTAIN_FRAMES = 2;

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
// STRING_HELD_FRACTION) if strings you are playing read as missing.
export const STRING_PEAK_RATIO = 4;
export const STRING_HELD_FRACTION = 0.3;
export const INCORRECT_CONFIDENCE_THRESHOLD = 0.60; // matches Python's floor — anything reported at all is at least this confident
