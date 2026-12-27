import { Link } from "@tanstack/react-router";
import { BloodDrop } from "./BloodDrops";

export function ShieldMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <span className={`relative inline-flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 32 36" className="h-full w-full" aria-hidden="true">
        <path
          d="M16 1 L30 6 V17 C30 26 23.5 32.5 16 35 C8.5 32.5 2 26 2 17 V6 Z"
          style={{ fill: "var(--card)", stroke: "var(--primary)" }}
          strokeWidth="2"
        />
        <path d="M16 6 L25 9.4 V17 C25 23 21 27.6 16 29.6 Z" style={{ fill: "var(--primary)" }} opacity="0.85" />
      </svg>
      <BloodDrop className="absolute -bottom-1 left-1/2 h-2.5 w-2 -translate-x-1/2" />
    </span>
  );
}

export function Logo({ to = "/" }: { to?: "/" | "/dashboard" }) {
  return (
    <Link to={to} className="flex items-center gap-2.5" aria-label="Shield of the Future home">
      <ShieldMark />
      <span className="font-display text-lg font-bold leading-none tracking-tight">
        Shield<span className="text-primary">·</span>
        <span className="block text-[0.62rem] font-medium uppercase tracking-[0.28em] text-muted-foreground">
          of the future
        </span>
      </span>
    </Link>
  );
}
