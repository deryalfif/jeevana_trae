"use server";

import { revalidatePath } from "next/cache";
import { submitLifeCapture } from "@/lib/dal/life-os";

export type ChatActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  assistantReply?: string;
  memoryInsight?: string | null;
  detectedIntent?: string;
  extractionSource?: "ai" | "heuristic";
  extractionModel?: string;
  relatedMemories?: Array<{
    id: string;
    title: string;
    kind: string;
    reason: string;
  }>;
};

export async function submitChatMessage(
  _previousState: ChatActionState,
  formData: FormData,
): Promise<ChatActionState> {
  const message = String(formData.get("message") ?? "").trim();

  if (!message) {
    return {
      status: "error",
      message: "Tulis pesan terlebih dahulu sebelum mengirim.",
    };
  }

  try {
    const result = await submitLifeCapture(message);

    revalidatePath("/chat");
    revalidatePath("/life-feed");
    revalidatePath("/dashboard");
    revalidatePath("/finance");
    revalidatePath("/memory-center");
    revalidatePath("/reminders");

    return {
      status: "success",
      message: result.summary,
      assistantReply: result.assistantReply,
      memoryInsight: result.memoryInsight,
      detectedIntent: result.detectedIntent,
      extractionSource: result.extractionSource,
      extractionModel: result.extractionModel,
      relatedMemories: result.relatedMemories,
    };
  } catch (error) {
    return {
      status: "error",
      message:
        error instanceof Error ? error.message : "Gagal memproses pesan chat.",
    };
  }
}
