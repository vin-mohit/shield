import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ArrowLeft, Check, ChevronDown, Clock, HelpCircle, Loader2, RotateCcw, ThumbsDown, ThumbsUp, Zap } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ErrorNote, PageHeader } from "@/components/AppShell";
import { Gauge } from "@/components/Gauge";
import { supabase } from "@/integrations/supabase/client";
import { generateSecurityPlan } from "@/lib/plan.functions";
import { securityProfileQuery, type SecurityProfile } from "@/lib/queries";
import {
  LEVEL_COPY,
  SECURITY_QUESTIONS,
  completedQuestionIds,
  computeSecurityScore,
  scoreLevel,
  type Answer,
} from "@/lib/security-score";
import { celebrate } from "@/lib/celebrate";
import type { PlanAction } from "@/lib/shield-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/score")({
  head: () => ({
    meta: [
      { title: "Your security score — Shield of the Future" },
      { name: "description", content: "Answer 10 friendly questions, get your safety score and a personal top-5 action plan." },
      { property: "og:title", content: "Your security score — Shield of the Future" },
      { property: "og:description", content: "A friendly safety check-up with a personalised plan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(securityProfileQuery),
  pendingComponent: () => <div className="mx-auto mt-10 h-80 max-w-3xl animate-pulse surface-card" />,
  component: ScorePage,
});

function gaugeTone(score: number) {
  if (score >= 65) return "safe" as const;
  if (score >= 40) return "warn" as const;
  return "danger" as const;
}

function ScorePage() {
  const { data: profile } = useSuspenseQuery(securityProfileQuery);
  const [retaking, setRetaking] = useState(false);
  const qc = useQueryClient();
  const makePlan = useServerFn(generateSecurityPlan);

  const planMutation = useMutation({
    mutationFn: (answers: Record<string, Answer>) => makePlan({ data: { answers } }),
    onSuccess: () => {
      setRetaking(false);
      qc.invalidateQueries({ queryKey: ["security_profile"] });
    },
  });

  if (planMutation.isPending || (planMutation.isError && !profile)) {
    const answers = planMutation.variables ?? {};
    const score = computeSecurityScore(answers);
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title="Your security score" />
        <ScoreHero score={score} />
        <div className="mt-6 space-y-3">
          {planMutation.isError ? (
            <ErrorNote message={planMutation.error.message} onRetry={() => planMutation.mutate(answers)} />
          ) : (
            <>
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Building your personal action plan…
              </p>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="surface-card h-20 animate-pulse" />
              ))}
            </>
          )}
        </div>
      </div>
    );
  }

  if (!profile || retaking) {
    return (
      <Quiz
        onCancel={profile ? () => setRetaking(false) : undefined}
        onDone={(answers) => planMutation.mutate(answers)}
      />
    );
  }

  return <ScoreView profile={profile} onRetake={() => setRetaking(true)} />;
}

function ScoreHero({ score }: { score: number }) {
  const level = scoreLevel(score);
  return (
    <div className="surface-card flex flex-col items-center gap-6 p-6 text-center sm:flex-row sm:text-left">
      <Gauge value={score} tone={gaugeTone(score)} size={200} label={level} sublabel="security score" />
      <div>
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Level</p>
        <h2 className="text-3xl font-bold">{level}</h2>
        <p className="mt-2 max-w-sm text-muted-foreground">{LEVEL_COPY[level]}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-1.5 sm:justify-start">
          {(["Beginner", "Getting Safer", "Protected", "Cyber Pro"] as const).map((l) => (
            <span
              key={l}
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-semibold",
                l === level ? "bg-crimson text-primary-foreground" : "bg-muted text-muted-foreground",
              )}
            >
              {l}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function ScoreView({ profile, onRetake }: { profile: SecurityProfile; onRetake: () => void }) {
  const qc = useQueryClient();
  const { user } = Route.useRouteContext();
  const [openId, setOpenId] = useState<string | null>(profile.plan[0]?.id ?? null);
  const score = computeSecurityScore(profile.answers, completedQuestionIds(profile.plan, profile.completed_actions));

  const toggle = useMutation({
    mutationFn: async (next: string[]) => {
      const { error } = await supabase
        .from("security_profiles")
        .update({ completed_actions: next })
        .eq("user_id", user.id);
      if (error) throw new Error("Couldn't save that. Please try again.");
      return next;
    },
    onMutate: async (next) => {
      await qc.cancelQueries({ queryKey: ["security_profile"] });
      const prev = qc.getQueryData<SecurityProfile | null>(["security_profile"]);
      if (prev) qc.setQueryData(["security_profile"], { ...prev, completed_actions: next });
      return { prev };
    },
    onError: (e, _n, ctx) => {
      if (ctx?.prev) qc.setQueryData(["security_profile"], ctx.prev);
      toast.error(e.message);
    },
  });

  function onToggle(action: PlanAction) {
    const done = profile.completed_actions.includes(action.id);
    const next = done ? profile.completed_actions.filter((id) => id !== action.id) : [...profile.completed_actions, action.id];
    const newScore = computeSecurityScore(profile.answers, completedQuestionIds(profile.plan, next));
    toggle.mutate(next);
    if (!done) {
      celebrate();
      toast.success(newScore > score ? `Nice work! Your score went up to ${newScore}.` : "Nice work! One more habit locked in.");
    }
  }

  const completedCount = profile.plan.filter((a) => profile.completed_actions.includes(a.id)).length;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Your security score"
        subtitle="Tick off actions as you finish them — your score updates instantly."
        action={
          <Button variant="outline" size="sm" onClick={onRetake}>
            <RotateCcw /> Retake quiz
          </Button>
        }
      />
      <ScoreHero score={score} />

      <div className="mb-3 mt-8 flex items-end justify-between">
        <h2 className="text-2xl font-bold">Your top-5 plan</h2>
        <span className="text-sm text-muted-foreground">
          {completedCount}/{profile.plan.length} done
        </span>
      </div>
      <Progress value={(completedCount / Math.max(1, profile.plan.length)) * 100} className="mb-4 h-2" />

      <ol className="space-y-3">
        {profile.plan.map((a, i) => {
          const done = profile.completed_actions.includes(a.id);
          const open = openId === a.id;
          return (
            <li key={a.id} className={cn("surface-card transition-colors", done && "border-safe/40")}>
              <div className="flex items-start gap-3 p-4">
                <button
                  onClick={() => onToggle(a)}
                  className={cn(
                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 font-mono text-sm font-bold transition-all",
                    done ? "animate-pop-in border-safe bg-safe text-safe-foreground" : "border-primary/60 text-primary hover:bg-accent",
                  )}
                  aria-label={done ? `Mark "${a.title}" as not done` : `Mark "${a.title}" as done`}
                >
                  {done ? <Check className="h-4 w-4" /> : i + 1}
                </button>
                <button className="min-w-0 flex-1 text-left" onClick={() => setOpenId(open ? null : a.id)} aria-expanded={open}>
                  <span className={cn("block font-semibold", done && "text-muted-foreground line-through")}>{a.title}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <Badge variant={a.impact === "High" ? "danger" : a.impact === "Medium" ? "warn" : "secondary"}>
                      <Zap className="h-3 w-3" /> {a.impact} impact
                    </Badge>
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Clock className="h-3 w-3" /> {a.estimated_time}
                    </span>
                  </span>
                </button>
                <ChevronDown className={cn("mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
              </div>
              {open && (
                <div className="border-t border-border px-4 pb-4 pt-3 animate-rise sm:pl-15">
                  <p className="text-sm text-muted-foreground">{a.why}</p>
                  <ol className="mt-3 space-y-2">
                    {a.steps.map((s, j) => (
                      <li key={j} className="flex gap-2 text-sm">
                        <span className="font-mono font-bold text-primary">{j + 1}.</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const CHOICES: { value: Answer; label: string; icon: typeof ThumbsUp }[] = [
  { value: "yes", label: "Yes", icon: ThumbsUp },
  { value: "no", label: "No", icon: ThumbsDown },
  { value: "unsure", label: "Not sure", icon: HelpCircle },
];

function Quiz({ onDone, onCancel }: { onDone: (a: Record<string, Answer>) => void; onCancel?: (() => void) | undefined }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const q = SECURITY_QUESTIONS[step]!;
  const total = SECURITY_QUESTIONS.length;

  function choose(a: Answer) {
    const next = { ...answers, [q.id]: a };
    setAnswers(next);
    if (step + 1 < total) setTimeout(() => setStep(step + 1), 180);
    else onDone(next);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Quick safety check-up" subtitle="10 friendly questions. No wrong answers — just honest ones." />
      <div className="surface-card p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between text-sm text-muted-foreground">
          <span className="font-mono">
            {step + 1} / {total}
          </span>
          {onCancel && (
            <button className="hover:text-foreground" onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
        <Progress value={(step / total) * 100} className="mb-8 h-2" />
        <div key={q.id} className="animate-rise">
          <h2 className="text-2xl font-bold leading-snug">{q.question}</h2>
          <p className="mt-2 text-muted-foreground">{q.hint}</p>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {CHOICES.map((c) => (
              <button
                key={c.value}
                onClick={() => choose(c.value)}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl border-2 border-border px-4 py-4 font-semibold transition-all hover:border-primary hover:bg-accent",
                  answers[q.id] === c.value && "border-primary bg-accent",
                )}
              >
                <c.icon className="h-5 w-5" /> {c.label}
              </button>
            ))}
          </div>
        </div>
        {step > 0 && (
          <Button variant="ghost" size="sm" className="mt-6" onClick={() => setStep(step - 1)}>
            <ArrowLeft /> Back
          </Button>
        )}
      </div>
    </div>
  );
}
