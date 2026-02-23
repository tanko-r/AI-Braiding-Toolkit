"use client";

import { Check, ChevronRight } from "lucide-react";
import type { BraidRound } from "@/lib/types";
import { MODEL_CONFIGS } from "@/lib/types";

interface RoundTimelineProps {
  rounds: BraidRound[];
  activeRound: number;
  onSelectRound: (index: number) => void;
}

export default function RoundTimeline({
  rounds,
  activeRound,
  onSelectRound,
}: RoundTimelineProps) {
  return (
    <div className="mb-6 flex items-center gap-1 overflow-x-auto pb-2">
      {rounds.map((round, i) => {
        const selectedConfig = MODEL_CONFIGS.find(
          (m) => m.id === round.selectedModel
        );
        return (
          <div key={i} className="flex items-center gap-1">
            <button
              onClick={() => onSelectRound(i)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap ${
                activeRound === i
                  ? "bg-indigo-600/20 text-indigo-400 border border-indigo-500/30"
                  : "bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border)] hover:text-[var(--text-secondary)]"
              }`}
            >
              <Check size={12} className="text-emerald-400" />
              R{round.roundNumber}
              {selectedConfig && (
                <span
                  className="w-4 h-4 rounded flex items-center justify-center text-[8px] font-bold text-white"
                  style={{ background: selectedConfig.color }}
                >
                  {selectedConfig.icon}
                </span>
              )}
            </button>
            {i < rounds.length - 1 && (
              <ChevronRight size={12} className="text-[var(--text-muted)]" />
            )}
          </div>
        );
      })}
      <div className="flex items-center gap-1">
        <ChevronRight size={12} className="text-[var(--text-muted)]" />
        <span className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600/10 text-indigo-400 border border-indigo-500/20">
          Current
        </span>
      </div>
    </div>
  );
}
