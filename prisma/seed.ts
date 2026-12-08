// The chord catalog is no longer seeded into the database — it is static
// reference data in app/lib/chord-data.ts. Per-user progress (ChordMastery) is
// created on demand by the mastery API, so there is nothing to seed.
//
// This file is intentionally left as a no-op. Add seeding here if the schema
// ever needs pre-populated rows again.

async function main() {
  // nothing to seed
}

main();
