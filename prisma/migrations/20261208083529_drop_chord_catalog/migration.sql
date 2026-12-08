-- DropForeignKey
ALTER TABLE "ChordMastery" DROP CONSTRAINT "ChordMastery_chordId_fkey";

-- DropTable
DROP TABLE "Chord";

-- DropEnum
DROP TYPE "ChordDifficulty";
