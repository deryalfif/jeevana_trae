import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { buildInsightsSnapshot } from "./insights";

describe("buildInsightsSnapshot", () => {
  it("menghitung life balance score dan domain health", () => {
    const now = new Date("2026-07-04T12:00:00.000Z");

    const snapshot = buildInsightsSnapshot(
      [
        { kind: "income", amount: 10000000, category: "gaji", happened_at: "2026-07-01T00:00:00.000Z" },
        { kind: "expense", amount: 3000000, category: "makanan", happened_at: "2026-07-02T00:00:00.000Z" },
      ],
      [
        { id: "act-1", title: "Lari", category: "olahraga", duration_minutes: 30, happened_at: "2026-07-03T08:00:00.000Z" },
        { id: "act-2", title: "Rapat", category: "kerja", duration_minutes: 60, happened_at: "2026-07-04T10:00:00.000Z" },
      ],
      [
        { id: "habit-1", title: "Olahraga", status: "active", cadence: "daily", target_count: 1 },
      ],
      [
        { id: "entry-1", habit_id: "habit-1", completed_at: "2026-07-04T08:00:00.000Z" },
      ],
      [
        { id: "rem-1", title: "Bayar listrik", status: "pending", due_at: "2026-07-10T00:00:00.000Z" },
      ],
      [
        { id: "mem-1", kind: "finance", content: "Gaji bulanan", is_pinned: false, source: "ai", created_at: "2026-07-01T00:00:00.000Z" },
      ],
      now,
    );

    expect(snapshot.lifeBalanceScore.overall).toBeGreaterThan(0);
    expect(snapshot.domainHealth.length).toBe(4);
    expect(snapshot.domainHealth[0]?.domain).toBe("Finance");
    expect(snapshot.insights.length).toBeGreaterThan(0);
    expect(snapshot.summary.totalFinanceThisMonth).toBe(13000000);
    expect(snapshot.summary.activeHabits).toBe(1);
    expect(snapshot.summary.totalMemories).toBe(1);
  });

  it("menangani data kosong", () => {
    const snapshot = buildInsightsSnapshot([], [], [], [], [], []);

    expect(snapshot.lifeBalanceScore.overall).toBeGreaterThan(0);
    expect(snapshot.domainHealth.length).toBe(4);
    expect(snapshot.insights.length).toBeGreaterThan(0);
    expect(snapshot.summary.totalFinanceThisMonth).toBe(0);
  });
});
