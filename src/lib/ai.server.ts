import {
  generateResponse,
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
} from "@lovable.dev/ai-gateway";

type UserPart =
  | { type: "input_text"; text: string }
  | { type: "input_image"; image_url: string; detail: "auto" | "low" | "high" };

const MODEL = "openai/gpt-6-astra" as const;

function friendlyError(e: unknown): string {
  if (e instanceof GatewayError && e.remote?.code === "content_filter") return "The AI helper couldn't analyse this content. No verdict has been saved.";
  if (e instanceof RateLimitError) return "Shield is a little busy right now. Please try again in a moment.";
  if (e instanceof PaymentRequiredError) return "The AI helper has run out of credits. Please top up and try again.";
  if (e instanceof GatewayError) {
    console.error("AI gateway error", e.code, e.httpStatus, e.ids);
    return "We couldn't reach the AI helper just now. Please try again.";
  }
  console.error(e);
  return "Something went wrong while thinking that through. Please try again.";
}

export async function generateStructured<T>(args: {
  system: string;
  parts: UserPart[];
  schemaName: string;
  schema: Record<string, unknown>;
}): Promise<T> {
  let response: Awaited<ReturnType<typeof generateResponse<typeof MODEL>>>;
  try {
    response = await generateResponse({
      model: MODEL,
      input: [
        { role: "system", content: args.system },
        { role: "user", content: args.parts },
      ],
      reasoning: { effort: "low" },
      text: {
        format: { type: "json_schema", name: args.schemaName, schema: args.schema, strict: true },
      },
    });
  } catch (e) {
    throw new Error(friendlyError(e));
  }

  if (response.status !== "completed") {
    throw new Error("The AI helper couldn't finish this check. No verdict has been saved.");
  }

  let text = "";
  let refusal = "";
  for (const item of response.output ?? []) {
    if (item.type !== "message") continue;
    for (const c of item.content) {
      if (c.type === "output_text") text += c.text;
      else if (c.type === "refusal") refusal += c.refusal;
    }
  }
  if (!text) {
    throw new Error(refusal ? "The AI helper declined to analyse this content." : "The AI helper returned an empty answer. Please try again.");
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error("The AI helper's answer was garbled. Please try again.");
  }
}
