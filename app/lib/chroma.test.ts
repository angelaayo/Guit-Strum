import { describe, it, expect } from "vitest";
import {
  pitchClassForFrequency,
  frequencyDataToChroma,
  noteStrength,
  bandBackgroundMagnitude,
} from "./chroma";

describe("pitchClassForFrequency", () => {
  it("maps reference pitches to the right pitch class (0 = C)", () => {
    expect(pitchClassForFrequency(440)).toBe(9); // A4
    expect(pitchClassForFrequency(261.63)).toBe(0); // C4
    expect(pitchClassForFrequency(82.41)).toBe(4); // E2 (low E)
    expect(pitchClassForFrequency(196.0)).toBe(7); // G3
  });

  it("is octave-invariant", () => {
    expect(pitchClassForFrequency(220)).toBe(pitchClassForFrequency(440));
  });

  it("returns -1 for a non-positive frequency", () => {
    expect(pitchClassForFrequency(0)).toBe(-1);
  });
});

describe("frequencyDataToChroma", () => {
  const SR = 44100;
  const FFT = 32768;
  const binHz = SR / FFT;

  // A spectrum that is -Infinity (silent) everywhere except the given bins.
  function spectrumWith(loudBins: Record<number, number>): Float32Array {
    const data = new Float32Array(FFT / 2).fill(-Infinity);
    for (const [bin, db] of Object.entries(loudBins)) data[Number(bin)] = db;
    return data;
  }

  it("puts a single loud tone in its own pitch class", () => {
    const bin = Math.round(440 / binHz); // ~A4
    const chroma = frequencyDataToChroma(spectrumWith({ [bin]: 0 }), SR, FFT);
    expect(chroma[9]).toBeGreaterThan(0); // A
    expect(chroma.reduce((a, b) => a + b, 0)).toBeCloseTo(chroma[9]); // nothing elsewhere
  });

  it("accumulates energy from multiple tones into their classes", () => {
    const cBin = Math.round(261.63 / binHz);
    const eBin = Math.round(329.63 / binHz);
    const gBin = Math.round(392.0 / binHz);
    const chroma = frequencyDataToChroma(
      spectrumWith({ [cBin]: 0, [eBin]: 0, [gBin]: 0 }),
      SR,
      FFT,
    );
    expect(chroma[0]).toBeGreaterThan(0); // C
    expect(chroma[4]).toBeGreaterThan(0); // E
    expect(chroma[7]).toBeGreaterThan(0); // G
    expect(chroma[1]).toBe(0); // C# untouched
  });

  it("ignores energy outside the guitar band", () => {
    const subBin = Math.round(40 / binHz); // 40 Hz, below MIN_FREQ
    const chroma = frequencyDataToChroma(spectrumWith({ [subBin]: 0 }), SR, FFT);
    expect(chroma.reduce((a, b) => a + b, 0)).toBe(0);
  });

  it("returns all zeros for a fully silent spectrum", () => {
    const chroma = frequencyDataToChroma(spectrumWith({}), SR, FFT);
    expect(chroma.every((v) => v === 0)).toBe(true);
  });

  describe("noteStrength", () => {
    it("finds energy at a note's fundamental and ignores other notes", () => {
      const e2 = Math.round(82.41 / binHz); // low E
      const spectrum = spectrumWith({ [e2]: 0 });
      expect(noteStrength(spectrum, SR, FFT, 40)).toBeGreaterThan(0); // E2 = MIDI 40
      expect(noteStrength(spectrum, SR, FFT, 45)).toBe(0); // A2 = MIDI 45, silent
    });

    it("is zero when the string's note is absent", () => {
      const chroma = spectrumWith({});
      expect(noteStrength(chroma, SR, FFT, 55)).toBe(0); // G3
    });
  });

  describe("bandBackgroundMagnitude (clap vs. tonal note)", () => {
    // A flat (broadband, clap-like) spectrum across the band at a fixed level.
    function flatSpectrum(db: number): Float32Array {
      const data = new Float32Array(FFT / 2).fill(-Infinity);
      const minBin = Math.floor(70 / binHz);
      const maxBin = Math.ceil(2000 / binHz);
      for (let i = minBin; i <= maxBin; i++) data[i] = db;
      return data;
    }

    it("flat broadband sound barely peaks above its own background", () => {
      const flat = flatSpectrum(-20);
      const bg = bandBackgroundMagnitude(flat, SR, FFT);
      const peak = noteStrength(flat, SR, FFT, 40); // E2
      // A clap: the 'peak' at any note is about the background — ratio ~1.
      expect(peak / bg).toBeLessThan(2);
    });

    it("a single plucked note towers over the background", () => {
      const e2 = Math.round(82.41 / binHz);
      const spectrum = flatSpectrum(-60); // quiet broadband floor
      spectrum[e2] = 0; // one strong tonal peak
      const bg = bandBackgroundMagnitude(spectrum, SR, FFT);
      const peak = noteStrength(spectrum, SR, FFT, 40);
      expect(peak / bg).toBeGreaterThan(4); // clears the peak-ratio gate
    });

    it("keeps every note detectable in a dense strum (median, not mean)", () => {
      // Six string fundamentals of a G chord struck together over a quiet floor.
      const spectrum = flatSpectrum(-60);
      const midis = [43, 47, 50, 55, 59, 67]; // G2 B2 D3 G3 B3 G4
      for (const m of midis) {
        const f = 440 * Math.pow(2, (m - 69) / 12);
        spectrum[Math.round(f / binHz)] = 0; // strong peaks
      }
      const bg = bandBackgroundMagnitude(spectrum, SR, FFT);
      // The background stays near the floor (peaks are a tiny minority of bins),
      // so each string's note still clears the peak-ratio gate.
      for (const m of midis) {
        expect(noteStrength(spectrum, SR, FFT, m) / bg).toBeGreaterThan(4);
      }
    });
  });
});
