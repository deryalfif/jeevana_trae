import { describe, expect, it } from "vitest";
import { buildMemoryAwareAssistantReply } from "./reply";

describe("buildMemoryAwareAssistantReply", () => {
  it("mengembalikan respons dasar jika tidak ada memori terkait", () => {
    const result = buildMemoryAwareAssistantReply(
      {
        intent: "activity",
        title: "Jogging",
        summary: "Aktivitas jogging berhasil dicatat.",
        happenedAtIso: "2026-07-04T08:00:00.000Z",
        activity: {
          category: "exercise",
          durationMinutes: 30,
        },
        structuredPayload: {},
      },
      [],
    );

    expect(result.memoryInsight).toBeNull();
    expect(result.assistantReply).toContain("Aktivitas jogging sudah saya simpan");
  });

  it("menambahkan insight memori yang natural untuk reminder", () => {
    const result = buildMemoryAwareAssistantReply(
      {
        intent: "reminder",
        title: "Bayar listrik",
        summary: "Reminder dibuat untuk bayar listrik.",
        happenedAtIso: "2026-07-04T08:00:00.000Z",
        reminder: {
          title: "Bayar listrik",
          dueAtIso: "2026-07-10T02:00:00.000Z",
        },
        structuredPayload: {},
      },
      [
        {
          id: "mem-1",
          title: "Komitmen: Bayar listrik bulanan",
          content: "Tagihan dibayar tiap tanggal 10.",
          kind: "reminder",
          source: "manual",
          isPinned: true,
          relevanceScore: 0.9,
          score: 10,
          tfidfBoost: 1.5,
          matchedTerms: ["pay", "electricity"],
          reason: "kata cocok: pay, electricity",
          updatedAt: "2026-07-03T10:00:00.000Z",
        },
      ],
    );

    expect(result.memoryInsight).toContain("Komitmen: Bayar listrik bulanan");
    expect(result.assistantReply).toContain("Siap, saya buat reminder");
  });
});
