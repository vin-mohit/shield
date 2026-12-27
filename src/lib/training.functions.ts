import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Difficulty, Scenario } from "./shield-types";

const SCAM_THEMES = [
  "bank fraud alert asking to verify a payment",
  "parcel delivery notice asking for a small redelivery fee",
  "boss or manager urgently asking for gift cards",
  "fake job offer with high pay for easy remote work",
  "romance or 'wrong number' message that turns friendly",
  "tax refund or government benefits notice",
  "streaming subscription payment failed",
  "tech support warning about a virus on your device",
  "prize or giveaway winner notification",
  "family member texting from a 'new number' needing money",
  "crypto investment opportunity from a new online friend",
  "account login from a new device - confirm it was you",
];

const LEGIT_THEMES = [
  "real bank notification about a card purchase that only says to check the official app",
  "genuine parcel delivery update with a tracking reference and no payment request",
  "colleague sharing meeting notes for tomorrow",
  "appointment reminder from a dentist or clinic",
  "real two-step login code message that warns never to share the code",
  "order confirmation from an online shop the person used",
  "friend sharing weekend plans",
  "school or community group announcement",
  "subscription renewal receipt with no action required",
];

const DIFFICULTY_GUIDE: Record<Difficulty, string> = {
  Easy: "Scams should have obvious clues (odd links, spelling slips, crazy urgency). Legit messages should be clearly ordinary.",
  Medium: "Scams should look fairly polished with 2-3 noticeable clues. Legit messages may contain links or mild urgency but nothing risky.",
  Hard: "Scams must look very convincing with subtle clues (lookalike domains, slightly-off sender, unusual payment route). Legit messages should look like they could be scams at first glance but have no genuine red flags.",
};

const SCENARIO_SYSTEM = `You create realistic practice messages for a scam-awareness trainer used by everyday people.
Use fictional but realistic-looking organisations (e.g. "Northgate Bank", "SwiftParcel", "StreamMax") — never real brand names. Links must use fake domains (.example-style or obviously fictional) so nobody is harmed.
Write the message exactly as it would appear on the person's phone or inbox. Keep body under 90 words.
For legit messages, clues explain what makes it trustworthy. For scams, clues are the red flags.
clues: 2-4 items, each with a short clue and a friendly plain-English explanation.
explanation: 1-2 sentence takeaway in a calm, encouraging tone.
subject: email subject line, or empty string for non-email channels.`;

const SCENARIO_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["channel", "sender", "subject", "body", "category", "clues", "explanation"],
  properties: {
    channel: { type: "string", enum: ["SMS", "Email", "WhatsApp", "Social DM"] },
    sender: { type: "string" },
    subject: { type: "string" },
    body: { type: "string" },
    category: { type: "string" },
    clues: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["clue", "explanation"],
        properties: { clue: { type: "string" }, explanation: { type: "string" } },
      },
    },
    explanation: { type: "string" },
  },
};

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

export const generateScenario = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { difficulty: string }) => {
    const d = input.difficulty;
    const difficulty: Difficulty = d === "Medium" || d === "Hard" ? d : "Easy";
    return { difficulty };
  })
  .handler(async ({ data }): Promise<Scenario> => {
    const { generateStructured } = await import("./ai.server");
    const isScam = Math.random() < 0.55;
    const theme = isScam ? pick(SCAM_THEMES) : pick(LEGIT_THEMES);
    const raw = await generateStructured<Omit<Scenario, "id" | "difficulty" | "is_scam">>({
      system: SCENARIO_SYSTEM,
      parts: [
        {
          type: "input_text",
          text: `Create one ${isScam ? "SCAM" : "LEGITIMATE (not a scam)"} message.\nTheme: ${theme}.\nDifficulty: ${data.difficulty}. ${DIFFICULTY_GUIDE[data.difficulty]}\nVariation seed: ${crypto.randomUUID().slice(0, 8)}`,
        },
      ],
      schemaName: "training_scenario",
      schema: SCENARIO_SCHEMA,
    });
    return {
      ...raw,
      clues: raw.clues.slice(0, 4),
      id: crypto.randomUUID(),
      difficulty: data.difficulty,
      is_scam: isScam,
    };
  });
