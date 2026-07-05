import "@/lib/safety/server-only";
import { hasSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCompletedOnboarding } from "./auth";

type ReminderStatus = "pending" | "scheduled" | "completed" | "cancelled" | "failed";
type ReminderSource = "ai" | "manual" | "imported" | "system";

type ReminderRow = {
  id: string;
  title: string;
  details: string | null;
  due_at: string;
  recurrence_rule: string | null;
  status: ReminderStatus;
  source: ReminderSource;
  last_dispatched_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ReminderFilters = {
  query?: string;
  status?: ReminderStatus;
  source?: ReminderSource;
  timing?: "all" | "overdue" | "today" | "upcoming";
};

export type ReminderItem = {
  id: string;
  title: string;
  details: string | null;
  dueAt: string;
  recurrenceRule: string | null;
  status: ReminderStatus;
  source: ReminderSource;
  lastDispatchedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type RemindersSnapshot = {
  totalReminders: number;
  activeReminders: number;
  overdueReminders: number;
  dueTodayReminders: number;
  completedReminders: number;
  filteredTotal: number;
  appliedFilters: {
    query: string;
    status: string;
    source: string;
    timing: "all" | "overdue" | "today" | "upcoming";
  };
  statusMix: Array<{
    status: ReminderStatus;
    count: number;
  }>;
  upcomingReminders: ReminderItem[];
  recentCompleted: ReminderItem[];
  recentReminders: ReminderItem[];
};

export async function getRemindersSnapshot(
  filters: ReminderFilters = {},
): Promise<RemindersSnapshot> {
  if (!hasSupabaseConfigured()) {
    return emptyRemindersSnapshot(filters);
  }

  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("reminders")
    .select(
      "id, title, details, due_at, recurrence_rule, status, source, last_dispatched_at, completed_at, created_at, updated_at",
    )
    .eq("user_id", session.user.id)
    .order("due_at", { ascending: true })
    .limit(240);

  return buildRemindersSnapshot((data ?? []) as ReminderRow[], filters);
}

export async function completeReminderById(reminderId: string) {
  const supabase = await createSupabaseServerClient();
  const session = await requireCompletedOnboarding();

  const { error } = await supabase
    .from("reminders")
    .update({
      status: "completed",
      completed_at: new Date().toISOString(),
    })
    .eq("id", reminderId)
    .eq("user_id", session.user.id)
    .in("status", ["pending", "scheduled", "failed"]);

  if (error) {
    throw new Error(error.message);
  }
}

export async function cancelReminderById(reminderId: string) {
  const supabase = await createSupabaseServerClient();
  const session = await requireCompletedOnboarding();

  const { error } = await supabase
    .from("reminders")
    .update({
      status: "cancelled",
    })
    .eq("id", reminderId)
    .eq("user_id", session.user.id)
    .in("status", ["pending", "scheduled", "failed"]);

  if (error) {
    throw new Error(error.message);
  }
}

export async function rescheduleReminderById(input: {
  reminderId: string;
  dueAtIso: string;
}) {
  const supabase = await createSupabaseServerClient();
  const session = await requireCompletedOnboarding();

  const { error } = await supabase
    .from("reminders")
    .update({
      due_at: input.dueAtIso,
      status: "pending",
      completed_at: null,
    })
    .eq("id", input.reminderId)
    .eq("user_id", session.user.id);

  if (error) {
    throw new Error(error.message);
  }
}

export function buildRemindersSnapshot(
  rows: ReminderRow[],
  filters: ReminderFilters = {},
  now = new Date(),
): RemindersSnapshot {
  const items = rows.map((row) => ({
    id: row.id,
    title: row.title,
    details: row.details,
    dueAt: row.due_at,
    recurrenceRule: row.recurrence_rule,
    status: row.status,
    source: row.source,
    lastDispatchedAt: row.last_dispatched_at,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));

  const normalizedFilters = normalizeReminderFilters(filters);
  const filteredItems = items.filter((item) => matchesReminderFilters(item, normalizedFilters, now));
  const activeItems = items.filter((item) => item.status === "pending" || item.status === "scheduled");
  const overdueItems = activeItems.filter((item) => new Date(item.dueAt) < now);
  const dueTodayItems = activeItems.filter((item) => isSameLocalDate(item.dueAt, now));
  const completedItems = items.filter((item) => item.status === "completed");
  const statusMix = summarizeStatusMix(filteredItems);

  return {
    totalReminders: items.length,
    activeReminders: activeItems.length,
    overdueReminders: overdueItems.length,
    dueTodayReminders: dueTodayItems.length,
    completedReminders: completedItems.length,
    filteredTotal: filteredItems.length,
    appliedFilters: normalizedFilters,
    statusMix,
    upcomingReminders: activeItems
      .filter((item) => new Date(item.dueAt) >= now)
      .sort((left, right) => new Date(left.dueAt).getTime() - new Date(right.dueAt).getTime())
      .slice(0, 6),
    recentCompleted: completedItems
      .sort(
        (left, right) =>
          new Date(right.completedAt ?? right.updatedAt).getTime() -
          new Date(left.completedAt ?? left.updatedAt).getTime(),
      )
      .slice(0, 6),
    recentReminders: filteredItems
      .slice()
      .sort((left, right) => new Date(left.dueAt).getTime() - new Date(right.dueAt).getTime())
      .slice(0, 24),
  };
}

function emptyRemindersSnapshot(filters: ReminderFilters): RemindersSnapshot {
  return {
    totalReminders: 0,
    activeReminders: 0,
    overdueReminders: 0,
    dueTodayReminders: 0,
    completedReminders: 0,
    filteredTotal: 0,
    appliedFilters: normalizeReminderFilters(filters),
    statusMix: [],
    upcomingReminders: [],
    recentCompleted: [],
    recentReminders: [],
  };
}

function normalizeReminderFilters(filters: ReminderFilters) {
  return {
    query: filters.query?.trim() ?? "",
    status: filters.status?.trim().toLowerCase() ?? "",
    source: filters.source?.trim().toLowerCase() ?? "",
    timing:
      filters.timing === "overdue" ||
      filters.timing === "today" ||
      filters.timing === "upcoming" ||
      filters.timing === "all"
        ? filters.timing
        : "all",
  };
}

function matchesReminderFilters(
  item: ReminderItem,
  filters: ReturnType<typeof normalizeReminderFilters>,
  now: Date,
) {
  if (filters.query) {
    const haystack =
      `${item.title} ${item.details ?? ""} ${item.status} ${item.source} ${item.recurrenceRule ?? ""}`.toLowerCase();
    if (!haystack.includes(filters.query.toLowerCase())) {
      return false;
    }
  }

  if (filters.status && item.status !== filters.status) {
    return false;
  }

  if (filters.source && item.source !== filters.source) {
    return false;
  }

  if (filters.timing === "overdue") {
    if (!isActiveReminder(item.status) || new Date(item.dueAt) >= now) {
      return false;
    }
  }

  if (filters.timing === "today") {
    if (!isActiveReminder(item.status) || !isSameLocalDate(item.dueAt, now)) {
      return false;
    }
  }

  if (filters.timing === "upcoming") {
    if (!isActiveReminder(item.status) || new Date(item.dueAt) < now) {
      return false;
    }
  }

  return true;
}

function isActiveReminder(status: ReminderStatus) {
  return status === "pending" || status === "scheduled" || status === "failed";
}

function isSameLocalDate(value: string, now: Date) {
  const date = new Date(value);

  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

function summarizeStatusMix(items: ReminderItem[]) {
  const statusMap = new Map<ReminderStatus, number>();

  for (const item of items) {
    statusMap.set(item.status, (statusMap.get(item.status) ?? 0) + 1);
  }

  return [...statusMap.entries()]
    .map(([status, count]) => ({ status, count }))
    .sort((left, right) => right.count - left.count);
}
