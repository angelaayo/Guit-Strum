// On-device chroma: turn an FFT magnitude spectrum straight into a 12-bin
// pitch-class (chroma) vector, the way a lightweight chord trainer like
// GuitarTuna does — no neural transcription and no server round-trip. Every
// frequency bin in the guitar's range is folded onto its pitch class and its
// energy summed there. The result feeds the same coverage matcher the
// recognizer path uses (see scoreChroma in chord-match.ts).

// Guitar band: just below low E (E2 ≈ 82 Hz) up through a few harmonics above
// the highest fretted notes. Energy outside this range is almost all noise.
const MIN_FREQ = 70;
const MAX_FREQ = 2000;

/** Pitch class (0 = C) nearest to a frequency, or -1 for a non-positive freq. */
export function pitchClassForFrequency(freq: number): number {
  if (freq <= 0) return -1;
  const midi = Math.round(69 + 12 * Math.log2(freq / 440));
  return ((midi % 12) + 12) % 12;
}

/**
 * Fold an FFT magnitude spectrum into a 12-bin chroma vector.
 *
 * `dbData` is what `AnalyserNode.getFloatFrequencyData` writes: per-bin
 * magnitude in decibels, with silent bins at -Infinity. Only bins whose
 * frequency falls in the guitar band contribute; each is converted from dB to a
 * linear amplitude and added to its pitch-class bin.
 */
export function frequencyDataToChroma(
  dbData: Float32Array,
  sampleRate: number,
  fftSize: number,
): number[] {
  const chroma = new Array(12).fill(0);
  const binHz = sampleRate / fftSize;
  if (!(binHz > 0)) return chroma;

  const minBin = Math.max(1, Math.floor(MIN_FREQ / binHz));
  const maxBin = Math.min(dbData.length - 1, Math.ceil(MAX_FREQ / binHz));
  for (let i = minBin; i <= maxBin; i++) {
    const db = dbData[i];
    if (!Number.isFinite(db)) continue; // -Infinity = silent bin
    const mag = Math.pow(10, db / 20); // dB -> linear amplitude
    const pc = pitchClassForFrequency(i * binHz);
    if (pc >= 0) chroma[pc] += mag;
  }
  return chroma;
}
