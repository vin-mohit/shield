import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, Flame, Loader2, Mail, MessageCircle, ShieldAlert, ShieldCheck, Smartphone, Target, Trophy, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ErrorNote, PageHeader } from "@/components/AppShell";
import { BadgeTile } from "@/components/BadgeIcon";
import { supabase } from "@/integrations/supabase/client";
import { generateScenario } from "@/lib/training.functions";
import { attemptsQuery, scansQuery, type AttemptRow } from "@/lib/queries";
import { BADGES, computeTrainingStats, earnedBadgeIds } from "@/lib/badges";
import { celebrate } from "@/lib/celebrate";
import type { Difficulty, Scenario } from "@/lib/shield-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/training")({
  head: () => ({
    meta: [
      { title: "Scam training — Shield of the Future" },
      { name: "description", content: "Practise spotting scams on realistic fake messages. Build streaks and unlock badges." },
      { property: "og:title", content: "Scam training — Shield of the Future" },
      { property: "og:description", content: "Legit or scam? Train your eye with realistic practice messages." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(attemptsQuery), context.queryClient.ensureQueryData(scansQuery)]),
  pendingComponent: () => <div className="mx-auto mt-10 h-96 max-w-3xl animate-pulse surface-card" />,
  component: TrainingPage,
});

const LEVELS: Difficulty[] = ["Easy", "Medium", "Hard"];
const CHANNEL_ICON = { SMS: Smartphone, WhatsApp: MessageCircle, Email: Mail, "Social DM": MessageCircle } as const;

function TrainingPage() {
  const { data: attempts } = useSuspenseQuery(attemptsQuery);
  const { data: scans } = useSuspenseQuery(scansQuery);
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const gen = useServerFn(generateScenario);
  const [difficulty, setDifficulty] = useState<Difficulty>("Easy");
  const [guess, setGuess] = useState<boolean | null>(null);

  const stats = computeTrainingStats(attempts);
  const earned = new Set(earnedBadgeIds(stats, scans.length));

  const scenario = useMutation({
    mutationFn: (d: Difficulty) => gen({ data: { difficulty: d } }),
    onMutate: () => setGuess(null),
  });

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    scenario.mutate("Easy");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const record = useMutation({
    mutationFn: async ({ s, guessedScam }: { s: Scenario; guessedScam: boolean }) => {
      const row = {
        user_id: user.id,
        difficulty: s.difficulty,
        category: s.category,
        was_scam: s.is_scam,
        guessed_scam: guessedScam,
        correct: s.is_scam === guessedScam,
      };
      const { data, error } = await supabase
        .from("training_attempts")
        .insert(row)
        .select("id, difficulty, category, was_scam, guessed_scam, correct, created_at")
        .single();
      if (error) throw new Error("Couldn't save your answer.");
      return data;
    },
    onSuccess: (row) => {
      const next = [row, ...(qc.getQueryData<AttemptRow[]>(["training_attempts"]) ?? [])];
      qc.setQueryData(["training_attempts"], next);
      const newEarned = earnedBadgeIds(computeTrainingStats(next), scans.length).filter((id) => !earned.has(id));
      for (const id of newEarned) {
        const b = BADGES.find((x) => x.id === id);
        if (b) {
          celebrate();
          toast.success(`Badge unlocked: ${b.name}!`, { description: b.description });
        }
      }
    },
    onError: (e) => toast.error(e.message),
  });

  function answer(guessedScam: boolean) {
    const s = scenario.data;
    if (!s || guess !== null) return;
    setGuess(guessedScam);
    record.mutate({ s, guessedScam });
    if (s.is_scam === guessedScam && (stats.currentStreak + 1) % 5 === 0) celebrate();
  }

  function next(d = difficulty) {
    scenario.mutate(d);
  }

  const s = scenario.data;
  const correct = s && guess !== null ? s.is_scam === guess : null;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Legit or scam?" subtitle="Read the message, make your call, and see the clues. Practice makes you scam-proof." />

      <div className="mb-5 grid grid-cols-3 gap-3">
        <Stat icon={<Flame className="h-4 w-4" />} label="Streak" value={stats.currentStreak} />
        <Stat icon={<Target className="h-4 w-4" />} label="Accuracy" value={`${stats.accuracy}%`} />
        <Stat icon={<Trophy className="h-4 w-4" />} label="Best" value={stats.bestStreak} />
      </div>

      <div className="mb-4 flex rounded-xl border border-border bg-card/60 p-1" role="tablist" aria-label="Difficulty">
        {LEVELS.map((l) => (
          <button
            key={l}
            role="tab"
            aria-selected={difficulty === l}
            onClick={() => {
              setDifficulty(l);
              next(l);
            }}
            className={cn(
              "flex-1 rounded-lg py-2 text-sm font-semibold transition-colors",
              difficulty === l ? "bg-crimson text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {l}
          </button>
        ))}
      </div>

      {scenario.isPending && <ScenarioSkeleton />}
      {scenario.isError && !scenario.isPending && <ErrorNote message={scenario.error.message} onRetry={() => next()} />}

      {s && !scenario.isPending && (
        <div className="space-y-4">
          <MessageView s={s} />

          {guess === null ? (
            <div className="grid grid-cols-2 gap-3">
              <Button size="xl" variant="safe" onClick={() => answer(false)}>
                <ShieldCheck className="!h-5 !w-5" /> Legit
              </Button>
              <Button size="xl" variant="hero" onClick={() => answer(true)}>
                <ShieldAlert className="!h-5 !w-5" /> Scam
              </Button>
            </div>
          ) : (
            <div className={cn("surface-card p-5 animate-pop-in", correct ? "border-safe/50" : "border-danger/50")}>
              <div className="flex items-center gap-3">
                {correct ? <CheckCircle2 className="h-8 w-8 text-safe" /> : <XCircle className="h-8 w-8 text-danger" />}
                <div>
                  <p className="text-xl font-bold">{correct ? "Spot on!" : "Not quite — good to learn now"}</p>
                  <p className="text-sm text-muted-foreground">
                    This one was <span className={cn("font-semibold", s.is_scam ? "text-danger" : "text-safe")}>{s.is_scam ? "a scam" : "legit"}</span> · {s.category}
                  </p>
                </div>
              </div>
              <p className="mt-4">{s.explanation}</p>
              <h3 className="mb-2 mt-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {s.is_scam ? "The clues" : "Why it's trustworthy"}
              </h3>
              <ul className="space-y-2">
                {s.clues.map((c, i) => (
                  <li key={i} className="rounded-xl border border-border bg-background/40 p-3">
                    <p className="font-medium">{c.clue}</p>
                    <p className="text-sm text-muted-foreground">{c.explanation}</p>
                  </li>
                ))}
              </ul>
              <Button variant="hero" size="lg" className="mt-5 w-full" onClick={() => next()}>
                Next message <ArrowRight />
              </Button>
            </div>
          )}
        </div>
      )}

      <section className="mt-10">
        <h2 className="mb-3 text-2xl font-bold">Badges</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {BADGES.map((b) => (
            <BadgeTile key={b.id} badge={b} earned={earned.has(b.id)} />
          ))}
        </div>
      </section>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="surface-card p-3 text-center">
      <p className="flex items-center justify-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {icon} {label}
      </p>
      <p className="mt-1 font-mono text-2xl font-bold">{value}</p>
    </div>
  );
}

function MessageView({ s }: { s: Scenario }) {
  const Icon = CHANNEL_ICON[s.channel] ?? Smartphone;
  const isEmail = s.channel === "Email";
  return (
    <div className="surface-card overflow-hidden animate-rise">
      <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5 font-semibold">
          <Icon className="h-4 w-4" /> {s.channel}
        </span>
        <Badge variant="outline">{s.difficulty}</Badge>
      </div>
      <div className="p-4 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary font-display font-bold text-secondary-foreground">
            {s.sender.replace(/[^A-Za-z0-9]/g, "").charAt(0).toUpperCase() || "?"}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{s.sender}</p>
            {isEmail && s.subject && <p className="truncate text-sm text-muted-foreground">{s.subject}</p>}
          </div>
        </div>
        <div className={cn("mt-4 whitespace-pre-wrap", isEmail ? "text-[0.95rem] leading-relaxed" : "w-fit max-w-[92%] rounded-2xl rounded-tl-sm bg-secondary px-4 py-3 text-secondary-foreground")}>
          {s.body}
        </div>
      </div>
    </div>
  );
}

function ScenarioSkeleton() {
  return (
    <div className="surface-card p-6" aria-busy="true">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 animate-pulse rounded-full bg-muted" />
        <div className="h-4 w-40 animate-pulse rounded bg-muted" />
      </div>
      <div className="mt-5 space-y-2">
        <div className="h-4 w-full animate-pulse rounded bg-muted" />
        <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
      </div>
      <p className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Writing a fresh practice message…
      </p>
    </div>
  );
}
