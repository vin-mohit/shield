import { describe, expect, it } from "vitest";
import {
  SECURITY_QUESTIONS,
  computeSecurityScore,
  completedQuestionIds,
  scoreLevel,
  type Answer,
} from "./security-score";

const all = (a: Answer) => Object.fromEntries(SECURITY_QUESTIONS.map((q) => [q.id, a]));

describe("security score", () => {
  it("weights add up to 100", () => {
    expect(SECURITY_QUESTIONS.reduce((s, q) => s + q.weight, 0)).toBe(100);
  });

  it("all yes scores 100 and all no scores 0", () => {
    expect(computeSecurityScore(all("yes"))).toBe(100);
    expect(computeSecurityScore(all("no"))).toBe(0);
  });

  it("not sure earns 30% credit", () => {
    expect(computeSecurityScore(all("unsure"))).toBe(30);
  });

  it("completing an action for a 'no' question adds that question's full weight", () => {
    const answers = all("no");
    expect(computeSecurityScore(answers, ["two_factor"])).toBe(14);
  });

  it("maps scores to levels", () => {
    expect(scoreLevel(0)).toBe("Beginner");
    expect(scoreLevel(39)).toBe("Beginner");
    expect(scoreLevel(40)).toBe("Getting Safer");
    expect(scoreLevel(65)).toBe("Protected");
    expect(scoreLevel(85)).toBe("Cyber Pro");
  });

  it("maps ticked actions to their questions", () => {
    const plan = [
      { id: "a1", question_id: "backups" },
      { id: "a2", question_id: "updates" },
    ];
    expect(completedQuestionIds(plan, ["a2"])).toEqual(["updates"]);
  });
});
