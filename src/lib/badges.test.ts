import { describe, expect, it } from "vitest";
import { computeTrainingStats, earnedBadgeIds } from "./badges";

const at = (i: number, correct: boolean, difficulty = "Easy") => ({
  correct,
  difficulty,
  created_at: new Date(2026, 0, 1, 0, i).toISOString(),
});

describe("training stats", () => {
  it("counts current and best streaks chronologically", () => {
    const s = computeTrainingStats([at(1, true), at(2, true), at(3, true), at(4, false), at(5, true)]);
    expect(s.bestStreak).toBe(3);
    expect(s.currentStreak).toBe(1);
    expect(s.accuracy).toBe(80);
  });

  it("awards First Catch after one correct answer", () => {
    expect(earnedBadgeIds(computeTrainingStats([at(1, true)]), 0)).toContain("first_catch");
  });

  it("awards Phish Spotter at 10 correct answers", () => {
    const nine = Array.from({ length: 9 }, (_, i) => at(i, true));
    expect(earnedBadgeIds(computeTrainingStats(nine), 0)).not.toContain("phish_spotter");
    expect(earnedBadgeIds(computeTrainingStats([...nine, at(10, true)]), 0)).toContain("phish_spotter");
  });

  it("awards Scam Slayer after 5 correct Hard answers", () => {
    const hard = Array.from({ length: 5 }, (_, i) => at(i, true, "Hard"));
    expect(earnedBadgeIds(computeTrainingStats(hard), 0)).toContain("scam_slayer");
  });

  it("awards Watchful at 5 scans", () => {
    expect(earnedBadgeIds(computeTrainingStats([]), 5)).toContain("watchful");
    expect(earnedBadgeIds(computeTrainingStats([]), 4)).not.toContain("watchful");
  });
});
