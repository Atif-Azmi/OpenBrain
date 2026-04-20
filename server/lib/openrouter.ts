export type Engine = "gpt-4o" | "claude-3-5" | "gemini-2-0" | "perplexity";

const ENGINE_MODEL_MAP: Record<Engine, string> = {
  "gpt-4o": "openai/gpt-4o",
  "claude-3-5": "anthropic/claude-3.5-sonnet",
  "gemini-2-0": "google/gemini-2.0-flash-001",
  "perplexity": "perplexity/sonar-pro",
};

const SEARCH_ENGINE_MAP: Record<Engine, string> = {
  "gpt-4o": "perplexity/sonar-pro",
  "claude-3-5": "perplexity/sonar-pro",
  "gemini-2-0": "google/gemini-2.0-flash-001:searchgrounding",
  "perplexity": "perplexity/sonar-pro",
};

export interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

export async function callOpenRouter(
  messages: Message[],
  engine: Engine,
  searchMode: boolean,
  userApiKey?: string | null
): Promise<string> {
  const apiKey = userApiKey || process.env.OPENROUTER_API_KEY || "";

  if (!apiKey) {
    return "No API key configured. Please set the OPENROUTER_API_KEY environment variable.";
  }

  const model = searchMode ? SEARCH_ENGINE_MAP[engine] : ENGINE_MODEL_MAP[engine];

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://openbrain.vercel.app",
      "X-Title": "OpenBrain",
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: 4096,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenRouter API error: ${response.status} - ${error}`);
  }

  const data = await response.json() as any;
  return data.choices?.[0]?.message?.content || "No response received.";
}
