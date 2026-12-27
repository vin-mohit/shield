import type { ScanResult } from "./shield-types";
import { assessWebsiteAddress } from "./link-assessment";

export const DOMAIN_THREATS = ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"] as const;
const EFFECTS: Record<string, string> = {
  MALWARE: "Google lists this address for malware. Harmful software could steal information or damage your device; do not download or run files from it.",
  SOCIAL_ENGINEERING: "Google lists this address for social engineering, including phishing. Deceptive pages could trick you into sharing passwords, payment details or verification codes.",
  UNWANTED_SOFTWARE: "Google lists this address for unwanted software. It could change browser settings or install software you did not intend to use.",
};

export function domainResult(address: string, evidence: NonNullable<ScanResult["domain_evidence"]>): ScanResult {
  const base = assessWebsiteAddress(address);
  if (evidence.status !== "matched") return {
    ...base, domain_evidence: evidence,
    summary: evidence.status === "no_match"
      ? `Google Safe Browsing found no listed phishing, malware or unwanted-software threats for this exact address at the time checked. This is not proof that ${new URL(address).hostname} is safe.`
      : `Live threat verification is unavailable. ${evidence.detail} Website safety remains unverified.`,
  };
  const { assessment_status: _status, ...rest } = base;
  return {
    ...rest, verdict: "Dangerous", domain_evidence: evidence,
    // Compatibility field only: threat-list evidence is not a measured risk percentage.
    risk_score: 0,
    scam_type: "Listed website threat",
    summary: "Google Safe Browsing lists this exact address for a known threat. Avoid visiting it or sharing information with it.",
    red_flags: evidence.threat_types.map((type) => ({ flag: type.replaceAll("_", " "), plain_english_explanation: EFFECTS[type] ?? "A threat-list match was reported." })),
    what_to_do: ["Avoid opening this address or downloading files from it.", "Use the organisation's official website or an independently trusted contact instead.", "Change any password you shared here, using the real service's official website.", "Contact your bank if you shared payment information; run your device's security scan if you downloaded anything."],
    tactic_explained: "This warning comes from a threat-list match, not a guess about the domain's name. It does not establish that your device or accounts have been compromised. The check covers this address, not every page, redirect or content category on the domain.",
  };
}