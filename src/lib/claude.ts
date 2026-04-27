export type GenerateParams = {
  topic: string;
  subTopic: string;
  grade: string;
  difficulty: string;
  commonError?: string;
  count?: number;
};

export type GeneratedQuestion = {
  id: string;
  question: string;
  answer: string;
  steps: string[];
  metadata: {
    topic: string;
    subTopic: string;
    difficulty: string;
    grade: string;
    commonError: string;
  };
};

export type GenerateResult = {
  questions: GeneratedQuestion[];
  usage?: { input_tokens: number; output_tokens: number };
};

const SYSTEM_PROMPT = `You are an expert CBSE mathematics teacher and item-writer for Grades 6 to 9 in India.
You produce clean, curriculum-aligned, NON-HALLUCINATED math questions with rigorous, fully-worked step-by-step solutions.

Rules:
- Follow the latest CBSE / NCERT syllabus for the requested grade.
- Match the requested difficulty precisely (Easy = direct application; Medium = 2–3 step reasoning; Hard = multi-concept reasoning, no tricks beyond grade level).
- If a "common error" is specified, design the question so that students prone to that mistake will likely make it; the worked solution must explicitly highlight and avoid that error.
- Use plain text math (no LaTeX, no markdown). Use standard symbols: +, -, ×, ÷, =, ², ³, √, π, °, /, ≤, ≥.
- Keep numbers clean and pedagogically meaningful. Verify every answer by substitution before returning.
- Return ONLY valid JSON matching the schema. No prose, no preamble, no code fences.`;

function buildUserPrompt(p: GenerateParams) {
  const n = p.count ?? 4;
  return `Generate ${n} ${p.difficulty} CBSE Grade ${p.grade} math questions.

Topic: ${p.topic}
Sub-topic: ${p.subTopic}
Common error to target: ${p.commonError?.trim() || "(none specified — pick a typical misconception for this sub-topic)"}

Return JSON with this exact shape:
{
  "questions": [
    {
      "question": "string — the problem statement",
      "answer": "string — the final answer only (e.g. 'x = 5' or '36 cm²')",
      "steps": ["step 1", "step 2", "..."],
      "common_error_targeted": "string — the misconception this question probes"
    }
  ]
}`;
}

export async function generateQuestions(
  apiKey: string,
  params: GenerateParams,
): Promise<GenerateResult> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 2500,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: buildUserPrompt(params) }],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    let msg = text;
    try { msg = JSON.parse(text)?.error?.message ?? text; } catch {}
    throw new Error(`Claude API ${res.status}: ${msg}`);
  }

  const data = await res.json();
  const raw: string = data?.content?.[0]?.text ?? "";
  const jsonStr = extractJson(raw);
  const parsed = JSON.parse(jsonStr);

  const questions: GeneratedQuestion[] = (parsed.questions ?? []).map((q: any, i: number) => ({
    id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
    question: String(q.question ?? "").trim(),
    answer: String(q.answer ?? "").trim(),
    steps: Array.isArray(q.steps) ? q.steps.map((s: any) => String(s)) : [],
    metadata: {
      topic: params.topic,
      subTopic: params.subTopic,
      difficulty: params.difficulty,
      grade: params.grade,
      commonError: String(q.common_error_targeted ?? params.commonError ?? "").trim(),
    },
  }));

  return { questions, usage: data?.usage };
}

export async function regenerateOne(
  apiKey: string,
  params: GenerateParams,
): Promise<GeneratedQuestion> {
  const r = await generateQuestions(apiKey, { ...params, count: 1 });
  if (!r.questions[0]) throw new Error("No question returned");
  return r.questions[0];
}

function extractJson(s: string): string {
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) return fence[1].trim();
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start >= 0 && end > start) return s.slice(start, end + 1);
  return s;
}
