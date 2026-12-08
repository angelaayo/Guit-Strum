export type ChordDifficulty = "beginner" | "intermediate" | "advanced";

export interface GameAttempt {
  chordId: string;
  correct: boolean;
  timestamp: number;
}

