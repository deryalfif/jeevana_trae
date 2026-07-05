import { describe, expect, it } from "vitest";
import { formatMemoryContextForPrompt, retrieveRelevantMemories } from "./retrieve";

describe("retrieveRelevantMemories", () => {
  it("memprioritaskan memori yang cocok kata dan jenis intent", () => {
    const result = retrieveRelevantMemories(
      [
        {
          id: "mem-1",
          title: "Komitmen: Bayar listrik",
          content: "Pengguna biasa membayar listrik tiap tanggal 10 pagi.",
          kind: "reminder",
          source: "ai",
          is_pinned: true,
          relevance_score: 0.8,
          created_at: "2026-06-20T10:00:00.000Z",
          updated_at: new Date().toISOString(),
        },
        {
          id: "mem-2",
          title: "Aktivitas: Jogging",
          content: "Jogging 5 km di akhir pekan.",
          kind: "activity",
          source: "ai",
          is_pinned: false,
          relevance_score: 0.4,
          created_at: "2026-06-20T10:00:00.000Z",
          updated_at: "2026-06-20T10:00:00.000Z",
        },
      ],
      "Ingatkan saya bayar listrik tanggal 10 jam 9 pagi",
    );

    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe("mem-1");
    expect(result[0]?.matchedTerms).toEqual(
      expect.arrayContaining(["reminder", "pay", "electricity", "tanggal", "morning"]),
    );
  });

  it("membentuk konteks prompt yang ringkas dari memori terpilih", () => {
    const prompt = formatMemoryContextForPrompt([
      {
        id: "mem-1",
        title: "Komitmen: Bayar listrik",
        content: "Pengguna biasa membayar listrik tiap tanggal 10 pagi.",
        kind: "reminder",
        source: "ai",
        isPinned: true,
        relevanceScore: 0.8,
        score: 12,
        tfidfBoost: 2.1,
        matchedTerms: ["bayar", "listrik"],
        reason: "kata cocok: bayar, listrik | jenis memori sesuai intent chat",
        updatedAt: "2026-06-27T10:00:00.000Z",
      },
    ]);

    expect(prompt).toContain("[reminder] Komitmen: Bayar listrik");
    expect(prompt).toContain("Alasan relevan");
  });

  it("menormalkan padanan istilah agar retrieval lebih stabil", () => {
    const result = retrieveRelevantMemories(
      [
        {
          id: "mem-3",
          title: "Pengingat tagihan listrik",
          content: "Tagihan bulanan rumah dibayar setiap awal bulan.",
          kind: "reminder",
          source: "ai",
          is_pinned: false,
          relevance_score: 0.6,
          created_at: "2026-06-20T10:00:00.000Z",
          updated_at: new Date().toISOString(),
        },
      ],
      "Ingatkan saya bayar listrik",
    );

    expect(result).toHaveLength(1);
    expect(result[0]?.matchedTerms).toEqual(
      expect.arrayContaining(["reminder", "pay", "electricity"]),
    );
  });

  it("mengangkat memori berdasarkan frasa dan angka penting", () => {
    const result = retrieveRelevantMemories(
      [
        {
          id: "mem-4",
          title: "Komitmen: Bayar listrik tanggal 10 pagi",
          content: "Pembayaran listrik rutin dilakukan tanggal 10 jam 9 pagi.",
          kind: "reminder",
          source: "manual",
          is_pinned: false,
          relevance_score: 0.9,
          created_at: "2026-06-20T10:00:00.000Z",
          updated_at: new Date().toISOString(),
        },
      ],
      "Besok pagi ingatkan aku bayar listrik tanggal 10",
    );

    expect(result).toHaveLength(1);
    expect(result[0]?.reason).toContain("frasa cocok");
    expect(result[0]?.reason).toContain("angka cocok");
  });

  it("menangkap sinonim finansial seperti gajian ke memori income", () => {
    const result = retrieveRelevantMemories(
      [
        {
          id: "mem-5",
          title: "Pemasukan: Gaji bulanan",
          content: "Gaji biasanya masuk setiap tanggal 25.",
          kind: "finance",
          source: "ai",
          is_pinned: false,
          relevance_score: 0.7,
          created_at: "2026-06-20T10:00:00.000Z",
          updated_at: new Date().toISOString(),
        },
      ],
      "Gajian biasanya masuk tanggal 25",
    );

    expect(result).toHaveLength(1);
    expect(result[0]?.matchedTerms).toEqual(
      expect.arrayContaining(["salary", "income"]),
    );
    expect(result[0]?.reason).toContain("angka cocok");
  });
});
