export type Answer = "yes" | "no" | "unsure";

export interface SecurityQuestion {
  id: string;
  question: string;
  hint: string;
  weight: number;
}

/** Weights add up to 100. A "yes" earns the full weight. */
export const SECURITY_QUESTIONS: SecurityQuestion[] = [
  {
    id: "two_factor",
    question: "Have you turned on two-step verification for your email and bank?",
    hint: "That's the extra code you get by text or an app when you log in.",
    weight: 14,
  },
  {
    id: "password_manager",
    question: "Do you use a password manager?",
    hint: "An app that remembers your passwords for you, like Bitwarden, 1Password or your phone's built-in one.",
    weight: 12,
  },
  {
    id: "unique_passwords",
    question: "Does every important account have its own unique password?",
    hint: "No reusing the same password for email, bank and shopping.",
    weight: 12,
  },
  {
    id: "updates",
    question: "Do you install phone and computer updates within a few days?",
    hint: "Updates often patch holes that scammers love to use.",
    weight: 10,
  },
  {
    id: "phone_lock",
    question: "Is your phone locked with a PIN, fingerprint or face unlock?",
    hint: "If it's lost, a lock keeps your life private.",
    weight: 10,
  },
  {
    id: "backups",
    question: "Are your important photos and files backed up automatically?",
    hint: "Cloud backup or an external drive both count.",
    weight: 9,
  },
  {
    id: "recovery_info",
    question: "Is your account recovery info (backup phone or email) up to date?",
    hint: "It's how you get back in if you're ever locked out.",
    weight: 9,
  },
  {
    id: "public_wifi",
    question: "On public Wi-Fi, do you avoid banking or use a VPN?",
    hint: "Think cafés, airports and hotels.",
    weight: 8,
  },
  {
    id: "breach_check",
    question: "Have you checked whether your email appeared in a data breach this year?",
    hint: "Sites like haveibeenpwned.com make this a 30-second check.",
    weight: 8,
  },
  {
    id: "app_permissions",
    question: "Do you review which apps can see your location, camera and contacts?",
    hint: "A quick look in your phone's privacy settings.",
    weight: 8,
  },
];

/** Share of a question's weight earned for "Not sure". */
export const UNSURE_CREDIT = 0.3;

export type ScoreLevel = "Beginner" | "Getting Safer" | "Protected" | "Cyber Pro";

export function computeSecurityScore(
  answers: Record<string, Answer | undefined>,
  completedQuestionIds: Iterable<string> = [],
): number {
  const completed = new Set(completedQuestionIds);
  let total = 0;
  for (const q of SECURITY_QUESTIONS) {
    const a = answers[q.id];
    if (a === "yes" || completed.has(q.id)) total += q.weight;
    else if (a === "unsure") total += q.weight * UNSURE_CREDIT;
  }
  return Math.max(0, Math.min(100, Math.round(total)));
}

export function scoreLevel(score: number): ScoreLevel {
  if (score >= 85) return "Cyber Pro";
  if (score >= 65) return "Protected";
  if (score >= 40) return "Getting Safer";
  return "Beginner";
}

export const LEVEL_COPY: Record<ScoreLevel, string> = {
  Beginner: "Everyone starts somewhere. A few small habits will make a big difference.",
  "Getting Safer": "Nice foundation! A couple of upgrades and you'll be well protected.",
  Protected: "You're doing great. Just a few gaps left to close.",
  "Cyber Pro": "Seriously impressive. Scammers would have a hard time with you.",
};

/** Question ids where the user didn't answer "yes" — the weak spots. */
export function weakQuestionIds(answers: Record<string, Answer | undefined>): string[] {
  return SECURITY_QUESTIONS.filter((q) => answers[q.id] !== "yes").map((q) => q.id);
}

/** Question ids an action plan has fixed, given which action ids are ticked off. */
export function completedQuestionIds(
  plan: { id: string; question_id: string }[],
  completedActionIds: string[],
): string[] {
  const done = new Set(completedActionIds);
  return plan.filter((a) => done.has(a.id)).map((a) => a.question_id);
}
