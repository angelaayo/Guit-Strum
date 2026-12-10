import type { Chord } from "@/app/lib/chord-data";
import type { StringFeedback } from "@/app/lib/use-chord-detector";
import ChordDiagram from "./ChordDiagram";

export default function ChordCard({
  chord,
  stringFeedback,
}: {
  chord: Chord;
  stringFeedback?: StringFeedback[];
}) {
  return (
    <div
      className="flex flex-col items-center justify-between
                 w-110 h-130 rounded-2xl border
                 px-6 py-8 shadow-md"
      style={{
        backgroundColor: "#ffffff",
        borderColor: "var(--color-border)",
      }}
    >
      <div className="flex flex-col justify-center items-center gap-2">
        <h2
          className="text-7xl font-bold font-source-serif"
          style={{ color: "var(--color-primary)" }}
        >
          {chord.family}
        </h2>
        <h2
          className="tracking-widest font-source-serif"
          style={{ color: "var(--color-muted)" }}
        >
          {chord.name.split(" ").slice(1).join(" ").toUpperCase()}
        </h2>
      </div>

      <ChordDiagram chord={chord} stringFeedback={stringFeedback} />
    </div>
  );
}
