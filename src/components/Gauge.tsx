import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const TONE_VAR = {
  safe: "var(--safe)",
  warn: "var(--warn)",
  danger: "var(--danger)",
  primary: "var(--primary)",
} as const;

export function Gauge({
  value,
  tone = "primary",
  size = 180,
  stroke = 14,
  label,
  sublabel,
  className,
}: {
  value: number;
  tone?: keyof typeof TONE_VAR;
  size?: number;
  stroke?: number;
  label?: string;
  sublabel?: string;
  className?: string;
}) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const from = shown;
    const to = Math.max(0, Math.min(100, value));
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1100);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(from + (to - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const arc = 0.75; // 270° gauge
  const color = TONE_VAR[tone];

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="rotate-[135deg]">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * arc} ${c}`}
          style={{ stroke: "var(--muted)" }}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(c * arc * shown) / 100} ${c}`}
          style={{ stroke: color, filter: `drop-shadow(0 0 8px ${color})` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-4xl font-bold tabular-nums" style={{ fontSize: size * 0.24 }}>
          {shown}
        </span>
        {label && <span className="mt-0.5 font-display text-sm font-semibold" style={{ color }}>{label}</span>}
        {sublabel && <span className="text-xs text-muted-foreground">{sublabel}</span>}
      </div>
    </div>
  );
}
