import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Flame, History, ScanSearch, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import { BadgeTile } from "@/components/BadgeIcon";
import { Button } from "@/components/ui/button";
import { Gauge } from "@/components/Gauge";
import { PageHeader } from "@/components/AppShell";
import { attemptsQuery, dashboardCountsQuery, scansQuery, securityProfileQuery } from "@/lib/queries";
import { computeTrainingStats, earnedBadgeIds, BADGES } from "@/lib/badges";
import { completedQuestionIds, computeSecurityScore, scoreLevel } from "@/lib/security-score";
import { tipOfTheDay } from "@/lib/tips";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Shield of the Future" },
      { name: "description", content: "Your personal safety dashboard, recent scam checks and practical security tips." },
      { property: "og:title", content: "Dashboard — Shield of the Future" },
      { property: "og:description", content: "See your safety progress and pick up a practical security tip." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(dashboardCountsQuery),
      context.queryClient.ensureQueryData(securityProfileQuery),
      context.queryClient.ensureQueryData(attemptsQuery),
      context.queryClient.ensureQueryData(scansQuery),
    ]),
  pendingComponent: DashboardSkeleton,
  component: DashboardPage,
});

function DashboardPage() {
  const { data: counts } = useSuspenseQuery(dashboardCountsQuery);
  const { data: securityProfile } = useSuspenseQuery(securityProfileQuery);
  const { data: attempts } = useSuspenseQuery(attemptsQuery);
  const { data: scans } = useSuspenseQuery(scansQuery);

  const stats = computeTrainingStats(attempts);
  const earned = earnedBadgeIds(stats, counts.total);
  const score = securityProfile
    ? computeSecurityScore(
        securityProfile.answers,
        completedQuestionIds(securityProfile.plan, securityProfile.completed_actions),
      )
    : null;
  const activity = weeklyActivity(scans, attempts);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Welcome back"
        subtitle="Small, steady steps make a real difference. Here's how you're doing."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Your safety at a glance">
        <div className="surface-card flex items-center gap-4 p-4">
          {score === null ? (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <ShieldCheck className="h-8 w-8" />
            </div>
          ) : (
            <Gauge value={score} tone={score >= 65 ? "safe" : score >= 40 ? "warn" : "danger"} size={68} stroke={7} />
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Safety score</p>
            <p className="truncate text-lg font-bold">{score === null ? "Not started" : `${score} · ${scoreLevel(score)}`}</p>
            <Link to="/score" className="text-xs font-semibold text-primary hover:underline">
              {score === null ? "Take your check-up" : "View your plan"}
            </Link>
          </div>
        </div>

        <SummaryCard icon={<ScanSearch />} label="Messages checked" value={counts.total} href="/history" />
        <SummaryCard icon={<ShieldAlert />} label="Threats spotted" value={counts.threats} href="/history" />
        <SummaryCard
          icon={<Flame />}
          label="Training streak"
          value={stats.currentStreak === 0 ? "Start one" : `${stats.currentStreak} in a row`}
          href="/training"
        />
      </section>

      <section className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="surface-card p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">This week</h2>
              <p className="text-sm text-muted-foreground">Checks and practice rounds, by day</p>
            </div>
            <History className="h-5 w-5 text-primary" aria-hidden="true" />
          </div>
          <div className="grid h-36 grid-cols-7 items-end gap-2" role="img" aria-label={activity.map((day) => `${day.label}: ${day.count} activities`).join(", ")}>
            {(() => {
              const max = Math.max(1, ...activity.map((day) => day.count));
              return activity.map((day) => {
                const height = day.count === 0 ? 8 : Math.max(14, (day.count / max) * 96);
                return (
                  <div key={day.key} className="flex h-full flex-col items-center justify-end gap-2">
                    <span className="text-xs font-mono text-muted-foreground">{day.count}</span>
                    <div className="flex h-24 w-full items-end rounded-lg bg-muted/50 p-1">
                      <div className="w-full rounded-md bg-primary transition-all" style={{ height: `${height}px` }} />
                    </div>
                    <span className="text-[0.68rem] text-muted-foreground">{day.label}</span>
                  </div>
                );
              });
            })()}
          </div>
        </div>

        <div className="surface-card flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="mb-4 flex items-center gap-2 text-primary">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              <h2 className="text-xl font-bold text-foreground">A little tip</h2>
            </div>
            <p className="text-muted-foreground">{tipOfTheDay()}</p>
          </div>
          <Button asChild variant="hero" className="mt-5 w-full">
            <Link to="/scan">Check a message <ArrowRight /></Link>
          </Button>
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">Your badges</h2>
            <p className="text-sm text-muted-foreground">Every practice round is a chance to get sharper.</p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/training">Train <ArrowRight /></Link>
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {BADGES.map((badge) => (
            <BadgeTile key={badge.id} badge={badge} earned={earned.includes(badge.id)} />
          ))}
        </div>
      </section>
    </div>
  );
}

function SummaryCard({ icon, label, value, href }: { icon: React.ReactNode; label: string; value: React.ReactNode; href: "/history" | "/training" }) {
  return (
    <Link to={href} className="surface-card flex items-center gap-4 p-4 transition-colors hover:border-primary/40">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground [&_svg]:h-6 [&_svg]:w-6">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
        <span className="block truncate text-xl font-bold">{value}</span>
      </span>
    </Link>
  );
}

function weeklyActivity(scans: { created_at: string }[], attempts: { created_at: string }[]) {
  const today = new Date();
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setHours(0, 0, 0, 0);
    date.setDate(today.getDate() - (6 - index));
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const isSameDay = (timestamp: string) => {
      const eventDate = new Date(timestamp);
      return eventDate.getFullYear() === date.getFullYear() && eventDate.getMonth() === date.getMonth() && eventDate.getDate() === date.getDate();
    };
    return {
      key,
      label: date.toLocaleDateString("en", { weekday: "short" }),
      count: scans.filter((scan) => isSameDay(scan.created_at)).length + attempts.filter((attempt) => isSameDay(attempt.created_at)).length,
    };
  });
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-5xl space-y-5 pt-8" aria-busy="true">
      <div className="h-16 animate-pulse rounded-2xl bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => <div key={index} className="surface-card h-24 animate-pulse" />)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="surface-card h-56 animate-pulse" />
        <div className="surface-card h-56 animate-pulse" />
      </div>
    </div>
  );
}