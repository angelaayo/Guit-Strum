import { describe, it, expect } from "vitest";
import { pitchClassForFrequency, frequencyDataToChroma } from "./chroma";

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
});
