// Minimum match score (chord-match.ts, 0..1 correlation) to count a strum as
// correct. The old 0.45 sat *below* the ~0.5 cosine noise floor, so talking
// passed; now the score is a mean-centered correlation where noise lands near 0
// and a real chord peaks high, so this threshold actually bites. Start at 0.5
// and tune against live recordings: raise it if matching still feels too easy,
// lower it if genuine chords get rejected.
export const CORRECT_CONFIDENCE_THRESHOLD = 0.5;
export const INCORRECT_CONFIDENCE_THRESHOLD = 0.60; // matches Python's floor — anything reported at all is at least this confident
