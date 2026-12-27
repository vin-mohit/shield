import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { format } from "date-fns";
import { ChevronDown, History, Image as ImageIcon, Link2, MessageSquare, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/AppShell";
import { ScanResultCard } from "@/components/ScanResultCard";
import { supabase } from "@/integrations/supabase/client";
import { scansQuery } from "@/lib/queries";
import { verdictTone } from "@/lib/shield-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({
    meta: [
      { title: "Scan history — Shield of the Future" },
      { name: "description", content: "Every message and link you've checked, with verdicts and advice." },
      { property: "og:title", content: "Scan history — Shield of the Future" },
      { property: "og:description", content: "Your past scam checks in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(scansQuery),
  pendingComponent: HistorySkeleton,
  component: HistoryPage,
});

const SOURCE_ICON = { text: MessageSquare, url: Link2, domain: Link2, screenshot: ImageIcon } as const;

function HistorySkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-3 pt-8">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="surface-card h-20 animate-pulse" />
      ))}
    </div>
  );
}

function HistoryPage() {
  const { data: scans } = useSuspenseQuery(scansQuery);
  const [openId, setOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "threats">("all");
  const qc = useQueryClient();

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("scans").delete().eq("id", id);
      if (error) throw new Error("Couldn't delete that scan.");
    },
    onSuccess: () => {
      toast.success("Removed from history");
      qc.invalidateQueries({ queryKey: ["scans"] });
      qc.invalidateQueries({ queryKey: ["dashboard_scan_counts"] });
    },
    onError: (e) => toast.error(e.message),
  });

  const list = filter === "all" ? scans : scans.filter((s) =>
    (s.verdict === "Suspicious" || s.verdict === "Dangerous") && s.result.assessment_status !== "unverified",
  );

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Scan history"
        subtitle="Everything you've checked. Tap one to see the full breakdown again."
        action={
          scans.length > 0 && (
            <div className="flex rounded-xl border border-border p-1 text-sm">
              {(["all", "threats"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={cn("rounded-lg px-3 py-1.5 font-semibold capitalize", filter === f ? "bg-accent text-accent-foreground" : "text-muted-foreground")}
                >
                  {f === "all" ? "All" : "Threats"}
                </button>
              ))}
            </div>
          )
        }
      />

      {scans.length === 0 ? (
        <EmptyState
          icon={<History />}
          title="No scans yet"
          body="When something feels off — a text, an email, a link — check it here. Your results will be saved."
          action={
            <Button asChild variant="hero">
              <Link to="/scan">Check your first message</Link>
            </Button>
          }
        />
      ) : list.length === 0 ? (
        <EmptyState icon={<History />} title="No threats flagged" body="No checks were flagged as a threat. Unverified links are listed under All; they are not confirmed safe." />
      ) : (
        <ul className="space-y-3">
          {list.map((s) => {
            const Icon = SOURCE_ICON[s.source as keyof typeof SOURCE_ICON] ?? MessageSquare;
            const open = openId === s.id;
            return (
              <li key={s.id}>
                <div className="surface-card">
                  <button
                    className="flex w-full items-center gap-3 p-4 text-left"
                    onClick={() => setOpenId(open ? null : s.id)}
                    aria-expanded={open}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{s.content}</span>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(s.created_at), "d MMM yyyy, HH:mm")} · {s.scam_type}
                      </span>
                    </span>
                    <Badge variant={verdictTone(s.verdict)}>{s.result.assessment_status === "unverified" ? "Unverified" : s.verdict}</Badge>
                    <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform", open && "rotate-180")} />
                  </button>
                </div>
                {open && (
                  <div className="mt-2 space-y-2">
                    <ScanResultCard result={s.result} />
                    <div className="flex justify-end">
                      <Button variant="ghost" size="sm" onClick={() => del.mutate(s.id)} disabled={del.isPending}>
                        <Trash2 /> Delete
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
