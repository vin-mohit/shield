import type { ScanResult } from "./shield-types";
import { getStandaloneWebUrl } from "./web-url";

/** An address is not evidence that a website is safe or malicious. No network requests. */
export function assessWebsiteAddress(address: string): ScanResult {
  const url = new URL(address);
  const flags: ScanResult["red_flags"] = [];
  if (url.protocol === "http:") flags.push({ flag: "Unencrypted address", plain_english_explanation: "This address uses HTTP, not HTTPS. That does not prove a scam, but information sent over HTTP can be exposed." });
  if (url.username || url.password) flags.push({ flag: "Misleading sign-in text in the address", plain_english_explanation: `The website host is ${url.hostname}. Text before the @ symbol is not the website's identity.` });
  if (url.hostname.split(".").some((part) => part.startsWith("xn--"))) flags.push({ flag: "International-character domain", plain_english_explanation: "This address uses encoded international characters. Those can be legitimate, but check carefully for letters resembling a familiar brand." });
  return {
    verdict: "Unverified",
    assessment_status: "unverified",
    // Required legacy numeric field; never presented as a measured risk for Unverified results.
    risk_score: 0,
    scam_type: "Website safety unverified",
    summary: `We cannot confirm whether ${url.hostname} is safe or harmful from its address alone. This check did not open the website or consult a live threat-reputation service.`,
    red_flags: flags,
    what_to_do: [
      "Avoid entering passwords, payment details or verification codes until you have independently verified the website.",
      "Check the exact domain against the organisation's official website or a contact you already trust.",
      "Check the address with a reputable website-reputation service; even a clean result is not a guarantee.",
      "Share the message or a screenshot that led you to this link so we can assess the context.",
    ],
    primary_tactic: "None",
    tactic_explained: "A normal-looking domain, HTTPS or an absence of obvious warning signs does not establish safety. Scam risk, malware risk and whether a website's content is suitable for you are different questions. We have not verified any of those for this website.",
  };
}

export function containsWebAddress(text: string): boolean {
  return /(?:https?:\/\/|www\.)\S+|\b(?:[a-z0-9-]+\.)+[a-z]{2,63}(?:[/:?#]|\b)/i.test(text);
}

export function qualifyLinkedMessage(result: ScanResult, text: string): ScanResult {
  if (result.verdict !== "Safe" || (!containsWebAddress(text) && !result.contains_links)) return result;
  return {
    ...result, verdict: "Unverified", risk_score: 0, assessment_status: "unverified",
    scam_type: "Website safety unverified",
    summary: "The supplied message does not establish that its links are safe. The linked websites were not opened or checked against a live threat-reputation service.",
    what_to_do: assessWebsiteAddress("https://example.com").what_to_do,
    tactic_explained: "A plausible message is not proof that its links are trustworthy. Verify the exact destination independently before entering information or downloading anything.",
  };
}

/** Remove unsupported reassurance from older saved address-only checks, without altering saved rows. */
export function qualifySavedLink(result: ScanResult, source: string, content: string): ScanResult {
  const address = source !== "screenshot" ? getStandaloneWebUrl(content) : null;
  if (address && source === "domain" && result.domain_evidence) {
    const evidence = result.domain_evidence;
    if (evidence.provider === "Google Safe Browsing" && evidence.address === new URL(address).href) {
      if (evidence.status === "unavailable" ||
          (Date.parse(evidence.checked_at) <= Date.now() && Date.parse(evidence.expires_at) > Date.now())) return result;
      return { ...assessWebsiteAddress(address), summary: "This saved live check has expired. Check the address again for current threat evidence; the old result is not a current safety verdict." };
    }
  }
  return address ? assessWebsiteAddress(address) : qualifyLinkedMessage(result, content);
}