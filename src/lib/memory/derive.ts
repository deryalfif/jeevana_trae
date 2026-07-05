import { formatDateTime, formatRupiah, type ExtractedRecord } from "@/lib/ai/extract";

export type MemoryDraft = {
  title: string;
  content: string;
  kind: string;
  source: "ai";
  isPinned: boolean;
  relevanceScore: number;
};

export function deriveMemoriesFromRecord(
  record: ExtractedRecord,
  rawInput: string,
): MemoryDraft[] {
  if (record.intent === "expense" || record.intent === "income") {
    return [
      {
        title: `${record.intent === "income" ? "Pemasukan" : "Pengeluaran"}: ${record.finance?.description ?? record.title}`,
        content: `${record.summary} Nilai ${formatRupiah(record.finance?.amount ?? 0)} pada kategori ${record.finance?.category ?? "general"}. Input asli: ${rawInput}`,
        kind: "finance",
        source: "ai",
        isPinned: false,
        relevanceScore: record.intent === "income" ? 0.7 : 0.66,
      },
    ];
  }

  if (record.intent === "activity") {
    const duration =
      typeof record.activity?.durationMinutes === "number"
        ? ` Durasi ${record.activity.durationMinutes} menit.`
        : "";
    const distance =
      typeof record.activity?.distanceKm === "number"
        ? ` Jarak ${record.activity.distanceKm} km.`
        : "";

    return [
      {
        title: `Aktivitas: ${record.title}`,
        content: `${record.summary}${duration}${distance} Catatan: ${record.activity?.note ?? rawInput}`,
        kind: "activity",
        source: "ai",
        isPinned: false,
        relevanceScore: 0.62,
      },
    ];
  }

  if (record.intent === "reminder") {
    return [
      {
        title: `Komitmen: ${record.reminder?.title ?? record.title}`,
        content: `Pengguna meminta pengingat untuk ${record.reminder?.title ?? record.title} pada ${formatDateTime(record.reminder?.dueAtIso ?? record.happenedAtIso)}.`,
        kind: "reminder",
        source: "ai",
        isPinned: false,
        relevanceScore: 0.74,
      },
    ];
  }

  return [];
}
