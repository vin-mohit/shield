import { useId } from "react";
import { cn } from "@/lib/utils";

const DROP_PATH =
  "M12 0 C12 0 2 12.5 2 19.5 C2 25.3 6.5 30 12 30 C17.5 30 22 25.3 22 19.5 C22 12.5 12 0 12 0 Z";

export function BloodDrop({ className, style }: { className?: string; style?: React.CSSProperties }) {
  const id = useId();
  return (
    <svg viewBox="0 0 24 30" className={className} style={style} aria-hidden="true">
      <defs>
        <radialGradient id={`g${id}`} cx="35%" cy="62%" r="70%">
          <stop offset="0%" style={{ stopColor: "var(--primary-glow)" }} />
          <stop offset="55%" style={{ stopColor: "var(--blood)" }} />
          <stop offset="100%" style={{ stopColor: "var(--blood)", stopOpacity: 0.85 }} />
        </radialGradient>
      </defs>
      <path d={DROP_PATH} fill={`url(#g${id})`} />
      <ellipse cx="8.2" cy="19" rx="2" ry="3.4" style={{ fill: "var(--blood-highlight)" }} opacity="0.55" />
    </svg>
  );
}

function Splat({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 60 60" className={className} style={style} aria-hidden="true">
      <g style={{ fill: "var(--blood)" }}>
        <circle cx="30" cy="30" r="11" />
        <circle cx="45" cy="22" r="3" />
        <circle cx="16" cy="40" r="2.4" />
        <circle cx="47" cy="41" r="1.8" />
        <circle cx="19" cy="17" r="1.5" />
        <circle cx="34" cy="49" r="2" />
        <ellipse cx="40" cy="31" rx="7" ry="4" transform="rotate(20 40 31)" />
        <ellipse cx="22" cy="28" rx="6" ry="3.5" transform="rotate(-30 22 28)" />
      </g>
    </svg>
  );
}

// Fixed, hand-placed positions keep SSR and client output identical.
const STATIC_DROPS = [
  { left: "4%", top: "18%", size: 18, rot: -8 },
  { left: "92%", top: "12%", size: 26, rot: 6 },
  { left: "86%", top: "58%", size: 14, rot: -4 },
  { left: "8%", top: "72%", size: 22, rot: 10 },
  { left: "48%", top: "88%", size: 12, rot: 0 },
  { left: "70%", top: "34%", size: 10, rot: 14 },
  { left: "22%", top: "44%", size: 9, rot: -12 },
  { left: "60%", top: "6%", size: 11, rot: 4 },
];

const FALLING = [
  { left: "12%", size: 10, delay: "0s", dur: "11s" },
  { left: "34%", size: 7, delay: "3.5s", dur: "13s" },
  { left: "66%", size: 9, delay: "6s", dur: "12s" },
  { left: "88%", size: 8, delay: "1.8s", dur: "14s" },
  { left: "52%", size: 6, delay: "8.5s", dur: "10s" },
];

const SPLATS = [
  { left: "-2%", top: "30%", size: 110, rot: 0 },
  { left: "90%", top: "78%", size: 140, rot: 60 },
  { left: "74%", top: "-3%", size: 90, rot: 120 },
];

/** Decorative blood drops scattered across the page surface. */
export function BloodBackdrop({ className }: { className?: string }) {
  return (
    <div
      className={cn("pointer-events-none fixed inset-0 -z-10 overflow-hidden", className)}
      style={{ opacity: "var(--blood-opacity)" }}
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-hero" />
      {SPLATS.map((s, i) => (
        <Splat
          key={`s${i}`}
          className="absolute blur-[0.5px]"
          style={{ left: s.left, top: s.top, width: s.size, height: s.size, transform: `rotate(${s.rot}deg)`, opacity: 0.5 }}
        />
      ))}
      {STATIC_DROPS.map((d, i) => (
        <BloodDrop
          key={`d${i}`}
          className="absolute animate-float-slow"
          style={{
            left: d.left,
            top: d.top,
            width: d.size,
            height: d.size * 1.25,
            transform: `rotate(${d.rot}deg)`,
            animationDelay: `${i * 0.7}s`,
          }}
        />
      ))}
      {FALLING.map((f, i) => (
        <BloodDrop
          key={`f${i}`}
          className="absolute top-0 animate-drip"
          style={{ left: f.left, width: f.size, height: f.size * 1.25, animationDelay: f.delay, animationDuration: f.dur }}
        />
      ))}
    </div>
  );
}

/** Dripping edge that hangs under the header. */
export function DripEdge({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 40"
      preserveAspectRatio="none"
      className={cn("pointer-events-none block h-5 w-full", className)}
      aria-hidden="true"
    >
      <path
        style={{ fill: "var(--blood)" }}
        d="M0 0 H1200 V6 C1180 6 1176 8 1172 14 C1168 22 1160 22 1158 14 C1155 6 1100 6 1060 6 C1030 6 1028 9 1026 20 C1024 34 1012 34 1011 20 C1009 8 990 6 930 6 C880 6 874 8 872 12 C870 17 862 17 861 12 C859 7 800 6 720 6 C690 6 686 10 684 24 C682 38 668 38 667 24 C665 10 650 6 590 6 C520 6 512 8 510 13 C508 19 500 19 499 13 C497 8 450 6 380 6 C350 6 346 9 344 18 C342 29 330 29 329 18 C327 9 300 6 240 6 C190 6 186 8 184 12 C182 16 176 16 175 12 C173 8 130 6 90 6 C70 6 66 10 64 22 C62 33 52 33 51 22 C49 10 30 6 0 6 Z"
      />
    </svg>
  );
}
