"use client";

import { useEffect, useRef, useState } from "react";
import { scoreChroma } from "./chord-match";
import {
  CORRECT_CONFIDENCE_THRESHOLD,
  MIN_TONE_SHARE,
  MATCH_SUSTAIN_FRAMES,
  REARM_GAP_MS,
} from "./recognition-config";

/**
 * Turns a stream of per-frame chroma vectors into a single, debounced "matched"
 * decision for one target chord. A strum counts only once it has scored above
 * threshold for a few consecutive frames (so a fleeting spike from talking or a
 * bump doesn't pass), and it fires `onMatch` exactly once per strum — the next
 * match needs a beat of silence (the re-arm gap) or a new chord first, which is
 * what keeps repeated-strum practice working without double-counting a held
 * chord.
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
  handleFrame: (chroma: number[]) => void;
} {
  const [confidence, setConfidence] = useState<number | null>(null);

  const hitsRef = useRef(0);
  const matchedRef = useRef(false);
  const lastFrameRef = useRef(0);

  const onMatchRef = useRef(onMatch);
  useEffect(() => {
    onMatchRef.current = onMatch;
  }, [onMatch]);

  // New chord → start a fresh episode. (Confidence isn't reset here; it simply
  // refreshes on the next mic frame, which avoids a setState-in-effect.)
  useEffect(() => {
    hitsRef.current = 0;
    matchedRef.current = false;
    lastFrameRef.current = 0;
  }, [frets]);

  // Not memoized: LiveChroma reads the latest handler through a ref, so a fresh
  // identity each render costs nothing and doesn't restart the mic.
  function handleFrame(chroma: number[]) {
    const now =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    // A silent gap between frames ends the previous strum and re-arms us.
    if (now - lastFrameRef.current > REARM_GAP_MS) {
      hitsRef.current = 0;
      matchedRef.current = false;
    }
    lastFrameRef.current = now;

    const score = scoreChroma(chroma, frets, MIN_TONE_SHARE);
    setConfidence(score);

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

  return { confidence, handleFrame };
}
