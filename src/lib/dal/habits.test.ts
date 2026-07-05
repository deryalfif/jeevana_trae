import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { buildHabitSnapshot } from "./habits";

describe("buildHabitSnapshot", () => {
  it("menghitung ringkasan habit dengan benar", () => {
    const now = new Date("2026-07-04T12:00:00.000Z");
    const todayStr = now.toISOString();

    const snapshot = buildHabitSnapshot(
      [
        {
          id: "habit-1",
          title: "Olahraga pagi",
          description: "Lari 30 menit",
          cadence: "daily",
          target_count: 1,
          status: "active",
          archived_at: null,
          created_at: "2026-07-01T00:00:00.000Z",
        },
        {
          id: "habit-2",
          title: "Membaca",
          description: null,
          cadence: "daily",
          target_count: 1,
          status: "active",
          archived_at: null,
          created_at: "2026-07-02T00:00:00.000Z",
        },
        {
          id: "habit-3",
          title: "Meditasi",
          description: null,
          cadence: "daily",
          target_count: 1,
          status: "archived",
          archived_at: "2026-07-03T00:00:00.000Z",
          created_at: "2026-06-01T00:00:00.000Z",
        },
      ],
      [
        {
          id: "entry-1",
          habit_id: "habit-1",
          completed_at: todayStr,
          source: "manual",
          note: null,
        },
        {
          id: "entry-2",
          habit_id: "habit-1",
          completed_at: "2026-07-03T08:00:00.000Z",
          source: "manual",
          note: null,
        },
        {
          id: "entry-3",
          habit_id: "habit-2",
          completed_at: "2026-07-02T10:00:00.000Z",
          source: "manual",
          note: null,
        },
      ],
      now,
    );

    expect(snapshot.totalHabits).toBe(3);
    expect(snapshot.activeHabits).toBe(2);
    expect(snapshot.archivedHabits).toBe(1);
    expect(snapshot.completedToday).toBe(1);
    expect(snapshot.totalCompletionsThisWeek).toBe(3);

    const habit1 = snapshot.habits.find((h) => h.id === "habit-1")!;
    expect(habit1.title).toBe("Olahraga pagi");
    expect(habit1.completionToday).toBe(1);
    expect(habit1.totalCompletions).toBe(2);
    expect(habit1.currentStreak).toBe(2);

    const habit3 = snapshot.habits.find((h) => h.id === "habit-3")!;
    expect(habit3.status).toBe("archived");
  });

  it("menangani habit tanpa entries", () => {
    const snapshot = buildHabitSnapshot(
      [
        {
          id: "habit-1",
          title: "Habit baru",
          description: null,
          cadence: "daily",
          target_count: 1,
          status: "active",
          archived_at: null,
          created_at: "2026-07-04T00:00:00.000Z",
        },
      ],
      [],
    );

    expect(snapshot.totalHabits).toBe(1);
    expect(snapshot.activeHabits).toBe(1);
    expect(snapshot.completedToday).toBe(0);
    expect(snapshot.habits[0]?.currentStreak).toBe(0);
    expect(snapshot.habits[0]?.totalCompletions).toBe(0);
  });
});
