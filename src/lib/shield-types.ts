export type Verdict = "Safe" | "Suspicious" | "Dangerous" | "Unverified";

export interface RedFlag {
  flag: string;
  plain_english_explanation: string;
}

export interface ScanResult {
  verdict: Verdict;
  assessment_status?: "unverified";
  contains_links?: boolean;
  domain_evidence?: {
    provider: "Google Safe Browsing";
    address: string;
    checked_at: string;
    expires_at: string;
    status: "matched" | "no_match" | "unavailable";
    threat_types: string[];
    detail: string;
  };
  risk_score: number;
  scam_type: string;
  summary: string;
  red_flags: RedFlag[];
  what_to_do: string[];
  primary_tactic: string;
  tactic_explained: string;
}

export interface ScanRow {
  id: string;
  source: string;
  content: string;
  verdict: string;
  risk_score: number;
  scam_type: string | null;
  result: ScanResult;
  created_at: string;
}

export type Impact = "High" | "Medium" | "Low";

export interface PlanAction {
  id: string;
  question_id: string;
  title: string;
  why: string;
  impact: Impact;
  estimated_time: string;
  steps: string[];
}

export type Difficulty = "Easy" | "Medium" | "Hard";

export interface Clue {
  clue: string;
  explanation: string;
}

export interface Scenario {
  id: string;
  difficulty: Difficulty;
  channel: "SMS" | "Email" | "WhatsApp" | "Social DM";
  sender: string;
  subject: string;
  body: string;
  is_scam: boolean;
  category: string;
  clues: Clue[];
  explanation: string;
}

export function verdictTone(verdict: string): "safe" | "warn" | "danger" {
  if (verdict === "Safe") return "safe";
  if (verdict === "Dangerous") return "danger";
  return "warn";
}
