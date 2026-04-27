import { useState } from "react";
import type { GeneratedQuestion } from "@/lib/claude";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Check, X, ChevronDown, RefreshCw, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Status = "pending" | "accepted" | "rejected";

export function QuestionCard({
  index, q, status, regenerating, onAccept, onReject, onRegenerate,
}: {
  index: number;
  q: GeneratedQuestion;
  status: Status;
  regenerating?: boolean;
  onAccept: () => void;
  onReject: () => void;
  onRegenerate: () => void;
}) {
  const [open, setOpen] = useState(false);
  const diff = q.metadata.difficulty;

  return (
    <div
      className={cn(
        "group relative rounded-2xl border bg-card p-6 shadow-sm transition-all",
        status === "accepted" && "border-success/40 bg-success/5",
        status === "rejected" && "border-destructive/40 bg-destructive/5 opacity-70",
      )}
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 font-display text-lg text-primary">
            {index + 1}
          </span>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary">{q.metadata.topic}</Badge>
            <Badge variant="outline">Grade {q.metadata.grade}</Badge>
            <Badge
              className={cn(
                diff === "Easy" && "bg-success/15 text-success-foreground border-success/30",
                diff === "Medium" && "bg-accent text-accent-foreground border-accent",
                diff === "Hard" && "bg-destructive/15 text-destructive border-destructive/30",
              )}
              variant="outline"
            >
              {diff}
            </Badge>
          </div>
        </div>
        {status === "accepted" && (
          <span className="rounded-full bg-success px-3 py-1 text-xs font-medium text-success-foreground">
            ✓ Added to {diff} DB
          </span>
        )}
        {status === "rejected" && (
          <span className="rounded-full bg-destructive px-3 py-1 text-xs font-medium text-destructive-foreground">
            Rejected
          </span>
        )}
      </div>

      <p className="mb-4 text-lg leading-relaxed text-foreground">{q.question}</p>

      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger asChild>
          <button className="flex items-center gap-2 text-sm font-medium text-primary hover:underline">
            <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
            {open ? "Hide" : "Show"} answer & solution
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-4 space-y-3 rounded-lg bg-muted/50 p-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Answer</div>
            <div className="mt-1 font-mono text-base text-foreground">{q.answer}</div>
          </div>
          {q.steps.length > 0 && (
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Steps</div>
              <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm text-foreground">
                {q.steps.map((s, i) => <li key={i}>{s}</li>)}
              </ol>
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>

      <div className="mt-5 space-y-3 border-t pt-4">
        <div className="text-xs text-muted-foreground">
          <span className="font-semibold">Sub-topic:</span> {q.metadata.subTopic}
          {q.metadata.commonError && (
            <>
              <span className="mx-2">•</span>
              <span className="font-semibold">Common error:</span> {q.metadata.commonError}
            </>
          )}
        </div>

        {status === "pending" && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={onAccept} className="bg-success hover:bg-success/90 text-success-foreground">
              <Check className="mr-1 h-4 w-4" /> Accept
            </Button>
            <Button size="sm" variant="outline" onClick={onReject} className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive">
              <X className="mr-1 h-4 w-4" /> Reject
            </Button>
            <Button size="sm" variant="ghost" onClick={onRegenerate} disabled={regenerating}>
              {regenerating ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-1 h-4 w-4" />}
              Regenerate
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
