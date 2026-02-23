"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Check, Copy, Star, Loader2, AlertCircle, Pencil } from "lucide-react";
import type { ModelResponse, ModelConfig } from "@/lib/types";

interface ModelCardProps {
  config: ModelConfig;
  response: ModelResponse | null;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: (content: string) => void;
  showSelectButton: boolean;
  showRating: boolean;
}

export default function ModelCard({
  config,
  response,
  isSelected,
  onSelect,
  onEdit,
  showSelectButton,
  showRating,
}: ModelCardProps) {
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState("");

  const handleCopy = async () => {
    if (!response?.content) return;
    await navigator.clipboard.writeText(response.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleStartEdit = () => {
    setEditContent(response?.content || "");
    setEditing(true);
  };

  const handleSaveEdit = () => {
    onEdit(editContent);
    setEditing(false);
  };

  const scoreClass =
    response?.rating !== undefined
      ? response.rating >= 90
        ? "score-high"
        : response.rating >= 70
        ? "score-mid"
        : "score-low"
      : "";

  return (
    <div
      className={`flex flex-col rounded-xl border transition-all ${
        isSelected
          ? "border-indigo-500 ring-2 ring-indigo-500/30"
          : "border-[var(--border)] hover:border-[var(--border-active)]"
      }`}
      style={{ background: "var(--bg-card)" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white"
            style={{ background: config.color }}
          >
            {config.icon}
          </span>
          <span className="font-semibold text-sm">{config.name}</span>
        </div>
        <div className="flex items-center gap-2">
          {showRating && response?.rating !== undefined && (
            <span
              className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${scoreClass}`}
              style={{
                background:
                  response.rating >= 90
                    ? "rgba(16,185,129,0.15)"
                    : response.rating >= 70
                    ? "rgba(245,158,11,0.15)"
                    : "rgba(244,63,94,0.15)",
                color:
                  response.rating >= 90
                    ? "#10b981"
                    : response.rating >= 70
                    ? "#f59e0b"
                    : "#f43f5e",
              }}
            >
              <Star size={12} />
              {response.rating}/100
            </span>
          )}
          {response?.content && (
            <>
              <button
                onClick={handleStartEdit}
                className="p-1.5 rounded-lg hover:bg-white/10 transition text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                title="Edit (dirty braid)"
              >
                <Pencil size={14} />
              </button>
              <button
                onClick={handleCopy}
                className="p-1.5 rounded-lg hover:bg-white/10 transition text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                title="Copy"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 overflow-y-auto max-h-[500px] min-h-[200px]">
        {response?.loading ? (
          <div className="flex items-center gap-3 text-[var(--text-muted)] braid-loading">
            <Loader2 size={18} className="animate-spin" />
            <span className="text-sm">Generating response...</span>
          </div>
        ) : response?.error ? (
          <div className="flex items-start gap-2 text-[var(--accent-rose)] text-sm">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{response.error}</span>
          </div>
        ) : response?.content ? (
          editing ? (
            <div className="flex flex-col gap-2">
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="w-full h-64 bg-black/30 border border-[var(--border)] rounded-lg p-3 text-sm text-[var(--text-primary)] resize-y focus:outline-none focus:border-[var(--border-active)]"
              />
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setEditing(false)}
                  className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border)] text-[var(--text-secondary)] hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="px-3 py-1.5 text-xs rounded-lg bg-indigo-600 text-white hover:bg-indigo-500"
                >
                  Save &amp; Use as Draft
                </button>
              </div>
            </div>
          ) : (
            <div className="markdown-content text-sm text-[var(--text-primary)] leading-relaxed">
              <ReactMarkdown>{response.content}</ReactMarkdown>
            </div>
          )
        ) : (
          <div className="text-sm text-[var(--text-muted)] italic">
            Waiting for prompt...
          </div>
        )}

        {showRating && response?.ratingExplanation && (
          <div className="mt-3 pt-3 border-t border-[var(--border)] text-xs text-[var(--text-muted)]">
            {response.ratingExplanation}
          </div>
        )}
      </div>

      {/* Select button */}
      {showSelectButton && response?.content && !response.loading && (
        <div className="px-4 pb-3">
          <button
            onClick={onSelect}
            className={`w-full py-2 rounded-lg text-sm font-medium transition ${
              isSelected
                ? "bg-indigo-600 text-white"
                : "border border-[var(--border)] text-[var(--text-secondary)] hover:bg-white/5 hover:text-[var(--text-primary)]"
            }`}
          >
            {isSelected ? "Selected as Best" : "Select as Best"}
          </button>
        </div>
      )}
    </div>
  );
}
