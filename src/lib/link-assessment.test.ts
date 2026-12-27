import { describe, expect, it } from "vitest";
import { assessWebsiteAddress, qualifyLinkedMessage, qualifySavedLink } from "./link-assessment";

describe("evidence-based link checks", () => {
  it("does not carry an old 35-point Suspicious score into a FEMBOY.COM address check", () => {
    const old = { ...assessWebsiteAddress("https://example.com"), verdict: "Suspicious" as const, risk_score: 35 };
    const result = qualifySavedLink(old, "text", "FEMBOY.COM");
    expect(result.verdict).toBe("Unverified");
    expect(result.risk_score).toBe(0);
    expect(result.assessment_status).toBe("unverified");
    expect(result.summary).toContain("femboy.com");
  });
  it("never labels rfemboy.com safe without website evidence", () => {
    const result = assessWebsiteAddress("https://rfemboy.com");
    expect(result.verdict).not.toBe("Safe");
    expect(result.assessment_status).toBe("unverified");
    expect(result.red_flags).toEqual([]);
    expect(result.summary).toContain("did not open the website");
  });
  it("does not invent maliciousness for a normal domain or HTTPS", () => {
    expect(assessWebsiteAddress("https://example.com").assessment_status).toBe("unverified");
    expect(assessWebsiteAddress("https://example.com").red_flags).toEqual([]);
  });
  it("reports only observable address signals", () => {
    const result = assessWebsiteAddress("http://trusted.example@xn--example-9d0b.com");
    expect(result.red_flags).toHaveLength(3);
    expect(result.verdict).not.toBe("Dangerous");
  });
  it("does not allow embedded links in a message to inherit a Safe verdict", () => {
    const base = { ...assessWebsiteAddress("https://example.com"), verdict: "Safe" as const, risk_score: 5 };
    expect(qualifyLinkedMessage(base, "Visit rfemboy.com").verdict).toBe("Unverified");
    expect(qualifyLinkedMessage(base, "Dinner at 7 tonight").verdict).toBe("Safe");
  });
  it("corrects unsupported reassurance when an older URL result is displayed", () => {
    const old = { ...assessWebsiteAddress("https://example.com"), verdict: "Safe" as const, risk_score: 0 };
    expect(qualifySavedLink(old, "url", "rfemboy.com").assessment_status).toBe("unverified");
    expect(qualifySavedLink(old, "url", "rfemboy.com").verdict).not.toBe("Safe");
    expect(qualifySavedLink(old, "text", "rfemboy.com").verdict).not.toBe("Safe");
  });
  it("qualifies a website address detected in a screenshot", () => {
    const base = { ...assessWebsiteAddress("https://example.com"), verdict: "Safe" as const, contains_links: true };
    expect(qualifyLinkedMessage(base, "").assessment_status).toBe("unverified");
  });
});