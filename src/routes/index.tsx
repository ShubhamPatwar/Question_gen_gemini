import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Sparkles, Settings, Plus, Sigma } from "lucide-react";
import { ApiKeyDialog, getStoredKey } from "@/components/ApiKeyDialog";
import { QuestionCard } from "@/components/QuestionCard";
import { generateQuestions, regenerateOne, type GeneratedQuestion, type GenerateParams } from "@/lib/claude";
import { toast, Toaster } from "sonner";

export const Route = createFileRoute("/")({ component: Index });

type Status = "pending" | "accepted" | "rejected";

function Index() {
  const [keyDialog, setKeyDialog] = useState(false);
  const [hasKey, setHasKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [moreLoading, setMoreLoading] = useState(false);
  const [regenId, setRegenId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [statuses, setStatuses] = useState<Record<string, Status>>({});
  const [usage, setUsage] = useState<{ input_tokens: number; output_tokens: number } | null>(null);

  const [form, setForm] = useState<GenerateParams>({
    topic: "Algebra",
    subTopic: "Linear equations in one variable",
    grade: "7",
    difficulty: "Medium",
    commonError: "",
  });

  useEffect(() => { setHasKey(!!getStoredKey()); }, []);

  const ensureKey = () => {
    if (!getStoredKey()) { setKeyDialog(true); return false; }
    return true;
  };

  const handleGenerate = async () => {
    if (!form.topic.trim() || !form.subTopic.trim()) {
      toast.error("Please fill topic and sub-topic");
      return;
    }
    if (!ensureKey()) return;
    setLoading(true);
    try {
      const r = await generateQuestions(getStoredKey(), { ...form, count: 4 });
      setQuestions(r.questions);
      setStatuses({});
      if (r.usage) setUsage(r.usage);
      toast.success(`Generated ${r.questions.length} questions`);
    } catch (e: any) {
      toast.error(e.message ?? "Generation failed");
    } finally { setLoading(false); }
  };

  const handleMore = async () => {
    if (!ensureKey()) return;
    setMoreLoading(true);
    try {
      const r = await generateQuestions(getStoredKey(), { ...form, count: 3 });
      setQuestions((prev) => [...prev, ...r.questions]);
      if (r.usage) setUsage(r.usage);
      toast.success(`Added ${r.questions.length} more`);
    } catch (e: any) {
      toast.error(e.message ?? "Generation failed");
    } finally { setMoreLoading(false); }
  };

  const handleRegenerate = async (id: string) => {
    if (!ensureKey()) return;
    setRegenId(id);
    try {
      const q = await regenerateOne(getStoredKey(), form);
      setQuestions((prev) => prev.map((x) => (x.id === id ? q : x)));
    } catch (e: any) {
      toast.error(e.message ?? "Regeneration failed");
    } finally { setRegenId(null); }
  };

  return (
    <div className="min-h-screen bg-background">
      <Toaster position="top-right" richColors />
      <ApiKeyDialog open={keyDialog} onOpenChange={setKeyDialog} onSaved={() => setHasKey(true)} />

      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sigma className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-xl leading-none">MathForge</div>
              <div className="text-xs text-muted-foreground">CBSE Grades 6–9 · powered by Claude</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {usage && (
              <span className="hidden text-xs text-muted-foreground sm:inline">
                {usage.input_tokens} in · {usage.output_tokens} out tokens
              </span>
            )}
            <Button variant="outline" size="sm" onClick={() => setKeyDialog(true)}>
              <Settings className="mr-1.5 h-4 w-4" />
              {hasKey ? "API key set" : "Set API key"}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <section className="mb-10">
          <h1 className="font-display text-5xl leading-tight tracking-tight text-foreground">
            Generate <em className="text-primary">curriculum-aligned</em> math questions in seconds.
          </h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Choose a topic, target a common misconception, and Claude crafts CBSE-grade problems with worked solutions you can review and accept.
          </p>
        </section>

        <section className="rounded-2xl border bg-card p-6 shadow-sm md:p-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="topic">Topic</Label>
              <Input id="topic" placeholder="e.g. Algebra, Geometry" value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })} />
            </div>
            <div className="space-y-1.5 lg:col-span-2">
              <Label htmlFor="sub">Sub-topic</Label>
              <Input id="sub" placeholder="e.g. Two-step linear equations" value={form.subTopic}
                onChange={(e) => setForm({ ...form, subTopic: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Grade</Label>
              <Select value={form.grade} onValueChange={(v) => setForm({ ...form, grade: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["6", "7", "8", "9"].map((g) => <SelectItem key={g} value={g}>Grade {g}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Difficulty</Label>
              <Select value={form.difficulty} onValueChange={(v) => setForm({ ...form, difficulty: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Easy", "Medium", "Hard"].map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="err">Common error targeted <span className="text-muted-foreground">(optional)</span></Label>
              <Input id="err" placeholder="e.g. Sign error when transposing" value={form.commonError}
                onChange={(e) => setForm({ ...form, commonError: e.target.value })} />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button onClick={handleGenerate} disabled={loading} size="lg">
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
              {loading ? "Generating..." : "Generate Questions"}
            </Button>
            {questions.length > 0 && (
              <Button onClick={handleMore} disabled={moreLoading} variant="outline" size="lg">
                {moreLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                Generate more
              </Button>
            )}
          </div>
        </section>

        <section className="mt-10">
          {loading && questions.length === 0 && (
            <div className="space-y-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-48 animate-pulse rounded-2xl border bg-muted/30" />
              ))}
            </div>
          )}

          {questions.length > 0 && (
            <div className="space-y-4">
              {questions.map((q, i) => (
                <QuestionCard
                  key={q.id}
                  index={i}
                  q={q}
                  status={statuses[q.id] ?? "pending"}
                  regenerating={regenId === q.id}
                  onAccept={() => { setStatuses((s) => ({ ...s, [q.id]: "accepted" })); toast.success(`Added to ${q.metadata.difficulty} DB`); }}
                  onReject={() => { setStatuses((s) => ({ ...s, [q.id]: "rejected" })); }}
                  onRegenerate={() => handleRegenerate(q.id)}
                />
              ))}
            </div>
          )}

          {!loading && questions.length === 0 && (
            <div className="rounded-2xl border border-dashed bg-card/50 p-12 text-center">
              <Sigma className="mx-auto h-10 w-10 text-muted-foreground/40" />
              <p className="mt-4 font-display text-2xl text-foreground">Your questions will appear here</p>
              <p className="mt-1 text-sm text-muted-foreground">Set your Claude API key, fill the form, and hit Generate.</p>
            </div>
          )}
        </section>
      </main>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        Demo · No data leaves your browser except direct calls to Anthropic.
      </footer>
    </div>
  );
}
