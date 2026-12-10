// Minimum match score (chord-match.ts, 0..1 chroma coverage) to count a strum as
// correct — the fraction of detected pitch-class energy sitting on the chord's
// tones. Flat noise (talking, hum) only reaches ~N/12 ≈ 0.25 for a triad, while
// a real chord lands ~0.6–0.8, so 0.5 clears noise with room to spare without
// demanding a textbook-perfect strum. Tune against live play: raise toward
// 0.6 if matching feels too easy, lower toward 0.4 if genuine chords get rejected.
export const CORRECT_CONFIDENCE_THRESHOLD = 0.5;
export const INCORRECT_CONFIDENCE_THRESHOLD = 0.60; // matches Python's floor — anything reported at all is at least this confident
