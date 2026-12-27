import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { SECURITY_QUESTIONS, type Answer } from "./security-score";
import type { PlanAction } from "./shield-types";
import type { Json } from "@/integrations/supabase/types";

const QUESTION_IDS = SECURITY_QUESTIONS.map((q) => q.id);

const PLAN_SYSTEM = `You are Shield, a friendly personal cybersecurity coach for everyday people.
Given someone's answers to a short safety quiz, write a prioritised top-5 action plan ranked by impact (biggest protection for least effort first).
Rules:
- Focus on questions answered "no" or "unsure" first, ordered by their weight. At most one action per question_id.
- If fewer than 5 weak areas exist, fill remaining slots with useful bonus actions using question_id "bonus".
- title: short and encouraging, starts with a verb (e.g. "Turn on two-step login for your email").
- why: one friendly sentence on what it protects.
- impact: "High", "Medium" or "Low".
- estimated_time: realistic, like "5 min" or "15 min".
- steps: 3-6 simple numbered-style steps (no numbers in the text), mention real common settings menus on iPhone/Android/Windows/Mac where helpful. No jargon.
Never scary, never preachy.`;

const PLAN_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["actions"],
  properties: {
    actions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["question_id", "title", "why", "impact", "estimated_time", "steps"],
        properties: {
          question_id: { type: "string", enum: [...QUESTION_IDS, "bonus"] },
          title: { type: "string" },
          why: { type: "string" },
          impact: { type: "string", enum: ["High", "Medium", "Low"] },
          estimated_time: { type: "string" },
          steps: { type: "array", items: { type: "string" } },
        },
      },
    },
  },
};

export const generateSecurityPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { answers: Record<string, string> }) => {
    const answers: Record<string, Answer> = {};
    for (const id of QUESTION_IDS) {
      const v = input.answers?.[id];
      answers[id] = v === "yes" || v === "no" || v === "unsure" ? v : "unsure";
    }
    return { answers };
  })
  .handler(async ({ data, context }) => {
    const { generateStructured } = await import("./ai.server");
    const lines = SECURITY_QUESTIONS.map(
      (q) => `- ${q.id} (weight ${q.weight}): "${q.question}" → ${data.answers[q.id]}`,
    ).join("\n");

    const raw = await generateStructured<{ actions: Omit<PlanAction, "id">[] }>({
      system: PLAN_SYSTEM,
      parts: [{ type: "input_text", text: `Quiz answers:\n${lines}\n\nWrite the top-5 plan.` }],
      schemaName: "security_plan",
      schema: PLAN_SCHEMA,
    });

    const seen = new Set<string>();
    const plan: PlanAction[] = [];
    for (const a of raw.actions) {
      if (a.question_id !== "bonus") {
        if (seen.has(a.question_id) || data.answers[a.question_id] === "yes") continue;
        seen.add(a.question_id);
      }
      plan.push({ ...a, id: `a${plan.length + 1}`, steps: a.steps.slice(0, 6) });
      if (plan.length === 5) break;
    }

    const { error } = await context.supabase.from("security_profiles").upsert({
      user_id: context.userId,
      answers: data.answers as unknown as NonNullable<Json>,
      plan: plan as unknown as NonNullable<Json>,
      completed_actions: [],
    });
    if (error) {
      console.error(error);
      throw new Error("Your plan is ready but couldn't be saved. Please try again.");
    }
    return { answers: data.answers, plan };
  });
