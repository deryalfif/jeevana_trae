import { buildAssistantReply, type ExtractedRecord } from "@/lib/ai/extract";
import type { RetrievedMemory } from "@/lib/memory/retrieve";

export type MemoryAwareReply = {
  assistantReply: string;
  memoryInsight: string | null;
};

export function buildMemoryAwareAssistantReply(
  extracted: ExtractedRecord,
  relatedMemories: RetrievedMemory[],
): MemoryAwareReply {
  const baseReply = buildAssistantReply(extracted);

  if (relatedMemories.length === 0) {
    return {
      assistantReply: baseReply,
      memoryInsight: null,
    };
  }

  const primaryMemory = relatedMemories[0];
  const memoryInsight = buildMemoryInsight(extracted, primaryMemory);

  return {
    assistantReply: baseReply,
    memoryInsight,
  };
}

function buildMemoryInsight(
  extracted: ExtractedRecord,
  primaryMemory: RetrievedMemory | undefined,
) {
  if (!primaryMemory) {
    return null;
  }

  const memoryLabel = `"${primaryMemory.title}"`;

  switch (extracted.intent) {
    case "expense":
    case "income":
      return `Saya juga mengaitkan catatan ini dengan konteks finansial sebelumnya seperti ${memoryLabel}, jadi riwayatnya tetap nyambung.`;
    case "activity":
      return `Saya juga melihat aktivitas ini masih berhubungan dengan pola Anda sebelumnya seperti ${memoryLabel}.`;
    case "reminder":
      return `Saya juga memakai konteks komitmen terkait seperti ${memoryLabel} agar reminder ini tidak lepas dari kebiasaan yang sudah tercatat.`;
    default:
      return `Saya juga mempertimbangkan memori terkait seperti ${memoryLabel} untuk membantu memahami konteks pesan ini.`;
  }
}
