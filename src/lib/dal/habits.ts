import "@/lib/safety/server-only";
import { hasSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCompletedOnboarding } from "./auth";

type HabitRow = {
  id: string;
  title: string;
  description: string | null;
  cadence: string;
  target_count: number;
  status: string;
  archived_at: string | null;
  created_at: string;
};

type HabitEntryRow = {
  id: string;
  habit_id: string;
  completed_at: string;
  source: string;
  note: string | null;
};

export type HabitItem = {
  id: string;
  title: string;
  description: string;
  cadence: string;
  targetCount: number;
  status: string;
  archivedAt: string | null;
  createdAt: string;
  currentStreak: number;
  longestStreak: number;
  completionToday: number;
  completionThisWeek: number;
  completionThisMonth: number;
  totalCompletions: number;
  lastCompletedAt: string | null;
};

export type HabitSnapshot = {
  totalHabits: number;
  activeHabits: number;
  archivedHabits: number;
  completedToday: number;
  totalCompletionsThisWeek: number;
  totalCompletionsThisMonth: number;
  habits: HabitItem[];
};

export async function getHabitsSnapshot(): Promise<HabitSnapshot> {
  if (!hasSupabaseConfigured()) {
    return emptyHabitSnapshot();
  }

  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const [habitsResult, entriesResult] = await Promise.all([
    supabase
      .from("habits")
      .select("id, title, description, cadence, target_count, status, archived_at, created_at")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("habit_entries")
      .select("id, habit_id, completed_at, source, note")
      .eq("user_id", session.user.id)
      .order("completed_at", { ascending: false }),
  ]);

  const habitRows = (habitsResult.data ?? []) as HabitRow[];
  const entryRows = (entriesResult.data ?? []) as HabitEntryRow[];

  return buildHabitSnapshot(habitRows, entryRows);
}

export function buildHabitSnapshot(
  habitRows: HabitRow[],
  entryRows: HabitEntryRow[],
  now = new Date(),
): HabitSnapshot {
  const habits = habitRows.map((habit) => {
    const habitEntries = entryRows.filter((entry) => entry.habit_id === habit.id);
    return buildHabitItem(habit, habitEntries, now);
  });

  const activeHabits = habits.filter((h) => h.status === "active");
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - 7);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const completedToday = activeHabits.filter((h) => h.completionToday > 0).length;
  const totalCompletionsThisWeek = entryRows.filter(
    (e) => new Date(e.completed_at) >= weekStart,
  ).length;
  const totalCompletionsThisMonth = entryRows.filter(
    (e) => new Date(e.completed_at) >= monthStart,
  ).length;

  return {
    totalHabits: habits.length,
    activeHabits: activeHabits.length,
    archivedHabits: habits.filter((h) => h.status === "archived").length,
    completedToday,
    totalCompletionsThisWeek,
    totalCompletionsThisMonth,
    habits,
  };
}

function buildHabitItem(
  habit: HabitRow,
  entries: HabitEntryRow[],
  now: Date,
): HabitItem {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - 7);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const sortedEntries = [...entries].sort(
    (a, b) => new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime(),
  );

  const completionToday = entries.filter(
    (e) => new Date(e.completed_at) >= todayStart,
  ).length;
  const completionThisWeek = entries.filter(
    (e) => new Date(e.completed_at) >= weekStart,
  ).length;
  const completionThisMonth = entries.filter(
    (e) => new Date(e.completed_at) >= monthStart,
  ).length;

  const streaks = calculateStreaks(sortedEntries);

  return {
    id: habit.id,
    title: habit.title,
    description: habit.description ?? "",
    cadence: habit.cadence,
    targetCount: habit.target_count,
    status: habit.status,
    archivedAt: habit.archived_at,
    createdAt: habit.created_at,
    currentStreak: streaks.current,
    longestStreak: streaks.longest,
    completionToday,
    completionThisWeek,
    completionThisMonth,
    totalCompletions: entries.length,
    lastCompletedAt: sortedEntries[0]?.completed_at ?? null,
  };
}

function calculateStreaks(
  sortedEntries: HabitEntryRow[],
): { current: number; longest: number } {
  if (sortedEntries.length === 0) {
    return { current: 0, longest: 0 };
  }

  const dayMs = 24 * 60 * 60 * 1000;

  const uniqueDays = new Set<string>();
  for (const entry of sortedEntries) {
    const date = new Date(entry.completed_at);
    uniqueDays.add(`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`);
  }

  const sortedDays = [...uniqueDays]
    .map((key) => {
      const [y, m, d] = key.split("-").map(Number);
      return new Date(y, m, d);
    })
    .sort((a, b) => b.getTime() - a.getTime());

  let current = 0;
  let longest = 0;
  let streak = 0;
  let previousDay: Date | null = null;

  for (const day of sortedDays) {
    if (previousDay == null) {
      streak = 1;
    } else {
      const diff = Math.round((previousDay.getTime() - day.getTime()) / dayMs);
      if (diff === 1) {
        streak++;
      } else {
        longest = Math.max(longest, streak);
        streak = 1;
      }
    }

    previousDay = day;
  }

  longest = Math.max(longest, streak);
  current = streak;

  return { current, longest };
}

function emptyHabitSnapshot(): HabitSnapshot {
  return {
    totalHabits: 0,
    activeHabits: 0,
    archivedHabits: 0,
    completedToday: 0,
    totalCompletionsThisWeek: 0,
    totalCompletionsThisMonth: 0,
    habits: [],
  };
}

export async function createHabit(params: {
  title: string;
  description?: string;
  cadence?: string;
  targetCount?: number;
}) {
  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("habits").insert({
    user_id: session.user.id,
    title: params.title,
    description: params.description ?? null,
    cadence: params.cadence ?? "daily",
    target_count: params.targetCount ?? 1,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function completeHabit(params: {
  habitId: string;
  note?: string;
}) {
  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("habit_entries").insert({
    user_id: session.user.id,
    habit_id: params.habitId,
    source: "manual",
    note: params.note ?? null,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function archiveHabit(habitId: string) {
  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("habits")
    .update({
      status: "archived",
      archived_at: new Date().toISOString(),
    })
    .eq("id", habitId)
    .eq("user_id", session.user.id);

  if (error) {
    throw new Error(error.message);
  }
}

export async function restoreHabit(habitId: string) {
  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("habits")
    .update({
      status: "active",
      archived_at: null,
    })
    .eq("id", habitId)
    .eq("user_id", session.user.id);

  if (error) {
    throw new Error(error.message);
  }
}

export async function updateHabit(params: {
  habitId: string;
  title: string;
  description: string;
  cadence: string;
  targetCount: number;
}) {
  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("habits")
    .update({
      title: params.title,
      description: params.description,
      cadence: params.cadence,
      target_count: params.targetCount,
    })
    .eq("id", params.habitId)
    .eq("user_id", session.user.id);

  if (error) {
    throw new Error(error.message);
  }
}
