import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { buildCalendarSnapshot } from "./calendar";

describe("buildCalendarSnapshot", () => {
  it("menghitung snapshot kalender dengan benar", () => {
    const snapshot = buildCalendarSnapshot(
      [
        {
          id: "rem-1",
          title: "Bayar listrik",
          details: "Tagihan bulanan",
          due_at: "2026-07-10T09:00:00.000Z",
          status: "pending",
        },
        {
          id: "rem-2",
          title: "Rapat tim",
          details: null,
          due_at: "2026-07-10T14:00:00.000Z",
          status: "scheduled",
        },
      ],
      [
        {
          id: "act-1",
          title: "Lari pagi",
          category: "olahraga",
          happened_at: "2026-07-04T08:00:00.000Z",
        },
      ],
      2026,
      6,
      "2026-07-10",
    );

    expect(snapshot.year).toBe(2026);
    expect(snapshot.month).toBe(6);
    expect(snapshot.monthLabel).toContain("Juli");
    expect(snapshot.daysInMonth).toBe(31);
    expect(snapshot.totalEventsThisMonth).toBe(3);
    expect(snapshot.totalRemindersThisMonth).toBe(2);
    expect(snapshot.totalActivitiesThisMonth).toBe(1);
    expect(snapshot.daysWithEvents).toBe(2);
    expect(snapshot.selectedDay).not.toBeNull();
    expect(snapshot.selectedDay?.date).toBe("2026-07-10");
    expect(snapshot.selectedDay?.reminderCount).toBe(2);
  });

  it("menangani data kosong", () => {
    const snapshot = buildCalendarSnapshot([], [], 2026, 6);

    expect(snapshot.totalEventsThisMonth).toBe(0);
    expect(snapshot.daysWithEvents).toBe(0);
    expect(snapshot.selectedDay).toBeNull();
  });
});
