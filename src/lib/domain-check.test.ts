import { describe, expect, it, vi } from "vitest";
import { checkDomain } from "./domain-check.server";
import { qualifySavedLink } from "./link-assessment";

const address = "https://example.com/";
function reply(body: unknown, status = 200) {
  return vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(body), { status }));
}

describe("live domain evidence", () => {
  it("never sends an address without visitor permission", async () => {
    const request = reply({});
    const result = await checkDomain(address, false, "test-only", request);
    expect(request).not.toHaveBeenCalled();
    expect(result.verdict).toBe("Unverified");
  });
  it("does not call a provider without a connection", async () => {
    const request = reply({});
    expect((await checkDomain(address, true, undefined, request)).domain_evidence?.status).toBe("unavailable");
    expect(request).not.toHaveBeenCalled();
  });
  it.each(["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"])("reports %s evidence as Dangerous with effects", async (type) => {
    const result = await checkDomain(address, true, "test-only", reply({ threats: [{ threatTypes: [type] }], cacheDuration: "60s" }));
    expect(result.verdict).toBe("Dangerous");
    expect(result.domain_evidence?.provider).toBe("Google Safe Browsing");
    expect(result.assessment_status).toBeUndefined();
    expect(result.red_flags[0]?.plain_english_explanation).toContain("could");
    expect(qualifySavedLink(result, "domain", address).verdict).toBe("Dangerous");
    expect(qualifySavedLink(result, "domain", "https://different.example/").verdict).toBe("Unverified");
  });
  it("does not equate an empty threat list with safety", async () => {
    const result = await checkDomain(address, true, "test-only", reply({}));
    expect(result.domain_evidence?.status).toBe("no_match");
    expect(result.verdict).toBe("Unverified");
    expect(result.summary).toContain("not proof");
  });
  it.each([{}, { threats: [{ threatTypes: [] }] }, { threats: [{ threatTypes: ["UNKNOWN"] }] }])("does not turn provider errors or malformed matches into clean results", async (body) => {
    const result = await checkDomain(address, true, "test-only", reply(body, Object.keys(body).length ? 200 : 503));
    expect(result.domain_evidence?.status).toBe("unavailable");
    expect(result.verdict).toBe("Unverified");
  });
  it("handles network failure without inventing safety", async () => {
    const request = vi.fn<typeof fetch>().mockRejectedValue(new Error("timeout"));
    expect((await checkDomain(address, true, "test-only", request)).domain_evidence?.status).toBe("unavailable");
  });
  it("uses the reputation endpoint, not the submitted website", async () => {
    const request = reply({});
    await checkDomain(address, true, "test-only", request);
    const url = new URL(String(request.mock.calls[0]?.[0]));
    expect(url.origin).toBe("https://safebrowsing.googleapis.com");
    expect(url.searchParams.get("urls")).toBe(address);
    expect(url.pathname).toBe("/v5/urls:search");
    expect(url.searchParams.get("alt")).toBe("json");
    expect(request.mock.calls[0]?.[1]?.redirect).toBe("manual");
  });
  it("expires old saved live evidence instead of presenting a current verdict", async () => {
    const result = await checkDomain(address, true, "test-only", reply({ threats: [{ threatTypes: ["MALWARE"] }], cacheDuration: "60s" }));
    if (!result.domain_evidence) throw new Error("Missing evidence");
    result.domain_evidence.expires_at = "2020-01-01T00:00:00Z";
    const saved = qualifySavedLink(result, "domain", address);
    expect(saved.verdict).toBe("Unverified");
    expect(saved.summary).toContain("expired");
  });
});