// app/play/page.tsx
import MainHeader from "../components/MainHeader";
import PlayModeSelect, {
  type PlaySection,
} from "../components/PlayModeSelect";
import { tiers, getGroupsForTier, ALL_MODE_ID } from "../lib/chords";
import { chords } from "../lib/chord-data";

// Chord count per group, computed once from the static catalog.
const groupCounts = chords.reduce<Record<string, number>>((acc, c) => {
  acc[c.group] = (acc[c.group] ?? 0) + 1;
  return acc;
}, {});

const sections: PlaySection[] = [
  ...tiers.map((tier) => ({
    id: tier.id,
    label: tier.label,
    tagline: tier.tagline,
    items: getGroupsForTier(tier.id).map((group) => ({
      href: `/play/${group.id}`,
      label: group.label,
      blurb: group.blurb,
      count: groupCounts[group.id] ?? 0,
    })),
  })),
  {
    id: "mixed",
    label: "Mixed",
    tagline: "No filters — anything goes",
    items: [
      {
        href: `/play/${ALL_MODE_ID}`,
        label: "All Chords",
        blurb:
          "Every chord in the library, drawn at random. The ultimate test.",
        count: chords.length,
      },
    ],
  },
];

export default function GameSelection() {
  return (
    <div>
      <MainHeader />
      <div className="min-h-screen w-full px-6 py-12">
        <div className="mx-auto max-w-6xl flex flex-col gap-10">
          <header>
            <p
              className="font-inter text-xs uppercase tracking-[0.2em] mb-3"
              style={{ color: "var(--color-muted)" }}
            >
              Pick a set, then play
            </p>
            <h1
              className="font-source-serif font-semibold text-5xl mb-3"
              style={{ color: "var(--color-string)" }}
            >
              Choose Your Path
            </h1>
            <p
              className="font-inter text-base"
              style={{ color: "var(--color-muted)" }}
            >
              Each set is a small, focused group of related chords. Start where
              you are and work your way up the neck.
            </p>
          </header>

          <PlayModeSelect sections={sections} />
        </div>
      </div>
    </div>
  );
}
