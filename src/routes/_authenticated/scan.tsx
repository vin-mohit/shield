import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { ImagePlus, Link2, Loader2, ScanSearch, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader, ErrorNote } from "@/components/AppShell";
import { ScanResultCard, ScanResultSkeleton } from "@/components/ScanResultCard";
import { scanMessage } from "@/lib/scan.functions";
import { getStandaloneWebUrl } from "@/lib/web-url";
import { qualifySavedLink } from "@/lib/link-assessment";

export const Route = createFileRoute("/_authenticated/scan")({
  head: () => ({
    meta: [
      { title: "Check a message — Shield of the Future" },
      { name: "description", content: "Assess emails, texts and screenshots for scam signals. Website links remain unverified without live threat evidence." },
      { property: "og:title", content: "Check a message — Shield of the Future" },
      { property: "og:description", content: "Instant, friendly scam and phishing checks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ScanPage,
});

const EXAMPLES = [
  {
    label: "Parcel text",
    text: "SwiftParcel: Your package is on hold due to an unpaid shipping fee of $1.99. Pay within 24h or it will be returned: https://swiftparcel-redelivery.top/pay",
  },
  {
    label: "Boss request",
    text: "Hi, it's Mark. I'm in a meeting and can't talk. I need you to buy 5 Apple gift cards ($100 each) for a client right now. Send me photos of the codes. I'll reimburse you today. Keep this between us.",
  },
  {
    label: "Normal message",
    text: "Hey! Dinner at Maria's place is moved to 7:30 on Saturday. Bring that lemon cake if you can 🙂",
  },
];

async function compressImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const max = 1600;
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function ScanPage() {
  const [text, setText] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [domainConsent, setDomainConsent] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const scan = useServerFn(scanMessage);

  const mutation = useMutation({
    mutationFn: () => scan({ data: { text, domainConsent, ...(image ? { imageDataUrl: image } : {}) } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["scans"] });
      qc.invalidateQueries({ queryKey: ["dashboard_scan_counts"] });
    },
  });

  async function onFile(file: File | undefined) {
    if (!file || mutation.isPending) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please pick an image file, like a screenshot.");
      return;
    }
    try {
      setImage(await compressImage(file));
      mutation.reset();
    } catch {
      toast.error("We couldn't read that image. Try another screenshot.");
    }
  }

  const canSubmit = (text.trim().length > 0 || !!image) && !mutation.isPending;
  const looksLikeUrl = !image && !!getStandaloneWebUrl(text);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Is this a scam?" subtitle="Paste an email, text, WhatsApp message or link — or add a screenshot. We'll take a careful look." />

      <form
        className="surface-card p-4 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (canSubmit) mutation.mutate();
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          onFile(e.dataTransfer.files[0]);
        }}
      >
        <label htmlFor="content" className="sr-only">Message or link to check</label>
        <Textarea
          id="content"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            mutation.reset();
          }}
          disabled={mutation.isPending}
          placeholder="Paste the suspicious message or link here…"
          className="min-h-44 resize-y rounded-xl border-border bg-background/50 text-base"
          maxLength={8000}
        />

        {image && (
          <div className="relative mt-3 inline-block">
            <img src={image} alt="Screenshot to check" className="max-h-48 rounded-xl border border-border" />
            <button
              type="button"
              onClick={() => {
                setImage(null);
                mutation.reset();
              }}
              disabled={mutation.isPending}
              className="absolute -right-2 -top-2 rounded-full bg-primary p-1 text-primary-foreground shadow"
              aria-label="Remove screenshot"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input ref={fileRef} type="file" accept="image/*" disabled={mutation.isPending} className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
            <Button type="button" variant="outline" size="sm" disabled={mutation.isPending} onClick={() => fileRef.current?.click()}>
              <ImagePlus /> Add screenshot
            </Button>
            {looksLikeUrl && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Link2 className="h-3.5 w-3.5" /> Domain check — evidence, not a guessed safety score
              </span>
            )}
          </div>
          <Button type="submit" variant="hero" size="lg" disabled={!canSubmit} className="w-full sm:w-auto">
            {mutation.isPending ? <Loader2 className="animate-spin" /> : <ScanSearch />}
            {mutation.isPending ? "Checking…" : looksLikeUrl ? "Check domain" : "Check it"}
          </Button>
        </div>

        {looksLikeUrl && (
          <div className="mt-4 rounded-xl border border-border bg-accent/30 p-4 text-sm">
            <h2 className="font-semibold">Check a domain or website address</h2>
            <p className="mt-2 text-muted-foreground">Live checks use Google Safe Browsing's phishing, malware and unwanted-software lists when connected. A match means Dangerous; no match does not guarantee safety. We never open the website.</p>
            <label className="mt-3 flex items-start gap-3">
              <input type="checkbox" checked={domainConsent} disabled={mutation.isPending} onChange={(e) => { setDomainConsent(e.target.checked); mutation.reset(); }} className="mt-1" />
              <span>Allow sending this exact website address to Google Safe Browsing. Remove private information from the address first. Without permission or a connected service, only local address signals are checked.</span>
            </label>
          </div>
        )}

        {!text && !image && (
          <div className="mt-5 border-t border-border pt-4">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5" /> Try an example
            </p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => {
                    setText(ex.text);
                    mutation.reset();
                  }}
                  className="rounded-full border border-border px-3 py-1.5 text-sm transition-colors hover:border-primary/60 hover:bg-accent"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </form>

      <div className="mt-6 space-y-4">
        {mutation.isPending && <ScanResultSkeleton />}
        {mutation.isError && !mutation.isPending && (
          <ErrorNote message={mutation.error.message} onRetry={() => mutation.mutate()} />
        )}
        {mutation.data && !mutation.isPending && (
          <>
            <ScanResultCard result={qualifySavedLink(mutation.data.result, mutation.data.source, mutation.data.content)} />
            <p className="text-center text-sm text-muted-foreground">
              Saved to your <Link to="/history" className="font-semibold text-primary hover:underline">scan history</Link>.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
