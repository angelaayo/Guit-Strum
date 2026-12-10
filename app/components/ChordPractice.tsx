"use client";

import { useState, useEffect } from "react";
import type { Chord } from "@/app/lib/chord-data";
import LiveChroma from "@/app/components/LiveChroma";
import ChordDiagram from "@/app/components/ChordDiagram";
import { Mic } from "lucide-react";
import { recordAttempt } from "../lib/record-attempt";
import { useChordDetector } from "../lib/use-chord-detector";
import { useGameSession } from "@/app/lib/providers";

export default function ChordPractice({ chord }: { chord: Chord }) {
  const [practicing, setPracticing] = useState(false);
  const [feedback, setFeedback] = useState<"idle" | "correct" | "incorrect">(
    "idle",
  );
  const [streak, setStreak] = useState(0);
  const { setInSession } = useGameSession();

  useEffect(() => {
    setInSession(practicing);
    return () => setInSession(false);
  }, [practicing, setInSession]);

  function handleMatch() {
    setFeedback("correct");
    setStreak((s) => s + 1);
    recordAttempt(chord.id, true);
  }

  const { strings, handleFrame, handleSilence } = useChordDetector(
    chord.frets,
    handleMatch,
  );

  if (!practicing) {
    return (
      <button
        onClick={() => {
          setPracticing(true);
          setFeedback("idle");
        }}
        className="gs-button flex items-center gap-2 font-source-serif font-semibold rounded-xl px-5 py-3"
        style={{
          backgroundColor: "var(--color-primary)",
          color: "var(--color-bg)",
        }}
      >
        <Mic size={18} />
        Practice This Chord
      </button>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <ChordDiagram
        key={chord.id}
        chord={chord}
        className="w-56 h-64"
        stringFeedback={strings}
      />
      <LiveChroma
        key={chord.id}
        onFrame={handleFrame}
        onSilence={handleSilence}
      />

      {feedback !== "correct" && (
        <p
          className="font-inter text-xs"
          style={{ color: "var(--color-muted)" }}
        >
          Red = not picked up · green = ringing clear
        </p>
      )}

      {feedback === "correct" && (
        <p
          className="font-source-serif font-semibold"
          style={{ color: "var(--color-primary)" }}
        >
          ✓ Nailed it! {streak > 1 && `(${streak} in a row)`}
        </p>
      )}

      <button
        onClick={() => setPracticing(false)}
        className="font-inter text-sm"
        style={{ color: "var(--color-muted)" }}
      >
        Stop practicing
      </button>
    </div>
  );
}
