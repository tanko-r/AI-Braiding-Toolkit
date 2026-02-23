import { NextRequest, NextResponse } from "next/server";
import type { ModelProvider } from "@/lib/types";

function getKey(model: ModelProvider, clientKey?: string): string {
  const key = clientKey || {
    claude: process.env.ANTHROPIC_API_KEY,
    openai: process.env.OPENAI_API_KEY,
    gemini: process.env.GEMINI_API_KEY,
  }[model];
  if (!key) throw new Error(`API key not configured for ${model}. Add it in Settings.`);
  return key;
}

async function callClaude(prompt: string, apiKey: string, systemPrompt?: string): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      system: systemPrompt || "You are a helpful assistant.",
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Claude API error: ${res.status} - ${err}`);
  }

  const data = await res.json();
  return data.content[0].text;
}

async function callOpenAI(prompt: string, apiKey: string, systemPrompt?: string): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt || "You are a helpful assistant." },
        { role: "user", content: prompt },
      ],
      max_tokens: 4096,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI API error: ${res.status} - ${err}`);
  }

  const data = await res.json();
  return data.choices[0].message.content;
}

async function callGemini(prompt: string, apiKey: string, systemPrompt?: string): Promise<string> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: systemPrompt
          ? { parts: [{ text: systemPrompt }] }
          : undefined,
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 4096 },
      }),
    }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API error: ${res.status} - ${err}`);
  }

  const data = await res.json();
  return data.candidates[0].content.parts[0].text;
}

type ModelFn = (prompt: string, apiKey: string, system?: string) => Promise<string>;

const providers: Record<ModelProvider, ModelFn> = {
  claude: callClaude,
  openai: callOpenAI,
  gemini: callGemini,
};

export async function POST(req: NextRequest) {
  try {
    const { prompt, model, systemPrompt, apiKey: clientKey } = await req.json();

    if (!prompt || !model) {
      return NextResponse.json({ error: "Missing prompt or model" }, { status: 400 });
    }

    const callModel = providers[model as ModelProvider];
    if (!callModel) {
      return NextResponse.json({ error: `Unknown model: ${model}` }, { status: 400 });
    }

    const apiKey = getKey(model as ModelProvider, clientKey);
    const content = await callModel(prompt, apiKey, systemPrompt);
    return NextResponse.json({ content, model });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
