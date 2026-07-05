import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/safety/server-only", () => ({}));

import { buildRemindersSnapshot } from "./reminders";

describe("buildRemindersSnapshot", () => {
  it("merangkum reminder aktif, overdue, dan completed", () => {
    const now = new Date("2026-07-04T10:00:00.000Z");

    const snapshot = buildRemindersSnapshot(
      [
        {
          id: "rem-1",
          title: "Bayar listrik",
          details: "Tagihan bulanan rumah",
          due_at: "2026-07-04T14:00:00.000Z",
          recurrence_rule: null,
          status: "pending",
          source: "ai",
          last_dispatched_at: null,
          completed_at: null,
          created_at: "2026-07-03T10:00:00.000Z",
          updated_at: "2026-07-03T10:00:00.000Z",
        },
        {
          id: "rem-2",
          title: "Meeting produk",
          details: "Weekly sync",
          due_at: "2026-07-03T09:00:00.000Z",
          recurrence_rule: null,
          status: "scheduled",
          source: "manual",
          last_dispatched_at: null,
          completed_at: null,
          created_at: "2026-07-02T10:00:00.000Z",
          updated_at: "2026-07-02T10:00:00.000Z",
        },
        {
          id: "rem-3",
          title: "Review sprint",
          details: null,
          due_at: "2026-07-02T08:00:00.000Z",
          recurrence_rule: null,
          status: "completed",
          source: "ai",
          last_dispatched_at: null,
          completed_at: "2026-07-02T07:30:00.000Z",
          created_at: "2026-07-01T10:00:00.000Z",
          updated_at: "2026-07-02T07:30:00.000Z",
        },
      ],
      {},
      now,
    );

    expect(snapshot.totalReminders).toBe(3);
    expect(snapshot.activeReminders).toBe(2);
    expect(snapshot.overdueReminders).toBe(1);
    expect(snapshot.dueTodayReminders).toBe(1);
    expect(snapshot.completedReminders).toBe(1);
    expect(snapshot.upcomingReminders[0]?.title).toBe("Bayar listrik");
  });

  it("menerapkan filter query, status, dan timing", () => {
    const now = new Date("2026-07-04T10:00:00.000Z");

    const snapshot = buildRemindersSnapshot(
      [
        {
          id: "rem-1",
          title: "Bayar listrik",
          details: "Tagihan bulanan rumah",
          due_at: "2026-07-04T14:00:00.000Z",
          recurrence_rule: null,
          status: "pending",
          source: "ai",
          last_dispatched_at: null,
          completed_at: null,
          created_at: "2026-07-03T10:00:00.000Z",
          updated_at: "2026-07-03T10:00:00.000Z",
        },
        {
          id: "rem-2",
          title: "Olahraga pagi",
          details: "Jogging 30 menit",
          due_at: "2026-07-03T07:00:00.000Z",
          recurrence_rule: null,
          status: "pending",
          source: "manual",
          last_dispatched_at: null,
          completed_at: null,
          created_at: "2026-07-01T10:00:00.000Z",
          updated_at: "2026-07-01T10:00:00.000Z",
        },
      ],
      {
        query: "listrik",
        status: "pending",
        timing: "today",
      },
      now,
    );

    expect(snapshot.filteredTotal).toBe(1);
    expect(snapshot.recentReminders).toHaveLength(1);
    expect(snapshot.recentReminders[0]?.title).toBe("Bayar listrik");
    expect(snapshot.appliedFilters.query).toBe("listrik");
    expect(snapshot.appliedFilters.status).toBe("pending");
    expect(snapshot.appliedFilters.timing).toBe("today");
  });
});
