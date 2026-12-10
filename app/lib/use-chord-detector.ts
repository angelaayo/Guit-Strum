"use client";

import { useEffect, useRef, useState } from "react";
import { scoreChroma, STANDARD_TUNING } from "./chord-match";
import {
  bandAverageMagnitude,
  frequencyDataToChroma,
  noteStrength,
} from "./chroma";
import {
  CORRECT_CONFIDENCE_THRESHOLD,
  MIN_TONE_SHARE,
  MATCH_SUSTAIN_FRAMES,
  REARM_GAP_MS,
  STRING_PEAK_RATIO,
  STRING_HELD_FRACTION,
} from "./recognition-config";

// Per-string state for the live diagram hint.
export type StringFeedback = "idle" | "muted" | "detected" | "missing";

function initialStates(frets: number[]): StringFeedback[] {
  return frets.map((f) => (f < 0 ? "muted" : "idle"));
}

/**
 * Turns a stream of raw mic FFT frames into (a) a debounced "matched" decision
 * for one target chord and (b) a live per-string hint showing which notes are
 * ringing. A strum counts only once it scores above threshold for a few
 * consecutive frames (so a fleeting spike from talking or a bump doesn't pass)
 * and fires `onMatch` exactly once per strum — the next match needs a beat of
 * silence (the re-arm gap) or a new chord first, which keeps repeated-strum
 * practice working without double-counting a held chord.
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
  ) => void;
  handleSilence: () => void;
} {
  const [confidence, setConfidence] = useState<number | null>(null);
  const [strings, setStrings] = useState<StringFeedback[]>(() =>
    initialStates(frets),
  );

  const hitsRef = useRef(0);
  const matchedRef = useRef(false);
  const lastFrameRef = useRef(0);
  const clearedRef = useRef(true);

  const onMatchRef = useRef(onMatch);
  useEffect(() => {
    onMatchRef.current = onMatch;
  }, [onMatch]);

  // New chord → start a fresh episode. (confidence/strings aren't reset here;
  // they refresh on the next mic frame, which avoids a setState-in-effect.)
  useEffect(() => {
    hitsRef.current = 0;
    matchedRef.current = false;
    lastFrameRef.current = 0;
  }, [frets]);

  // Not memoized: LiveChroma reads the latest handler through a ref, so a fresh
  // identity each render costs nothing and doesn't restart the mic.
  function handleFrame(
    dbData: Float32Array,
    sampleRate: number,
    fftSize: number,
  ) {
    const now =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    // A silent gap between frames ends the previous strum and re-arms us.
    if (now - lastFrameRef.current > REARM_GAP_MS) {
      hitsRef.current = 0;
      matchedRef.current = false;
    }
    lastFrameRef.current = now;

    // Chord decision (octave-folded chroma).
    const chroma = frequencyDataToChroma(dbData, sampleRate, fftSize);
    const score = scoreChroma(chroma, frets, MIN_TONE_SHARE);
    setConfidence(score);

    // Per-string hint (octave-aware energy at each string's note). A string
    // lights up only when its note is a real tonal peak (well above the
    // broadband background, so claps/thumps don't register) AND is loud
    // relative to the strongest string in the strum.
    const background = bandAverageMagnitude(dbData, sampleRate, fftSize);
    const strengths = frets.map((fret, i) =>
      fret < 0 ? 0 : noteStrength(dbData, sampleRate, fftSize, STANDARD_TUNING[i] + fret),
    );
    const loudest = Math.max(0, ...strengths);
    setStrings(
      frets.map((fret, i) => {
        if (fret < 0) return "muted";
        const isPeak = background > 0 && strengths[i] >= STRING_PEAK_RATIO * background;
        const isStrong = loudest > 0 && strengths[i] >= STRING_HELD_FRACTION * loudest;
        return isPeak && isStrong ? "detected" : "missing";
      }),
    );
    clearedRef.current = false;

    if (score >= CORRECT_CONFIDENCE_THRESHOLD) {
      hitsRef.current += 1;
      if (hitsRef.current >= MATCH_SUSTAIN_FRAMES && !matchedRef.current) {
        matchedRef.current = true;
        onMatchRef.current();
      }
    } else {
      hitsRef.current = 0;
      matchedRef.current = false;
    }
  }

  // Mic went quiet: drop the hint so it doesn't linger between strums. Deduped
  // so we only reset once per silent stretch instead of every silent frame.
  function handleSilence() {
    hitsRef.current = 0;
    matchedRef.current = false;
    if (clearedRef.current) return;
    clearedRef.current = true;
    setConfidence(null);
    setStrings(initialStates(frets));
  }

  return { confidence, strings, handleFrame, handleSilence };
}
