import { useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, GraduationCap, ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Gauge } from "./Gauge";
import { verdictTone, type ScanResult } from "@/lib/shield-types";
import { cn } from "@/lib/utils";

const VERDICT_ICON = { safe: ShieldCheck, warn: ShieldQuestion, danger: ShieldAlert };
const VERDICT_LINE = {
  safe: "Looks safe to us",
  warn: "Be careful with this one",
  danger: "This looks like a scam",
};

export function ScanResultCard({ result, className }: { result: ScanResult; className?: string }) {
  const unverified = result.verdict === "Unverified" || result.assessment_status === "unverified";
  const evidence = result.domain_evidence;
  const tone = verdictTone(result.verdict);
  const Icon = VERDICT_ICON[tone];
  const [open, setOpen] = useState<number | null>(0);
  const [done, setDone] = useState<Set<number>>(new Set());

  return (
    <article className={cn("surface-card overflow-hidden animate-rise", className)}>
      <div className="grid gap-6 p-5 sm:grid-cols-[auto_1fr] sm:items-center sm:p-7">
        <div className="mx-auto">
          {unverified || evidence ? (
            <div className={cn("flex h-42 w-42 flex-col items-center justify-center gap-3 rounded-full border-8", evidence?.status === "matched" ? "border-danger/30 text-danger" : "border-warn/30 text-warn")}>
              <Icon className="h-12 w-12" />
              <span className="text-sm font-semibold">{evidence?.status === "matched" ? "Threat listed" : evidence?.status === "no_match" ? "No listed threats" : "Not verified"}</span>
            </div>
          ) : <Gauge value={result.risk_score} tone={tone} size={168} label="risk" sublabel="out of 100" />}
        </div>
        <div className="text-center sm:text-left">
          <Badge variant={tone} className="px-3 py-1 text-sm">
            <Icon className="h-4 w-4" />
            {unverified ? "Unverified" : result.verdict}
          </Badge>
          <h2 className="mt-3 text-2xl font-bold">{evidence?.status === "matched" ? "Known website threat detected" : evidence?.status === "no_match" ? "No listed threats found — not a safety guarantee" : unverified ? "Website safety is not verified" : VERDICT_LINE[tone]}</h2>
          <p className="mt-1 text-sm font-semibold uppercase tracking-wider text-primary">{result.scam_type}</p>
          <p className="mt-3 text-muted-foreground">{result.summary}</p>
          {evidence?.status === "matched" && <p className="mt-2 text-sm font-semibold">Advisory provided by Google</p>}
          {unverified && (
            <p className="mt-3 rounded-xl border border-warn/30 bg-warn/10 p-3 text-sm">
              No measured website-risk score is available. {evidence?.status === "no_match" ? "A threat-list check can miss new or unlisted threats." : "No completed live threat evidence is available."} Adult-content suitability has not been checked. Unverified does not mean safe.
            </p>
          )}
        </div>
      </div>

      {evidence && (
        <section className="border-t border-border p-5 sm:p-7">
          <h3 className="text-lg font-semibold">Live domain evidence</h3>
          <dl className="mt-3 space-y-2 break-words text-sm">
            <div><dt className="font-semibold">Source</dt><dd>Google Safe Browsing · {evidence.status === "unavailable" ? "Check unavailable" : "Completed lookup"}</dd></div>
            <div><dt className="font-semibold">Exact address</dt><dd>{evidence.address}</dd></div>
            <div><dt className="font-semibold">{evidence.status === "unavailable" ? "Attempted at" : "Checked at"}</dt><dd>{evidence.checked_at}</dd></div>
            {evidence.status !== "unavailable" && <div><dt className="font-semibold">Recheck after</dt><dd>{evidence.expires_at}</dd></div>}
          </dl>
          <p className="mt-3 text-sm text-muted-foreground">{evidence.detail}</p>
          <p className="mt-2 text-sm text-muted-foreground">This covers known threats at this address, not every page or redirect, adult-content suitability, or a guarantee against fraud.</p>
          <a href="https://developers.google.com/safe-browsing" target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm underline">How Google Safe Browsing lookups work</a>
        </section>
      )}

      {unverified && (
        <section className="border-t border-border p-5 sm:p-7">
          <h3 className="mb-2 text-lg font-semibold">Possible risks and how they could affect you</h3>
          <p className="mb-4 text-sm text-muted-foreground">
            These are general risks of an untrusted website, not findings about this particular site. We have not confirmed whether any apply here.
          </p>
          <dl className="space-y-3">
            <div className="rounded-xl border border-border p-4">
              <dt className="font-semibold">Password or personal-information theft</dt>
              <dd className="mt-1 text-sm text-muted-foreground">If a fake sign-in page tricks you into sharing a password or account details, someone could access your accounts or misuse your information. Avoid signing in until you have verified the exact website.</dd>
            </div>
            <div className="rounded-xl border border-border p-4">
              <dt className="font-semibold">Financial loss</dt>
              <dd className="mt-1 text-sm text-muted-foreground">If a scam collects your banking details, a fraudster could gain access to your financial accounts. Do not provide payment or banking information to an unverified site.</dd>
            </div>
            <div className="rounded-xl border border-border p-4">
              <dt className="font-semibold">Harmful software</dt>
              <dd className="mt-1 text-sm text-muted-foreground">An untrusted download could install software that steals information, monitors activity or disrupts your device. Avoid unexpected downloads and keep your browser and device updated.</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-muted-foreground">
            General background, not a check of this website: FTC guidance on{" "}
            <a className="underline" href="https://web.archive.org/web/20231211001939/https:/consumer.ftc.gov/articles/how-recognize-and-report-spam-text-messages" target="_blank" rel="noopener noreferrer">phishing</a>{" "}
            and{" "}
            <a className="underline" href="https://web.archive.org/web/20150905085923/www.consumer.ftc.gov/articles/0011-malware" target="_blank" rel="noopener noreferrer">malware</a>{" "}
            (archived pages).
          </p>
        </section>
      )}

      {result.red_flags.length > 0 && (
        <section className="border-t border-border p-5 sm:p-7">
          <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
            <AlertTriangle className="h-5 w-5 text-warn" /> {unverified ? "Address signals — not proof of a scam" : "Red flags we spotted"}
          </h3>
          <ul className="space-y-2">
            {result.red_flags.map((f, i) => (
              <li key={i} className="rounded-xl border border-border bg-background/40">
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left font-medium"
                  onClick={() => setOpen(open === i ? null : i)}
                  aria-expanded={open === i}
                >
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-danger" />
                    {f.flag}
                  </span>
                  <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform", open === i && "rotate-180")} />
                </button>
                {open === i && (
                  <p className="px-4 pb-4 pl-8 text-sm text-muted-foreground animate-rise">{f.plain_english_explanation}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="border-t border-border p-5 sm:p-7">
        <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
          <CheckCircle2 className="h-5 w-5 text-safe" /> What to do next
        </h3>
        <ol className="space-y-2">
          {result.what_to_do.map((step, i) => {
            const checked = done.has(i);
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => {
                    const next = new Set(done);
                    if (checked) next.delete(i);
                    else next.add(i);
                    setDone(next);
                  }}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl border border-border px-4 py-3 text-left transition-colors hover:border-primary/50",
                    checked && "border-safe/40 bg-safe/10",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-sm font-bold",
                      checked ? "bg-safe text-safe-foreground" : "bg-accent text-accent-foreground",
                    )}
                  >
                    {checked ? "✓" : i + 1}
                  </span>
                  <span className={cn("pt-0.5", checked && "text-muted-foreground line-through")}>{step}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="border-t border-border bg-accent/30 p-5 sm:p-7">
        <h3 className="mb-2 flex items-center gap-2 text-lg font-semibold">
          <GraduationCap className="h-5 w-5 text-primary" /> Learn why
          {result.primary_tactic && result.primary_tactic !== "None" && (
            <Badge variant="outline" className="ml-1">{result.primary_tactic}</Badge>
          )}
        </h3>
        <p className="text-muted-foreground">{result.tactic_explained}</p>
      </section>
    </article>
  );
}

export function ScanResultSkeleton() {
  return (
    <div className="surface-card relative overflow-hidden p-7" aria-busy="true" aria-label="Analysing">
      <div className="absolute inset-x-0 top-0 h-1/4 animate-scan-line bg-gradient-to-b from-transparent via-primary/20 to-transparent" />
      <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="mx-auto h-40 w-40 animate-pulse rounded-full border-[14px] border-muted" />
        <div className="space-y-3">
          <div className="h-6 w-24 animate-pulse rounded-full bg-muted" />
          <div className="h-7 w-2/3 animate-pulse rounded-lg bg-muted" />
          <div className="h-4 w-full animate-pulse rounded bg-muted" />
          <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
        </div>
      </div>
      <p className="mt-6 text-center text-sm text-muted-foreground">Reading it carefully, like a security pro would…</p>
    </div>
  );
}
