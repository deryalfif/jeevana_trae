import "@/lib/safety/server-only";
import { env, hasOpenAIConfigured } from "@/lib/env";

const OPENAI_CHAT_COMPLETIONS_URL = "https://api.openai.com/v1/chat/completions";

type ChatCompletionMessage = {
  role: "system" | "user";
  content: string;
};

type ChatCompletionFunction = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
};

type ChatCompletionRequest = {
  model: string;
  messages: ChatCompletionMessage[];
  functions: ChatCompletionFunction[];
  function_call: {
    name: string;
  };
  temperature: number;
  max_tokens: number;
};

export type OpenAIChatCompletionResponse = {
  choices?: Array<{
    message?: {
      function_call?: {
        arguments?: string;
      };
    };
  }>;
};

export async function createOpenAIChatCompletion(
  payload: ChatCompletionRequest,
): Promise<OpenAIChatCompletionResponse | null> {
  if (!hasOpenAIConfigured()) {
    return null;
  }

  const response = await fetch(OPENAI_CHAT_COMPLETIONS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `OpenAI request gagal (${response.status}): ${errorBody.slice(0, 500)}`,
    );
  }

  return (await response.json()) as OpenAIChatCompletionResponse;
}
