import { describe, it, expect } from "vitest";
import { getRandomChord, getGroupById, chordGroups, getGroupsForTier, tiers } from "./chords";
import { chords } from "./chord-data";
import type { Chord } from "./chord-data";

const pool = [
  { id: "a", family: "G" },
  { id: "b", family: "Am" },
  { id: "c", family: "C" },
] as Chord[];

describe("getRandomChord", () => {
  it("always returns something from the given pool", () => {
    for (let i = 0; i < 50; i++) {
      const result = getRandomChord(pool);
      expect(pool.map((c) => c.id)).toContain(result.id);
    }
  });

  it("never returns the excluded id when alternatives exist", () => {
    for (let i = 0; i < 50; i++) {
      const result = getRandomChord(pool, "a");
      expect(result.id).not.toBe("a");
    }
  });

  it("falls back to the full pool if excluding would leave nothing", () => {
    const single = [{ id: "only", family: "G" }] as Chord[];
    const result = getRandomChord(single, "only");
    expect(result.id).toBe("only");
  });
});

describe("getGroupById", () => {
  it("finds an existing group", () => {
    expect(getGroupById("beg-open-majors")?.label).toBe("Open Majors");
  });

  it("returns undefined for an unknown id", () => {
    expect(getGroupById("not-a-real-group")).toBeUndefined();
  });
});

describe("chord groups", () => {
  it("every chord belongs to a defined group", () => {
    const groupIds = new Set(chordGroups.map((g) => g.id));
    for (const c of chords) {
      expect(groupIds.has(c.group)).toBe(true);
    }
  });

  it("every group's tier is a real tier", () => {
    const tierIds = new Set(tiers.map((t) => t.id));
    for (const g of chordGroups) {
      expect(tierIds.has(g.tier)).toBe(true);
    }
  });

  it("every group has at least one chord", () => {
    for (const g of chordGroups) {
      expect(getGroupsForTier(g.tier)).toContain(g);
      expect(chords.some((c) => c.group === g.id)).toBe(true);
    }
  });
});
