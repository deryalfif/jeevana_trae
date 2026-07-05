import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/safety/server-only", () => ({}));

import { buildMemoryCenterSnapshot } from "./memory-center";

describe("buildMemoryCenterSnapshot", () => {
  it("merangkum pinned, manual, dan kind mix dari memori aktif", () => {
    const snapshot = buildMemoryCenterSnapshot([
      {
        id: "mem-1",
        title: "Konteks onboarding",
        content: "Fokus ke kesehatan dan disiplin.",
        kind: "profile",
        source: "manual",
        is_pinned: true,
        relevance_score: 0.95,
        created_at: "2026-06-27T10:00:00.000Z",
        updated_at: "2026-06-27T10:00:00.000Z",
      },
      {
        id: "mem-2",
        title: "Komitmen: Bayar listrik",
        content: "Pembayaran bulanan tiap tanggal 10.",
        kind: "reminder",
        source: "ai",
        is_pinned: false,
        relevance_score: 0.74,
        created_at: "2026-06-27T11:00:00.000Z",
        updated_at: "2026-06-27T11:00:00.000Z",
      },
    ]);

    expect(snapshot.totalMemories).toBe(2);
    expect(snapshot.pinnedCount).toBe(1);
    expect(snapshot.manualCount).toBe(1);
    expect(snapshot.aiGeneratedCount).toBe(1);
    expect(snapshot.pinnedMemories[0]?.title).toBe("Konteks onboarding");
    expect(snapshot.kinds).toEqual(
      expect.arrayContaining([
        { kind: "profile", count: 1 },
        { kind: "reminder", count: 1 },
      ]),
    );
  });

  it("menerapkan query dan filter pinned pada snapshot", () => {
    const snapshot = buildMemoryCenterSnapshot(
      [
        {
          id: "mem-1",
          title: "Konteks onboarding",
          content: "Fokus ke kesehatan dan disiplin.",
          kind: "profile",
          source: "manual",
          is_pinned: true,
          relevance_score: 0.95,
          created_at: "2026-06-27T10:00:00.000Z",
          updated_at: "2026-06-27T10:00:00.000Z",
        },
        {
          id: "mem-2",
          title: "Komitmen: Bayar listrik",
          content: "Pembayaran bulanan tiap tanggal 10.",
          kind: "reminder",
          source: "ai",
          is_pinned: false,
          relevance_score: 0.74,
          created_at: "2026-06-27T11:00:00.000Z",
          updated_at: "2026-06-27T11:00:00.000Z",
        },
      ],
      {
        query: "listrik",
        pinned: "false",
      },
    );

    expect(snapshot.totalMemories).toBe(2);
    expect(snapshot.filteredTotal).toBe(1);
    expect(snapshot.recentMemories).toHaveLength(1);
    expect(snapshot.recentMemories[0]?.title).toContain("Bayar listrik");
    expect(snapshot.appliedFilters.query).toBe("listrik");
    expect(snapshot.appliedFilters.pinned).toBe("false");
  });
});
