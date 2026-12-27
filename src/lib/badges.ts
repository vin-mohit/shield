export interface AttemptLike {
  correct: boolean;
  difficulty: string;
  created_at: string;
}

export interface TrainingStats {
  total: number;
  correct: number;
  accuracy: number; // 0-100
  currentStreak: number;
  bestStreak: number;
  hardCorrect: number;
}

/** Attempts may arrive in any order; streaks are counted in chronological order. */
export function computeTrainingStats(attempts: AttemptLike[]): TrainingStats {
  const sorted = [...attempts].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  );
  let correct = 0;
  let run = 0;
  let best = 0;
  let hardCorrect = 0;
  for (const a of sorted) {
    if (a.correct) {
      correct++;
      run++;
      best = Math.max(best, run);
      if (a.difficulty === "Hard") hardCorrect++;
    } else {
      run = 0;
    }
  }
  const total = sorted.length;
  return {
    total,
    correct,
    accuracy: total === 0 ? 0 : Math.round((correct / total) * 100),
    currentStreak: run,
    bestStreak: best,
    hardCorrect,
  };
}

export interface BadgeDef {
  id: string;
  name: string;
  description: string;
  icon: "drop" | "fish" | "flame" | "sword" | "eye" | "radar";
  earned: (s: TrainingStats, scans: number) => boolean;
}

export const BADGES: BadgeDef[] = [
  {
    id: "first_catch",
    name: "First Catch",
    description: "Get your first answer right",
    icon: "drop",
    earned: (s) => s.correct >= 1,
  },
  {
    id: "phish_spotter",
    name: "Phish Spotter",
    description: "Spot 10 messages correctly",
    icon: "fish",
    earned: (s) => s.correct >= 10,
  },
  {
    id: "hot_streak",
    name: "Hot Streak",
    description: "5 right answers in a row",
    icon: "flame",
    earned: (s) => s.bestStreak >= 5,
  },
  {
    id: "scam_slayer",
    name: "Scam Slayer",
    description: "Beat 5 Hard messages",
    icon: "sword",
    earned: (s) => s.hardCorrect >= 5,
  },
  {
    id: "sharp_eye",
    name: "Sharp Eye",
    description: "80%+ accuracy over 20 messages",
    icon: "eye",
    earned: (s) => s.total >= 20 && s.accuracy >= 80,
  },
  {
    id: "watchful",
    name: "Watchful",
    description: "Check 5 suspicious messages",
    icon: "radar",
    earned: (_s, scans) => scans >= 5,
  },
];

export function earnedBadgeIds(stats: TrainingStats, scanCount: number): string[] {
  return BADGES.filter((b) => b.earned(stats, scanCount)).map((b) => b.id);
}
