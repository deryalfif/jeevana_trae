import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { buildLifeLogsSnapshot, applyLifeLogFilters } from "./life-logs";
import type { LifeLogEntry } from "./life-logs";

const sampleEntries: LifeLogEntry[] = [
  {
    id: "act-1",
    kind: "activity",
    title: "Jogging pagi",
    subtitle: "Olahraga",
    occurredAt: "2026-07-05T07:00:00.000Z",
    source: "manual",
  },
  {
    id: "fin-1",
    kind: "finance",
    title: "Belanja mingguan",
    subtitle: "Pengeluaran · Makanan",
    occurredAt: "2026-07-05T10:00:00.000Z",
    source: "ai",
  },
  {
    id: "hab-1",
    kind: "habit",
    title: "Membaca buku",
    subtitle: "Habit selesai",
    occurredAt: "2026-07-04T20:00:00.000Z",
    source: "manual",
  },
  {
    id: "rem-1",
    kind: "reminder",
    title: "Bayar listrik",
    subtitle: "Jatuh tempo besok",
    occurredAt: "2026-07-03T09:00:00.000Z",
    source: "manual",
  },
  {
    id: "mem-1",
    kind: "memory",
    title: "Konteks onboarding",
    subtitle: "Fokus pada kesehatan dan produktivitas",
    occurredAt: "2026-06-01T00:00:00.000Z",
    source: "manual",
  },
];

describe("buildLifeLogsSnapshot", () => {
  it("menghitung ringkasan domain dan total entries", () => {
    const snapshot = buildLifeLogsSnapshot(sampleEntries, {});

    expect(snapshot.totalEntries).toBe(5);
    expect(snapshot.filteredTotal).toBe(5);

    const activityDomain = snapshot.domainSummary.find(
      (d) => d.kind === "activity",
    );
    expect(activityDomain?.count).toBe(1);

    const financeDomain = snapshot.domainSummary.find(
      (d) => d.kind === "finance",
    );
    expect(financeDomain?.count).toBe(1);

    const memoryDomain = snapshot.domainSummary.find(
      (d) => d.kind === "memory",
    );
    expect(memoryDomain?.count).toBe(1);
  });

  it("mengurutkan entries dari terbaru ke terlama", () => {
    const snapshot = buildLifeLogsSnapshot(sampleEntries, {});

    expect(snapshot.entries[0]?.id).toBe("fin-1");
    expect(snapshot.entries[1]?.id).toBe("act-1");
    expect(snapshot.entries[4]?.id).toBe("mem-1");
  });
});

describe("applyLifeLogFilters", () => {
  const now = new Date("2026-07-05T12:00:00.000Z");

  it("filter berdasarkan kind", () => {
    const filtered = applyLifeLogFilters(
      sampleEntries,
      { kind: "finance" },
      now,
    );

    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.id).toBe("fin-1");
  });

  it("filter berdasarkan query", () => {
    const filtered = applyLifeLogFilters(
      sampleEntries,
      { query: "jogging" },
      now,
    );

    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.id).toBe("act-1");
  });

  it("filter berdasarkan period this-month", () => {
    const filtered = applyLifeLogFilters(
      sampleEntries,
      { period: "this-month" },
      now,
    );

    const julyEntries = filtered.filter(
      (e) => new Date(e.occurredAt).getMonth() === 6,
    );
    expect(filtered.length).toBe(julyEntries.length);
    expect(filtered.length).toBe(4);
  });

  it("mengembalikan semua entries tanpa filter", () => {
    const filtered = applyLifeLogFilters(sampleEntries, {}, now);
    expect(filtered).toHaveLength(5);
  });
});
