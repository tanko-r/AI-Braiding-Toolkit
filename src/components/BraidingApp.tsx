"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import {
  Send,
  Settings,
  RotateCcw,
  ChevronRight,
  Sparkles,
  Trophy,
  Download,
  ArrowRight,
} from "lucide-react";
import ModelCard from "./ModelCard";
import SettingsPanel from "./SettingsPanel";
import RoundTimeline from "./RoundTimeline";
import type {
  ModelProvider,
  ModelResponse,
  BraidRound,
  ModelConfig,
} from "@/lib/types";
import { MODEL_CONFIGS } from "@/lib/types";
import { buildBraidPrompt } from "@/lib/prompts";

interface ApiKeys {
  claude: string;
  openai: string;
  gemini: string;
}

export default function BraidingApp() {
  // Settings state
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apiKeys, setApiKeys] = useState<ApiKeys>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("braid-api-keys");
      if (saved) return JSON.parse(saved);
    }
    return { claude: "", openai: "", gemini: "" };
  });
  const [enabledModels, setEnabledModels] = useState<Record<ModelProvider, boolean>>({
    claude: true,
    openai: true,
    gemini: true,
  });
  const [convergenceThreshold, setConvergenceThreshold] = useState(98);

  // Session state
  const [prompt, setPrompt] = useState("");
  const [originalPrompt, setOriginalPrompt] = useState("");
  const [rounds, setRounds] = useState<BraidRound[]>([]);
  const [currentResponses, setCurrentResponses] = useState<
    Record<ModelProvider, ModelResponse>
  >({} as Record<ModelProvider, ModelResponse>);
  const [selectedModel, setSelectedModel] = useState<ModelProvider | null>(null);
  const [phase, setPhase] = useState<
    "input" | "responding" | "selecting" | "rating" | "converged"
  >("input");
  const [activeRound, setActiveRound] = useState(0);

  const promptRef = useRef<HTMLTextAreaElement>(null);

  // Persist API keys
  useEffect(() => {
    localStorage.setItem("braid-api-keys", JSON.stringify(apiKeys));
  }, [apiKeys]);

  const activeModels = MODEL_CONFIGS.filter((m) => enabledModels[m.id]);

  const callModel = useCallback(
    async (
      model: ModelProvider,
      userPrompt: string,
      systemPrompt?: string
    ): Promise<string> => {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: userPrompt,
          model,
          systemPrompt,
          apiKey: apiKeys[model] || undefined,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      return data.content;
    },
    [apiKeys]
  );

  const rateWithModel = useCallback(
    async (
      model: ModelProvider,
      origPrompt: string,
      draft: string
    ): Promise<{ score: number; explanation: string }> => {
      const res = await fetch("/api/rate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, originalPrompt: origPrompt, draft, apiKey: apiKeys[model] || undefined }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      return { score: data.score, explanation: data.explanation };
    },
    [apiKeys]
  );

  // Step 1: Send initial prompt to all models
  const handleSendPrompt = useCallback(async () => {
    if (!prompt.trim() || activeModels.length === 0) return;

    const currentPrompt = prompt.trim();
    setOriginalPrompt(currentPrompt);
    setPrompt("");
    setPhase("responding");
    setSelectedModel(null);
    setActiveRound(rounds.length);

    // Initialize loading state for each model
    const initResponses: Record<string, ModelResponse> = {};
    for (const m of activeModels) {
      initResponses[m.id] = { model: m.id, content: "", loading: true };
    }
    setCurrentResponses(initResponses as Record<ModelProvider, ModelResponse>);

    // Fire all requests in parallel
    const promises = activeModels.map(async (m) => {
      try {
        const content = await callModel(m.id, currentPrompt);
        setCurrentResponses((prev) => ({
          ...prev,
          [m.id]: { model: m.id, content, loading: false },
        }));
      } catch (err) {
        setCurrentResponses((prev) => ({
          ...prev,
          [m.id]: {
            model: m.id,
            content: "",
            loading: false,
            error: err instanceof Error ? err.message : "Unknown error",
          },
        }));
      }
    });

    await Promise.all(promises);
    setPhase("selecting");
  }, [prompt, activeModels, callModel, rounds.length]);

  // Step 2: User selects best response, feed to others
  const handleSelectBest = useCallback(
    async (model: ModelProvider) => {
      setSelectedModel(model);
      const bestContent = currentResponses[model]?.content;
      if (!bestContent) return;

      // Save the current round
      const round: BraidRound = {
        roundNumber: rounds.length + 1,
        prompt: rounds.length === 0 ? originalPrompt : `Braid improvement from ${model}`,
        responses: Object.values(currentResponses),
        selectedModel: model,
        timestamp: Date.now(),
      };
      const newRounds = [...rounds, round];
      setRounds(newRounds);

      // Now send to other models for improvement
      setPhase("responding");
      setActiveRound(newRounds.length);

      const otherModels = activeModels.filter((m) => m.id !== model);
      const initResponses: Record<string, ModelResponse> = {
        [model]: { model, content: bestContent, loading: false },
      };
      for (const m of otherModels) {
        initResponses[m.id] = { model: m.id, content: "", loading: true };
      }
      setCurrentResponses(initResponses as Record<ModelProvider, ModelResponse>);

      const sourceModelName =
        MODEL_CONFIGS.find((c) => c.id === model)?.name || model;
      const braidPrompt = buildBraidPrompt(
        originalPrompt,
        bestContent,
        sourceModelName
      );

      const promises = otherModels.map(async (m) => {
        try {
          const content = await callModel(m.id, braidPrompt);
          setCurrentResponses((prev) => ({
            ...prev,
            [m.id]: { model: m.id, content, loading: false },
          }));
        } catch (err) {
          setCurrentResponses((prev) => ({
            ...prev,
            [m.id]: {
              model: m.id,
              content: "",
              loading: false,
              error: err instanceof Error ? err.message : "Unknown error",
            },
          }));
        }
      });

      await Promise.all(promises);
      setPhase("selecting");
      setSelectedModel(null);
    },
    [currentResponses, rounds, originalPrompt, activeModels, callModel]
  );

  // Handle dirty braid (user edits content)
  const handleEdit = useCallback(
    (model: ModelProvider, content: string) => {
      setCurrentResponses((prev) => ({
        ...prev,
        [model]: { ...prev[model], content },
      }));
    },
    []
  );

  // Step 3: Rate current best with all models
  const handleRate = useCallback(async () => {
    if (!selectedModel) return;
    const draft = currentResponses[selectedModel]?.content;
    if (!draft) return;

    setPhase("rating");

    const updatedResponses = { ...currentResponses };

    const promises = activeModels.map(async (m) => {
      try {
        const { score, explanation } = await rateWithModel(
          m.id,
          originalPrompt,
          draft
        );
        updatedResponses[m.id] = {
          ...updatedResponses[m.id],
          rating: score,
          ratingExplanation: explanation,
        };
        setCurrentResponses((prev) => ({
          ...prev,
          [m.id]: {
            ...prev[m.id],
            rating: score,
            ratingExplanation: explanation,
          },
        }));
      } catch (err) {
        updatedResponses[m.id] = {
          ...updatedResponses[m.id],
          ratingExplanation:
            err instanceof Error ? err.message : "Rating failed",
        };
        setCurrentResponses((prev) => ({
          ...prev,
          [m.id]: {
            ...prev[m.id],
            ratingExplanation:
              err instanceof Error ? err.message : "Rating failed",
          },
        }));
      }
    });

    await Promise.all(promises);

    // Check convergence
    const ratings = activeModels
      .map((m) => updatedResponses[m.id]?.rating)
      .filter((r): r is number => r !== undefined);

    if (
      ratings.length === activeModels.length &&
      ratings.every((r) => r >= convergenceThreshold)
    ) {
      setPhase("converged");
    } else {
      setPhase("selecting");
    }
  }, [
    selectedModel,
    currentResponses,
    activeModels,
    originalPrompt,
    rateWithModel,
    convergenceThreshold,
  ]);

  // Reset session
  const handleReset = () => {
    setRounds([]);
    setCurrentResponses({} as Record<ModelProvider, ModelResponse>);
    setSelectedModel(null);
    setPhase("input");
    setOriginalPrompt("");
    setActiveRound(0);
    promptRef.current?.focus();
  };

  // Export session
  const handleExport = () => {
    const data = {
      originalPrompt,
      rounds,
      finalResponses: currentResponses,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `braid-session-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const hasAnyKey = apiKeys.claude || apiKeys.openai || apiKeys.gemini;
  const enabledCount = activeModels.length;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-[var(--border)] px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <Sparkles size={18} className="text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">
                AI Braiding Toolkit
              </h1>
              <p className="text-xs text-[var(--text-muted)]">
                Iteratively improve outputs across models
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {rounds.length > 0 && (
              <>
                <button
                  onClick={handleExport}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-[var(--border)] text-[var(--text-secondary)] hover:bg-white/5"
                >
                  <Download size={14} />
                  Export
                </button>
                <button
                  onClick={handleReset}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-[var(--border)] text-[var(--text-secondary)] hover:bg-white/5"
                >
                  <RotateCcw size={14} />
                  New Session
                </button>
              </>
            )}
            <button
              onClick={() => setSettingsOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-[var(--border)] text-[var(--text-secondary)] hover:bg-white/5"
            >
              <Settings size={14} />
              Settings
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-6">
        {/* No API keys warning */}
        {!hasAnyKey && phase === "input" && (
          <div className="mb-6 p-4 rounded-xl border border-amber-500/30 bg-amber-500/5">
            <p className="text-sm text-amber-400">
              <strong>Setup required:</strong> Add your API keys in{" "}
              <button
                onClick={() => setSettingsOpen(true)}
                className="underline hover:text-amber-300"
              >
                Settings
              </button>{" "}
              to get started. You need at least 2 models for braiding.
            </p>
          </div>
        )}

        {/* Round timeline */}
        {rounds.length > 0 && (
          <RoundTimeline
            rounds={rounds}
            activeRound={activeRound}
            onSelectRound={setActiveRound}
          />
        )}

        {/* Convergence banner */}
        {phase === "converged" && (
          <div className="mb-6 p-5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 flex items-center gap-4">
            <Trophy size={28} className="text-emerald-400 shrink-0" />
            <div>
              <p className="font-semibold text-emerald-400">
                Convergence Achieved!
              </p>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                All models rated the draft at {convergenceThreshold}+ out of
                100. The braiding process is complete.
              </p>
            </div>
          </div>
        )}

        {/* Prompt input */}
        {phase === "input" && (
          <div className="mb-6">
            <div
              className="rounded-xl border border-[var(--border)] overflow-hidden"
              style={{ background: "var(--bg-card)" }}
            >
              <textarea
                ref={promptRef}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Enter your prompt here. This will be sent to all enabled models simultaneously..."
                className="w-full bg-transparent px-5 py-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-none focus:outline-none"
                rows={4}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    handleSendPrompt();
                  }
                }}
              />
              <div className="flex items-center justify-between px-5 py-3 border-t border-[var(--border)]">
                <div className="flex items-center gap-2">
                  {activeModels.map((m) => (
                    <span
                      key={m.id}
                      className="px-2 py-0.5 rounded text-[10px] font-medium text-white"
                      style={{ background: m.color }}
                    >
                      {m.name}
                    </span>
                  ))}
                  <span className="text-xs text-[var(--text-muted)]">
                    {enabledCount} model{enabledCount !== 1 ? "s" : ""} enabled
                  </span>
                </div>
                <button
                  onClick={handleSendPrompt}
                  disabled={!prompt.trim() || enabledCount < 2}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <Send size={14} />
                  Send to All
                </button>
              </div>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-2">
              Press Ctrl+Enter to send. At least 2 models required for braiding.
            </p>
          </div>
        )}

        {/* Status bar for non-input phases */}
        {phase !== "input" && (
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
              <span className="font-medium">Round {rounds.length + (phase === "selecting" || phase === "responding" || phase === "rating" ? 1 : 0)}</span>
              <ChevronRight size={14} />
              <span>
                {phase === "responding" && "Models are generating responses..."}
                {phase === "selecting" &&
                  "Select the best response, then braid or rate"}
                {phase === "rating" && "Models are rating the draft..."}
                {phase === "converged" && "Braiding complete!"}
              </span>
            </div>
            {phase === "selecting" && selectedModel && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleRate}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10 transition"
                >
                  <Sparkles size={14} />
                  Rate Draft
                </button>
                <button
                  onClick={() => handleSelectBest(selectedModel)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 transition"
                >
                  <ArrowRight size={14} />
                  Braid (send to others)
                </button>
              </div>
            )}
          </div>
        )}

        {/* Model response cards */}
        {phase !== "input" && (
          <div
            className={`grid gap-4 ${
              activeModels.length === 2
                ? "grid-cols-1 md:grid-cols-2"
                : "grid-cols-1 md:grid-cols-3"
            }`}
          >
            {activeModels.map((m) => (
              <ModelCard
                key={m.id}
                config={m}
                response={currentResponses[m.id] || null}
                isSelected={selectedModel === m.id}
                onSelect={() => setSelectedModel(m.id)}
                onEdit={(content) => handleEdit(m.id, content)}
                showSelectButton={phase === "selecting" || phase === "converged"}
                showRating={phase === "rating" || phase === "converged"}
              />
            ))}
          </div>
        )}

        {/* Original prompt reminder */}
        {phase !== "input" && originalPrompt && (
          <div className="mt-6 p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]">
            <p className="text-xs text-[var(--text-muted)] mb-1">
              Original prompt
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              {originalPrompt}
            </p>
          </div>
        )}
      </main>

      {/* Settings Modal */}
      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        apiKeys={apiKeys}
        onApiKeysChange={setApiKeys}
        enabledModels={enabledModels}
        onToggleModel={(model) =>
          setEnabledModels((prev) => ({ ...prev, [model]: !prev[model] }))
        }
        convergenceThreshold={convergenceThreshold}
        onThresholdChange={setConvergenceThreshold}
      />
    </div>
  );
}
