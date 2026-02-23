"use client";

import { X, Key } from "lucide-react";
import type { ModelProvider } from "@/lib/types";

interface ApiKeys {
  claude: string;
  openai: string;
  gemini: string;
}

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
  apiKeys: ApiKeys;
  onApiKeysChange: (keys: ApiKeys) => void;
  enabledModels: Record<ModelProvider, boolean>;
  onToggleModel: (model: ModelProvider) => void;
  convergenceThreshold: number;
  onThresholdChange: (v: number) => void;
}

const modelInfo: { id: ModelProvider; name: string; placeholder: string; color: string }[] = [
  { id: "claude", name: "Claude (Anthropic)", placeholder: "sk-ant-...", color: "#d97706" },
  { id: "openai", name: "ChatGPT (OpenAI)", placeholder: "sk-...", color: "#10b981" },
  { id: "gemini", name: "Gemini (Google)", placeholder: "AI...", color: "#6366f1" },
];

export default function SettingsPanel({
  open,
  onClose,
  apiKeys,
  onApiKeysChange,
  enabledModels,
  onToggleModel,
  convergenceThreshold,
  onThresholdChange,
}: SettingsPanelProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div
        className="w-full max-w-lg rounded-2xl border border-[var(--border)] p-6"
        style={{ background: "var(--bg-secondary)" }}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold">Settings</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-[var(--text-muted)]"
          >
            <X size={18} />
          </button>
        </div>

        {/* API Keys */}
        <div className="space-y-4 mb-6">
          <h3 className="text-sm font-medium text-[var(--text-secondary)] flex items-center gap-2">
            <Key size={14} /> API Keys
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Keys are stored in your browser only and sent directly to each provider.
          </p>
          {modelInfo.map((m) => (
            <div key={m.id} className="flex items-center gap-3">
              <label className="flex items-center gap-2 min-w-0">
                <input
                  type="checkbox"
                  checked={enabledModels[m.id]}
                  onChange={() => onToggleModel(m.id)}
                  className="accent-indigo-500"
                />
                <span
                  className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                  style={{ background: m.color }}
                >
                  {m.id[0].toUpperCase()}
                </span>
                <span className="text-sm whitespace-nowrap">{m.name}</span>
              </label>
              <input
                type="password"
                placeholder={m.placeholder}
                value={apiKeys[m.id]}
                onChange={(e) =>
                  onApiKeysChange({ ...apiKeys, [m.id]: e.target.value })
                }
                className="flex-1 min-w-0 px-3 py-1.5 text-sm rounded-lg bg-black/30 border border-[var(--border)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-active)]"
              />
            </div>
          ))}
        </div>

        {/* Convergence threshold */}
        <div className="mb-6">
          <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-2">
            Convergence Threshold
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-3">
            Braiding is complete when all models rate the draft at or above this score.
          </p>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={80}
              max={100}
              value={convergenceThreshold}
              onChange={(e) => onThresholdChange(Number(e.target.value))}
              className="flex-1 accent-indigo-500"
            />
            <span className="text-sm font-mono font-bold text-indigo-400 w-8">
              {convergenceThreshold}
            </span>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-500 transition"
        >
          Done
        </button>
      </div>
    </div>
  );
}
