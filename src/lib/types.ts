export type ModelProvider = "claude" | "openai" | "gemini";

export interface ModelConfig {
  id: ModelProvider;
  name: string;
  displayName: string;
  color: string;
  icon: string;
  enabled: boolean;
}

export interface ModelResponse {
  model: ModelProvider;
  content: string;
  loading: boolean;
  error?: string;
  rating?: number;
  ratingExplanation?: string;
}

export interface BraidRound {
  roundNumber: number;
  prompt: string;
  responses: ModelResponse[];
  selectedModel?: ModelProvider;
  editedContent?: string;
  timestamp: number;
}

export interface BraidSession {
  id: string;
  title: string;
  rounds: BraidRound[];
  status: "drafting" | "braiding" | "rating" | "converged" | "idle";
  convergenceThreshold: number;
  createdAt: number;
}

export const MODEL_CONFIGS: ModelConfig[] = [
  {
    id: "claude",
    name: "Claude",
    displayName: "Claude (Anthropic)",
    color: "#d97706",
    icon: "C",
    enabled: true,
  },
  {
    id: "openai",
    name: "ChatGPT",
    displayName: "ChatGPT (OpenAI)",
    color: "#10b981",
    icon: "G",
    enabled: true,
  },
  {
    id: "gemini",
    name: "Gemini",
    displayName: "Gemini (Google)",
    color: "#6366f1",
    icon: "G",
    enabled: true,
  },
];
