# AI Braiding Toolkit

> **Combine ChatGPT, Claude & Gemini for optimal results** — iteratively refine AI outputs until all models agree it's excellent.

---

## What is Braiding?

<img src="image.png" width="200" height="100">![Braiding Diagram](docs/braiding-diagram.jfif)</img>

*Credit: [Benjamin Alarie on LinkedIn](https://www.linkedin.com/posts/balarie_ive-found-a-surprisingly-effective-strategy-activity-7426991472597532672-zhlb/)*

**Braiding** is a prompting strategy that exploits the strengths of multiple AI models by running them in parallel, selecting the strongest output, and feeding it back into the other models for refinement — repeating until convergence.  [Benjamin Alarie first posted about this on LinkedIn](https://www.linkedin.com/posts/balarie_ive-found-a-surprisingly-effective-strategy-activity-7426991472597532672-zhlb/)

The process:

1. **Send the same prompt** to ChatGPT, Claude, and Gemini simultaneously
2. **Compare first outputs** and pick the strongest result
3. **Braid** — feed the best response to the other models as a starting point for improvement
4. **Rate** — ask each model to score the draft out of 100
5. **Repeat** until all models converge at 98–100

The result: polished analysis with no gaps and clear conclusions that no single model could produce alone.

---

## The App

This toolkit is a Next.js web app that automates the braiding workflow in a clean, interactive UI.

### How it works

```
Your Prompt
    │
    ├──► Claude ──────┐
    ├──► ChatGPT ─────┤  First Outputs
    └──► Gemini ──────┘
              │
         [You pick the best]
              │
    ┌─────────┴─────────┐
    │                   │
    ▼                   ▼
 Claude             Gemini      ← Refine using the best draft
    │                   │
    └─────────┬─────────┘
              │
         [Rate out of 100]
              │
     98 ✓  84 ✗  92 ✗
              │
         [Braid again]
              │
     98 ✓  99 ✓  98 ✓
              │
    ┌─────────┴──────────┐
    │  Convergence! 🏆   │
    │  Polished Analysis │
    │  No Gaps           │
    │  Clear Conclusions │
    └────────────────────┘
```

### Features

- **Parallel querying** — all models respond simultaneously, no waiting in sequence
- **Side-by-side comparison** — view and edit responses from each model in one screen
- **One-click braiding** — select the best response and instantly send it to the other models for improvement
- **Consensus rating** — each model rates the current draft out of 100; see scores at a glance
- **Convergence detection** — the session completes automatically when all models score the draft at or above your threshold (default: 98/100)
- **Round timeline** — track every braiding iteration and review how the output evolved
- **Inline editing** — edit any model's response before braiding to incorporate your own judgment
- **Session export** — download the full session history as JSON
- **Configurable models** — enable/disable any combination of the three models

---

## Getting Started

### Prerequisites

You'll need API keys for the models you want to use. At least **2 models** are required for braiding.

| Model    | Get an API key |
|----------|----------------|
| Claude   | [console.anthropic.com](https://console.anthropic.com) |
| ChatGPT  | [platform.openai.com](https://platform.openai.com) |
| Gemini   | [aistudio.google.com](https://aistudio.google.com) |

### Installation

```bash
# Clone the repo
git clone <repo-url>
cd ai-braiding-toolkit

# Install dependencies
npm install

# Set up environment (optional — keys can also be entered in the UI)
cp .env.example .env.local
# Edit .env.local and add your API keys
```

### Running

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Configuration

Click **Settings** in the top-right corner to:

- Enter API keys for each model (stored in `localStorage`, never sent to any server other than the respective AI provider)
- Enable or disable individual models
- Set the **convergence threshold** (default 98/100 — raise it for higher quality, lower it to converge faster)

---

## Usage

1. **Enter your prompt** in the text box and press **Send to All** (or `Ctrl+Enter`)
2. Wait for all models to respond
3. **Click the best response** to select it as the draft
4. Choose your next action:
   - **Braid** — send the draft to the other models for refinement, then repeat from step 3
   - **Rate Draft** — have all models score the current draft; if all scores meet the threshold, braiding is complete
5. When convergence is achieved, **export** the session or copy the final output

---

## Tech Stack

- [Next.js](https://nextjs.org/) 16 (App Router)
- [React](https://react.dev/) 19
- [Tailwind CSS](https://tailwindcss.com/) v4
- [Lucide React](https://lucide.dev/) icons
- [react-markdown](https://github.com/remarkjs/react-markdown) for rendering model output

---

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts      # Proxy to Claude / OpenAI / Gemini
│   │   └── rate/route.ts      # Scoring endpoint
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── BraidingApp.tsx        # Main session state & orchestration
│   ├── ModelCard.tsx          # Per-model response card
│   ├── RoundTimeline.tsx      # Round history navigation
│   └── SettingsPanel.tsx      # API keys & preferences modal
└── lib/
    ├── prompts.ts             # Braid & rating prompt templates
    └── types.ts               # Shared types & model configs
```

---

## Adding the Braiding Diagram

Save the diagram image from the LinkedIn post as `docs/braiding-diagram.png` so it displays in this README.

---

## License

ISC
