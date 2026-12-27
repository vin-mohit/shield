import { z } from "zod";
import { DOMAIN_THREATS, domainResult } from "./domain-assessment";
import type { ScanResult } from "./shield-types";

const responseSchema = z.object({
  threats: z.array(z.object({ threatTypes: z.array(z.string()).min(1) })).optional(),
  cacheDuration: z.string().regex(/^\d+(\.\d+)?s$/).optional(),
});

/** Only contacts the fixed reputation endpoint; never fetches the submitted website. */
export async function checkDomain(address: string, consent: boolean, key: string | undefined, request: typeof fetch = fetch): Promise<ScanResult> {
  const checkedAt = new Date().toISOString();
  const evidence: NonNullable<ScanResult["domain_evidence"]> = {
    provider: "Google Safe Browsing", address: new URL(address).href,
    checked_at: checkedAt, expires_at: checkedAt,
    status: "unavailable", threat_types: [], detail: "",
  };
  if (!consent || !key) {
    evidence.detail = !consent ? "Permission to send this address to Google was not given." : "The app owner has not connected Google Safe Browsing yet.";
    return domainResult(address, evidence);
  }
  try {
    const endpoint = new URL("https://safebrowsing.googleapis.com/v5/urls:search");
    endpoint.searchParams.set("urls", evidence.address);
    endpoint.searchParams.set("alt", "json");
    const response = await request(endpoint, { headers: { "X-Goog-Api-Key": key }, signal: AbortSignal.timeout(8000), redirect: "manual" });
    if (!response.ok) throw new Error(`Safe Browsing returned HTTP ${response.status}`);
    const body = responseSchema.parse(await response.json());
    const found = (body.threats ?? []).flatMap((threat) => threat.threatTypes);
    const known = DOMAIN_THREATS.filter((type) => found.includes(type));
    // A threat type this app does not recognise must never count as a clean result.
    if (found.length && !known.length) throw new Error("Unrecognised threat type");
    const seconds = Number.parseFloat(body.cacheDuration ?? "300");
    evidence.status = known.length ? "matched" : "no_match";
    evidence.threat_types = known;
    evidence.expires_at = new Date(Date.parse(checkedAt) + seconds * 1000).toISOString();
    evidence.detail = known.length ? "Threat-list match returned by Google." : "No match returned by Google. New or unlisted threats may be missed.";
  } catch (error) {
    // Shows the cause in server logs. The key and the checked address are not logged.
    console.error("Domain check failed:", error instanceof Error && error.message.startsWith("Safe Browsing") ? error.message : "request or response error");
    evidence.detail = "The live service could not complete the check. Try again later; no clean result has been assumed.";
  }
  return domainResult(address, evidence);
}