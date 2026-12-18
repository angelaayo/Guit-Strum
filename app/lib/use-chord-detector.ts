"use client";

import { useEffect, useRef, useState } from "react";
import { STANDARD_TUNING } from "./chord-match";
import {
  bandBackgroundMagnitude,
  frequencyDataToChroma,
  noteStrength,
} from "./chroma";
import {
  CORRECT_CONFIDENCE_THRESHOLD,
  STRUM_MIN_SIMULTANEOUS,
  STRUM_WINDOW_FRAMES,
  STRUM_MIN_RMS,
  REARM_GAP_MS,
  STRING_PEAK_RATIO,
  STRING_HELD_FRACTION,
} from "./recognition-config";

// Per-string state for the live diagram hint.
export type StringFeedback = "idle" | "muted" | "detected" | "missing";

function initialStates(frets: number[]): StringFeedback[] {
  return frets.map((f) => (f < 0 ? "muted" : "idle"));
}

// Distinct pitch classes (0–11) a chord's fret shape sounds.
function chordPitchClasses(frets: number[]): number[] {
  const set = new Set<number>();
  frets.forEach((fret, i) => {
    if (fret >= 0) set.add((STANDARD_TUNING[i] + fret) % 12);
  });
  return [...set];
}

/**
 * Turns a stream of raw mic FFT frames into (a) a debounced "matched" decision
 * for one target chord and (b) a live per-string hint showing which notes are
 * ringing.
 *
 * A chord counts only on a *strum*: all of its distinct notes must be sounding
 * AND they must have arrived together (several crossing into "present" in one
 * frame), not accumulated from plucking strings one at a time while earlier
 * ones keep ringing. It fires `onMatch` once per strum; the next match needs a
 * beat of silence (the re-arm gap) or a new chord first.
 *
 * Misses are deliberately NOT reported per frame: the mic loop runs several
 * times a second, so recording an attempt on every non-matching frame would
 * flood the stats. Callers record a miss on their own terms (e.g. on Skip).
 */
export function useChordDetector(
  frets: number[],
  onMatch: () => void,
): {
  confidence: number | null;
  strings: StringFeedback[];
  handleFrame: (
    dbData: Float32Array,
    sampleRate: number,
    fftSize: number,
    rms: number,
  ) => void;
  handleSilence: () => void;
} {
  const [confidence, setConfidence] = useState<number | null>(null);
  const [strings, setStrings] = useState<StringFeedback[]>(() =>
    initialStates(frets),
  );

  const matchedRef = useRef(false);
  const lastFrameRef = useRef(0);
  const clearedRef = useRef(true);
  const prevTonesRef = useRef(0); // bitmask of chord tones present last frame
  const strumWindowRef = useRef(0); // frames remaining in an open strum window

  const onMatchRef = useRef(onMatch);
  useEffect(() => {
    onMatchRef.current = onMatch;
  }, [onMatch]);

  // New chord → start a fresh episode. (confidence/strings aren't reset here;
  // they refresh on the next mic frame, which avoids a setState-in-effect.)
  useEffect(() => {
    matchedRef.current = false;
    lastFrameRef.current = 0;
    prevTonesRef.current = 0;
    strumWindowRef.current = 0;
  }, [frets]);

  // Not memoized: LiveChroma reads the latest handler through a ref, so a fresh
  // identity each render costs nothing and doesn't restart the mic.
  function handleFrame(
    dbData: Float32Array,
    sampleRate: number,
    fftSize: number,
    rms: number,
  ) {
    const now =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    // A silent gap between frames ends the previous strum and re-arms us.
    if (now - lastFrameRef.current > REARM_GAP_MS) {
      matchedRef.current = false;
      prevTonesRef.current = 0;
      strumWindowRef.current = 0;
    }
    lastFrameRef.current = now;
    clearedRef.current = false;

    const chroma = frequencyDataToChroma(dbData, sampleRate, fftSize);

    // Coverage: fraction of energy on the chord's tones. The noise / wrong-note
    // gate — it does NOT judge whether every note is present (that's the
    // per-string check below), so a chord with one quiet string still scores
    // high here.
    const tones = chordPitchClasses(frets);
    let total = 0;
    for (let pc = 0; pc < 12; pc++) total += chroma[pc];
    let onChord = 0;
    for (const pc of tones) onChord += chroma[pc];
    const coverage = total > 0 ? onChord / total : 0;
    setConfidence(coverage);

    // Per-string detection (octave-aware energy at each string's note). A string
    // counts as ringing only when its note is a real tonal peak (well above the
    // broadband background, so claps/thumps don't register) AND is at least a
    // modest fraction of the loudest string — judged per string, so a lone quiet
    // note isn't drowned out by doubled ones.
    const background = bandBackgroundMagnitude(dbData, sampleRate, fftSize);
    const strengths = frets.map((fret, i) =>
      fret < 0 ? 0 : noteStrength(dbData, sampleRate, fftSize, STANDARD_TUNING[i] + fret),
    );
    const loudest = Math.max(0, ...strengths);
    const states: StringFeedback[] = frets.map((fret, i) => {
      if (fret < 0) return "muted";
      // Real tonal peak above the noise floor, and loud enough vs the strongest
      // string. The strong-vs-loudest test is what rules out silent strings, so
      // the peak test needs no separate zero-background guard.
      const isPeak = strengths[i] >= STRING_PEAK_RATIO * background;
      const isStrong = loudest > 0 && strengths[i] >= STRING_HELD_FRACTION * loudest;
      return isPeak && isStrong ? "detected" : "missing";
    });
    setStrings(states);

    // Completeness from the per-string result: the chord is complete when every
    // one of its distinct tones has at least one detected string.
    let coveredMask = 0;
    frets.forEach((fret, i) => {
      if (fret >= 0 && states[i] === "detected") {
        coveredMask |= 1 << ((STANDARD_TUNING[i] + fret) % 12);
      }
    });
    let coveredCount = 0;
    for (const pc of tones) if (coveredMask & (1 << pc)) coveredCount++;
    const complete = tones.length > 0 && coveredCount === tones.length;

    // Count tones that newly crossed into "covered" vs. last frame. A strum
    // lights several at once; plucking one string at a time never does.
    let newlyAppeared = 0;
    for (const pc of tones) {
      if (coveredMask & (1 << pc) && !(prevTonesRef.current & (1 << pc))) {
        newlyAppeared++;
      }
    }
    prevTonesRef.current = coveredMask;

    if (newlyAppeared >= STRUM_MIN_SIMULTANEOUS && rms >= STRUM_MIN_RMS) {
      strumWindowRef.current = STRUM_WINDOW_FRAMES;
    } else if (strumWindowRef.current > 0) {
      strumWindowRef.current -= 1;
    }

    // Fire only on a genuine strum: the full chord ringing, within the live
    // strum window, and clean enough overall (coverage).
    if (
      complete &&
      strumWindowRef.current > 0 &&
      coverage >= CORRECT_CONFIDENCE_THRESHOLD &&
      !matchedRef.current
    ) {
      matchedRef.current = true;
      onMatchRef.current();
    }
  }

  // Mic went quiet: drop the hint so it doesn't linger between strums. Deduped
  // so we only reset once per silent stretch instead of every silent frame.
  function handleSilence() {
    matchedRef.current = false;
    prevTonesRef.current = 0;
    strumWindowRef.current = 0;
    if (clearedRef.current) return;
    clearedRef.current = true;
    setConfidence(null);
    setStrings(initialStates(frets));
  }

  return { confidence, strings, handleFrame, handleSilence };
}
