import { NextRequest, NextResponse } from "next/server";
import type { ModelProvider } from "@/lib/types";

const RATING_SYSTEM_PROMPT = `You are a critical evaluator. You will be given:
1. An original prompt/task
2. A draft response

Rate the draft response on a scale of 0-100 based on:
- Accuracy and correctness (25 points)
- Completeness and thoroughness (25 points)
- Clarity and organization (25 points)
- Creativity and insight (25 points)

You MUST respond in EXACTLY this JSON format, nothing else:
{"score": <number>, "explanation": "<brief 1-2 sentence explanation>"}`;

function getKey(model: ModelProvider, clientKey?: string): string {
  const key = clientKey || {
    claude: process.env.ANTHROPIC_API_KEY,
    openai: process.env.OPENAI_API_KEY,
    gemini: process.env.GEMINI_API_KEY,
  }[model];
  if (!key) throw new Error(`API key not configured for ${model}`);
  return key;
}

async function getRating(
  model: ModelProvider,
  apiKey: string,
  originalPrompt: string,
  draft: string
): Promise<{ score: number; explanation: string }> {
  const prompt = `Original task:\n${originalPrompt}\n\nDraft response to evaluate:\n${draft}`;

  const apiHandlers: Record<ModelProvider, () => Promise<string>> = {
    claude: async () => {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 256,
          system: RATING_SYSTEM_PROMPT,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!res.ok) throw new Error(`Claude API error: ${res.status}`);
      const data = await res.json();
      return data.content[0].text;
    },
    openai: async () => {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o",
          messages: [
            { role: "system", content: RATING_SYSTEM_PROMPT },
            { role: "user", content: prompt },
          ],
          max_tokens: 256,
        }),
      });
      if (!res.ok) throw new Error(`OpenAI API error: ${res.status}`);
      const data = await res.json();
      return data.choices[0].message.content;
    },
    gemini: async () => {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: RATING_SYSTEM_PROMPT }] },
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { maxOutputTokens: 256 },
          }),
        }
      );
      if (!res.ok) throw new Error(`Gemini API error: ${res.status}`);
      const data = await res.json();
      return data.candidates[0].content.parts[0].text;
    },
  };

  const raw = await apiHandlers[model]();
  const jsonMatch = raw.match(/\{[\s\S]*?\}/);
  if (!jsonMatch) throw new Error("Could not parse rating response");
  const parsed = JSON.parse(jsonMatch[0]);
  return {
    score: Math.min(100, Math.max(0, Math.round(parsed.score))),
    explanation: parsed.explanation || "",
  };
}

export async function POST(req: NextRequest) {
  try {
    const { model, originalPrompt, draft, apiKey: clientKey } = await req.json();

    if (!model || !originalPrompt || !draft) {
      return NextResponse.json(
        { error: "Missing model, originalPrompt, or draft" },
        { status: 400 }
      );
    }

    const apiKey = getKey(model as ModelProvider, clientKey);
    const result = await getRating(model as ModelProvider, apiKey, originalPrompt, draft);
    return NextResponse.json({ model, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
