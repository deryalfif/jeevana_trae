import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { buildActivitySnapshot, mapActivityRow } from "./activities";

describe("buildActivitySnapshot", () => {
  it("menghitung ringkasan aktivitas", () => {
    const snapshot = buildActivitySnapshot(
      [
        {
          id: "act-1",
          title: "Lari pagi",
          category: "olahraga",
          note: "Lari 5K di taman",
          duration_minutes: 45,
          distance_km: 5.2,
          source: "ai",
          happened_at: new Date().toISOString(),
          metadata: null,
        },
        {
          id: "act-2",
          title: "Rapat tim",
          category: "kerja",
          note: null,
          duration_minutes: 60,
          distance_km: null,
          source: "ai",
          happened_at: new Date().toISOString(),
          metadata: null,
        },
      ],
      {},
    );

    expect(snapshot.totalActivities).toBe(2);
    expect(snapshot.thisWeekCount).toBe(2);
    expect(snapshot.averageDurationMinutes).toBe(53);
    expect(snapshot.totalDistanceKm).toBe(5.2);
    expect(snapshot.topCategories[0]?.category).toBe("olahraga");
    expect(snapshot.availableCategories).toEqual(["kerja", "olahraga"]);
    expect(snapshot.recentActivities[0]?.title).toBe("Lari pagi");
    expect(snapshot.recentActivities[0]?.distanceKm).toBe(5.2);
  });

  it("filter query bekerja", () => {
    const snapshot = buildActivitySnapshot(
      [
        {
          id: "act-1",
          title: "Lari pagi",
          category: "olahraga",
          note: null,
          duration_minutes: 45,
          distance_km: null,
          source: "ai",
          happened_at: new Date().toISOString(),
          metadata: null,
        },
        {
          id: "act-2",
          title: "Rapat tim",
          category: "kerja",
          note: null,
          duration_minutes: 60,
          distance_km: null,
          source: "ai",
          happened_at: new Date().toISOString(),
          metadata: null,
        },
      ],
      { query: "rapat" },
    );

    expect(snapshot.filteredTotal).toBe(1);
    expect(snapshot.recentActivities[0]?.title).toBe("Rapat tim");
  });
});

describe("mapActivityRow", () => {
  it("memetakan baris dengan benar", () => {
    const item = mapActivityRow({
      id: "act-1",
      title: "Lari pagi",
      category: "olahraga",
      note: "Lari 5K",
      duration_minutes: 45,
      distance_km: 5.2,
      source: "ai",
      happened_at: "2026-07-04T08:00:00.000Z",
      metadata: null,
    });

    expect(item.id).toBe("act-1");
    expect(item.title).toBe("Lari pagi");
    expect(item.category).toBe("olahraga");
    expect(item.durationMinutes).toBe(45);
    expect(item.distanceKm).toBe(5.2);
  });
});
