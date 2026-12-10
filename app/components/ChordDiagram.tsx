"use client";
import type { Chord } from "@/app/lib/chord-data";
import type { StringFeedback } from "@/app/lib/use-chord-detector";
import { useSettings } from "@/app/lib/providers";

// Live per-string hint colours. "idle"/"muted" fall back to the normal palette.
const FEEDBACK_COLOR: Partial<Record<StringFeedback, string>> = {
  detected: "#16a34a", // green-600
  missing: "#dc2626", // red-600
};

export default function ChordDiagram({
  chord,
  className = "w-70 h-80",
  stringFeedback,
}: {
  chord: Chord;
  className?: string;
  stringFeedback?: StringFeedback[];
}) {
  const { handedness } = useSettings();
  // Colour for a string's marker given the live hint (null = default palette).
  const hintColor = (stringIdx: number): string | null =>
    (stringFeedback && FEEDBACK_COLOR[stringFeedback[stringIdx]]) || null;
  const { frets, isBarre, barreFret, barreStart, barreEnd } = chord;
  // Lowest fret drawn in the 4-fret window. 1 = the nut (open position).
  const baseFret = chord.baseFret ?? 1;
  const stringSpacing = 26;
  const fretSpacing = 30;
  const startX = 16;
  const startY = 24; // leave room above for muted/open markers

  const barreStrings = isBarre
    ? frets
        .map((fret, i) => ({ fret, i }))
        .filter(({ fret }) => fret === barreFret)
        .map(({ i }) => i)
    : [];

  // Explicit database values take priority; the fallback supports chords
  // whose barre range was not set in the database.
  const resolvedBarreStart =
    barreStart ?? (barreStrings.length ? Math.min(...barreStrings) : null);
  const resolvedBarreEnd =
    barreEnd ?? (barreStrings.length ? Math.max(...barreStrings) : null);

  // content spans roughly this box — tune viewBox to match, not an arbitrary 200x200
  const contentWidth = startX * 2 + 5 * stringSpacing;
  const contentHeight = startY + 4 * fretSpacing + 24; // room for string labels

  return (
    <svg
      viewBox={`0 0 ${contentWidth} ${contentHeight}`}
      className={className}
    >
      <g
        style={
          handedness === "left"
            ? { transform: `scaleX(-1) translateX(-${contentWidth}px)` }
            : undefined
        }
      >
        {baseFret === 1 && (
          <rect
            x={startX}
            y={startY}
            width={5 * stringSpacing}
            height="4"
            fill="var(--color-string)"
          />
        )}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line
            key={i}
            x1={startX + i * stringSpacing}
            y1={startY}
            x2={startX + i * stringSpacing}
            y2={startY + 4 * fretSpacing}
            stroke={hintColor(i) ?? "var(--color-string)"}
            strokeWidth={hintColor(i) ? "2" : "1"}
          />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <line
            key={i}
            x1={startX}
            y1={startY + i * fretSpacing}
            x2={startX + 5 * stringSpacing}
            y2={startY + i * fretSpacing}
            stroke="var(--color-string)"
            strokeWidth="1"
          />
        ))}
        {resolvedBarreStart !== null && resolvedBarreEnd !== null && (
          <rect
            x={startX + resolvedBarreStart * stringSpacing - 9}
            y={startY + (barreFret! - baseFret + 0.5) * fretSpacing - 8}
            width={(resolvedBarreEnd - resolvedBarreStart) * stringSpacing + 18}
            height="16"
            rx="8"
            fill="var(--color-dot)"
          />
        )}
        {frets.map((fret, stringIdx) => {
          if (fret <= 0 || barreStrings.includes(stringIdx)) return null;
          return (
            <circle
              key={stringIdx}
              cx={startX + stringIdx * stringSpacing}
              cy={startY + (fret - baseFret + 0.5) * fretSpacing}
              r="8"
              fill={hintColor(stringIdx) ?? "var(--color-dot)"}
            />
          );
        })}
        {frets.map((fret, stringIdx) => {
          if (fret === -1)
            return (
              <text
                key={stringIdx}
                x={startX - 4 + stringIdx * stringSpacing}
                y={startY - 7}
                fontSize="11"
                fill="var(--color-muted-string)"
              >
                ✕
              </text>
            );
          if (fret === 0)
            return (
              <circle
                key={stringIdx}
                cx={startX + stringIdx * stringSpacing}
                cy={startY - 10}
                r="3.5"
                fill="none"
                stroke={hintColor(stringIdx) ?? "var(--color-muted)"}
                strokeWidth={hintColor(stringIdx) ? "2" : "1"}
              />
            );
          return null;
        })}
      </g>
      {baseFret > 1 && (
        <text
          x={handedness === "left" ? contentWidth : 0}
          y={startY + 0.5 * fretSpacing + 3}
          fontSize="9"
          textAnchor={handedness === "left" ? "end" : "start"}
          fill="var(--color-muted)"
        >
          {baseFret}fr
        </text>
      )}
      {(handedness === "left"
        ? [...["E", "A", "D", "G", "B", "e"]].reverse()
        : ["E", "A", "D", "G", "B", "e"]
      ).map((name, i) => (
        <text
          key={i}
          x={startX + i * stringSpacing}
          y={startY + 4 * fretSpacing + 16}
          fontSize="9"
          textAnchor="middle"
          fill="var(--color-muted)"
        >
          {name}
        </text>
      ))}
    </svg>
  );
}
