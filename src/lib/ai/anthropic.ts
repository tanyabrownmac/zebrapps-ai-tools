import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

export const ToolDraftSchema = z.object({
  slug: z.string().min(3).optional(),
  name: z.string().min(2),
  shortDescription: z.string().min(10),
  fullDescription: z.string().min(20),
  pros: z.array(z.string().min(2)).default([]),
  cons: z.array(z.string().min(2)).default([]),
  pricingType: z.enum(["FREE", "PAID", "FREEMIUM"]),
  pricingNotes: z.string().optional().default(""),
  freePlanDetails: z.unknown().optional().nullable(),
  usageGuide: z
    .array(
      z.object({
        title: z.string().min(2),
        explanation: z.string().min(10),
        exampleInput: z.string().optional(),
        exampleOutput: z.string().optional(),
      }),
    )
    .min(5),
  useCases: z.array(z.string().min(2)).default([]),
  tags: z.array(z.string().min(2)).default([]),
  zebrappsRating: z.number().int().min(1).max(5).default(3),
  outboundUrl: z.string().url(),
});

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 80);
}

function extractJson(text: string) {
  const trimmed = text.trim();
  // If the model wrapped it in ```json fences, strip them.
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  return fenced ? fenced[1].trim() : trimmed;
}

export async function researchToolDraft(input: {
  toolName: string;
  toolUrl: string;
  notes?: string;
}) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return {
      ok: false as const,
      error: "Missing ANTHROPIC_API_KEY",
    };
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const system = [
    "You are an expert AI tools researcher for a product called ai-tools (Zebrapps).",
    "Return ONLY a single JSON object, with NO surrounding text.",
    "The JSON MUST match this shape exactly:",
    "{",
    '  "slug": "string (kebab-case, optional)",',
    '  "name": "string",',
    '  "shortDescription": "string (1-2 lines)",',
    '  "fullDescription": "string",',
    '  "pros": ["string", "..."],',
    '  "cons": ["string", "..."],',
    '  "pricingType": "FREE|PAID|FREEMIUM",',
    '  "pricingNotes": "string",',
    '  "freePlanDetails": object|null,',
    '  "usageGuide": [',
    '    {"title":"...","explanation":"...","exampleInput":"...","exampleOutput":"..."},',
    "    ... at least 5 steps",
    "  ],",
    '  "useCases": ["string", "..."],',
    '  "tags": ["string", "..."],',
    '  "zebrappsRating": 1-5,',
    '  "outboundUrl": "https://..."',
    "}",
    "Guidelines:",
    "- usageGuide steps must be concrete and include exampleInput/exampleOutput when relevant.",
    "- Keep tags short (1-2 words) and useCases short (phrases).",
    "- If uncertain, make reasonable assumptions but do not invent false claims about pricing.",
  ].join("\n");

  const user = [
    `Tool name: ${input.toolName}`,
    `Tool URL: ${input.toolUrl}`,
    input.notes ? `Notes: ${input.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const resp = await client.messages.create({
    model: "claude-3-5-sonnet-latest",
    max_tokens: 2400,
    temperature: 0.2,
    system,
    messages: [{ role: "user", content: user }],
  });

  const text =
    resp.content.find((c) => c.type === "text")?.text?.toString() ?? "";
  const jsonText = extractJson(text);

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return {
      ok: false as const,
      error: "AI response was not valid JSON",
      raw: text,
    };
  }

  const validated = ToolDraftSchema.safeParse(parsed);
  if (!validated.success) {
    return {
      ok: false as const,
      error: "AI JSON did not match expected schema",
      issues: validated.error.flatten(),
      raw: parsed,
    };
  }

  const slug = validated.data.slug ? slugify(validated.data.slug) : slugify(validated.data.name);

  return {
    ok: true as const,
    draft: { ...validated.data, slug },
  };
}

