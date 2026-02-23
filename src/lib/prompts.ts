export function buildBraidPrompt(
  originalPrompt: string,
  previousDraft: string,
  sourceModel: string
): string {
  return `I'm using a "braiding" technique to iteratively improve a response across multiple AI models.

Here is the original task:
---
${originalPrompt}
---

Here is the current best draft (produced by ${sourceModel}):
---
${previousDraft}
---

Your job: Carefully review this draft. Improve it while preserving what's already strong. Focus on:
- Fixing any errors or inaccuracies
- Filling gaps or adding missing perspectives
- Improving clarity and organization
- Enhancing the quality of writing and argumentation

Produce an improved version of the full response. Do NOT just critique — rewrite and improve the entire response.`;
}

export function buildRatingPrompt(originalPrompt: string, draft: string): string {
  return `Original task:\n${originalPrompt}\n\nDraft response to evaluate:\n${draft}`;
}
