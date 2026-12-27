import { Eye, Fish, Flame, Radar, Sword } from "lucide-react";
import { BloodDrop } from "./BloodDrops";
import type { BadgeDef } from "@/lib/badges";
import { cn } from "@/lib/utils";

const ICONS = { fish: Fish, flame: Flame, sword: Sword, eye: Eye, radar: Radar } as const;

export function BadgeTile({ badge, earned }: { badge: BadgeDef; earned: boolean }) {
  const Icon = badge.icon === "drop" ? null : ICONS[badge.icon];
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-2xl border p-3 text-center transition-all",
        earned ? "border-primary/50 bg-accent/40 glow-ring" : "border-border opacity-50 grayscale",
      )}
      title={badge.description}
    >
      <div className={cn("mb-2 flex h-12 w-12 items-center justify-center rounded-full", earned ? "bg-crimson text-primary-foreground" : "bg-muted text-muted-foreground")}>
        {Icon ? <Icon className="h-6 w-6" /> : <BloodDrop className="h-6 w-5" />}
      </div>
      <p className="text-sm font-semibold leading-tight">{badge.name}</p>
      <p className="mt-0.5 text-[0.7rem] leading-tight text-muted-foreground">{badge.description}</p>
    </div>
  );
}
