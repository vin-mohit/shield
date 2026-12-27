import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Gauge, MessageSquareWarning, ScanSearch, Swords } from "lucide-react";
import heroShield from "@/assets/hero-shield.jpg";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BloodBackdrop, BloodDrop, DripEdge } from "@/components/BloodDrops";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Shield of the Future — spot scams before they spot you" },
      {
        name: "description",
        content: "Get plain-English scam assessments for messages and screenshots, with clear limits for unverified links. Plus a personal safety score and scam training.",
      },
      { property: "og:title", content: "Shield of the Future — your friendly scam checker" },
      {
        property: "og:description",
        content: "AI-powered scam checks, a personal security score and fun scam-spotting practice.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  {
    icon: ScanSearch,
    title: "Scam & phishing checker",
    body: "Assess messages and screenshots for scam signals and get practical next steps. Website addresses remain unverified without live evidence.",
  },
  {
    icon: Gauge,
    title: "Your security score",
    body: "Ten quick questions, one score, and a personal top-5 plan with simple steps and time estimates.",
  },
  {
    icon: Swords,
    title: "Scam training mode",
    body: "Practise on realistic fake messages. Build streaks, earn badges, and get sharper every day.",
  },
];

function Landing() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden">
      <BloodBackdrop />
      <header className="relative z-10">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Logo />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            {signedIn ? (
              <Button asChild size="sm" variant="outline">
                <Link to="/dashboard">Open dashboard</Link>
              </Button>
            ) : (
              <Button asChild size="sm" variant="outline">
                <Link to="/auth">Sign in</Link>
              </Button>
            )}
          </div>
        </div>
        <DripEdge className="opacity-70" />
      </header>

      <section className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-8 md:grid-cols-2 md:pt-16">
        <div className="animate-rise">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-accent/50 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-accent-foreground">
            <BloodDrop className="h-3.5 w-3" /> Your calm, clever safety friend
          </span>
          <h1 className="mt-5 text-4xl font-bold leading-[1.05] sm:text-5xl lg:text-6xl">
            Spot scams <span className="text-crimson">before they spot you.</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted-foreground">
            Got a weird text, an urgent email or a link you're not sure about? Paste it in. Shield tells you in plain
            English what looks suspicious — and what to do next. A website address alone cannot confirm safety;
            live website checks are not connected. No jargon, no panic.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="hero" size="xl">
              <Link to={signedIn ? "/scan" : "/auth"}>
                Check a message <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline" size="xl">
              <Link to={signedIn ? "/training" : "/auth"}>Try scam training</Link>
            </Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">Free to use. Takes 10 seconds.</p>
        </div>

        <div className="relative mx-auto w-full max-w-md">
          <div className="absolute inset-8 rounded-full bg-primary/30 blur-3xl" />
          <img
            src={heroShield}
            alt="An obsidian shield with glowing crimson lines and dripping blood drops"
            width={1280}
            height={1280}
            className="relative w-full animate-float-slow rounded-[2rem] mix-blend-lighten"
          />
          <div className="surface-card absolute -bottom-4 left-0 flex items-center gap-3 px-4 py-3 shadow-xl animate-pop-in sm:-left-6">
            <MessageSquareWarning className="h-6 w-6 text-danger" />
            <div className="text-sm">
              <p className="font-semibold">"Your parcel is on hold…"</p>
              <p className="text-danger">Dangerous · Delivery scam</p>
            </div>
          </div>
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-4 pb-24">
        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map((f, i) => (
            <div key={f.title} className="surface-card p-6 animate-rise" style={{ animationDelay: `${i * 120}ms` }}>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-crimson text-primary-foreground glow-ring">
                <f.icon className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-semibold">{f.title}</h2>
              <p className="mt-2 text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="relative border-t border-border/60 py-8 text-center text-sm text-muted-foreground">
        Shield of the Future · Stay curious, stay safe.
      </footer>
    </div>
  );
}
