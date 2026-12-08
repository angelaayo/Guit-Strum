import { prisma } from "@/app/lib/prisma";
import { GameMode } from "./types";
import { chords, getChordById as getCatalogChordById, type Chord } from "./chord-data";

const byName = (a: Chord, b: Chord) => a.name.localeCompare(b.name);

// The chord catalog is static reference data read from chord-data.ts. Per-user
// progress (ChordMastery) still lives in Postgres and is merged in where needed.
// These stay async so callers (server components that already `await` them) don't
// change.

export async function getAllChords(): Promise<Chord[]> {
  return [...chords].sort(byName);
}

export async function getChordsForMode(mode: GameMode): Promise<Chord[]> {
  if (!mode.difficulties) return [...chords].sort(byName);
  return chords
    .filter((c) => mode.difficulties!.includes(c.difficulty))
    .sort(byName);
}

export async function getChordById(id: string): Promise<Chord | null> {
  return getCatalogChordById(id) ?? null;
}

export async function getMasteryForUser(userId: string, chordId: string) {
  return prisma.chordMastery.findUnique({
    where: { userId_chordId: { userId, chordId } },
  });
}

export async function getUserProgress(userId: string) {
  const rows = await prisma.chordMastery.findMany({ where: { userId } });
  const byChordId = new Map(rows.map((r) => [r.chordId, r]));

  return [...chords].sort(byName).map((chord) => {
    const row = byChordId.get(chord.id);
    return { ...chord, mastery: row ? [row] : [] };
  });
}
