import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Answer } from "./security-score";
import type { PlanAction, ScanRow } from "./shield-types";
import { qualifySavedLink } from "./link-assessment";

export const scansQuery = queryOptions({
  queryKey: ["scans"],
  queryFn: async (): Promise<ScanRow[]> => {
    const { data, error } = await supabase
      .from("scans")
      .select("id, source, content, verdict, risk_score, scam_type, result, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error("We couldn't load your scan history.");
    return ((data ?? []) as unknown as ScanRow[]).map((row) => {
      const result = qualifySavedLink(row.result, row.source, row.content);
      return { ...row, result, verdict: result.verdict, risk_score: result.risk_score, scam_type: result.scam_type };
    });
  },
});

export const dashboardCountsQuery = queryOptions({
  queryKey: ["dashboard_scan_counts"],
  queryFn: async () => {
    const [allScans, threats] = await Promise.all([
      supabase.from("scans").select("id", { count: "exact", head: true }),
      supabase.from("scans").select("id", { count: "exact", head: true })
        .in("verdict", ["Suspicious", "Dangerous"]).neq("source", "url")
        .or("result->>assessment_status.is.null,result->>assessment_status.neq.unverified"),
    ]);
    if (allScans.error || threats.error) throw new Error("We couldn't load your dashboard totals.");
    return { total: allScans.count ?? 0, threats: threats.count ?? 0 };
  },
});

export interface AttemptRow {
  id: string;
  difficulty: string;
  category: string | null;
  was_scam: boolean;
  guessed_scam: boolean;
  correct: boolean;
  created_at: string;
}

export const attemptsQuery = queryOptions({
  queryKey: ["training_attempts"],
  queryFn: async (): Promise<AttemptRow[]> => {
    const { data, error } = await supabase
      .from("training_attempts")
      .select("id, difficulty, category, was_scam, guessed_scam, correct, created_at")
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error("We couldn't load your training progress.");
    return data ?? [];
  },
});

export interface SecurityProfile {
  answers: Record<string, Answer>;
  plan: PlanAction[];
  completed_actions: string[];
  updated_at: string;
}

export const securityProfileQuery = queryOptions({
  queryKey: ["security_profile"],
  queryFn: async (): Promise<SecurityProfile | null> => {
    const { data, error } = await supabase
      .from("security_profiles")
      .select("answers, plan, completed_actions, updated_at")
      .maybeSingle();
    if (error) throw new Error("We couldn't load your security score.");
    return (data as unknown as SecurityProfile) ?? null;
  },
});

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return null;
    const { data } = await supabase.from("profiles").select("display_name").eq("id", u.user.id).maybeSingle();
    return { displayName: data?.display_name ?? u.user.email?.split("@")[0] ?? "friend" };
  },
});
