import "@/lib/safety/server-only";
import { hasSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCompletedOnboarding } from "./auth";

type ReminderRow = {
  id: string;
  title: string;
  details: string | null;
  due_at: string;
  status: string;
};

type ActivityRow = {
  id: string;
  title: string;
  category: string | null;
  happened_at: string;
};

export type CalendarEvent = {
  id: string;
  kind: "reminder" | "activity";
  title: string;
  subtitle: string;
  date: string;
  time: string;
  status: string;
};

export type DayDetail = {
  date: string;
  dateLabel: string;
  events: CalendarEvent[];
  reminderCount: number;
  activityCount: number;
};

export type CalendarSnapshot = {
  year: number;
  month: number;
  monthLabel: string;
  daysInMonth: number;
  firstDayOfWeek: number;
  dayDetails: Map<string, DayDetail>;
  selectedDay: DayDetail | null;
  totalEventsThisMonth: number;
  totalRemindersThisMonth: number;
  totalActivitiesThisMonth: number;
  daysWithEvents: number;
};

export async function getCalendarSnapshot(
  year?: number,
  month?: number,
  selectedDate?: string,
): Promise<CalendarSnapshot> {
  if (!hasSupabaseConfigured()) {
    return emptyCalendarSnapshot(year, month);
  }

  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const now = new Date();
  const targetYear = year ?? now.getFullYear();
  const targetMonth = month ?? now.getMonth();

  const monthStart = new Date(targetYear, targetMonth, 1);
  const monthEnd = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999);

  const [remindersResult, activitiesResult] = await Promise.all([
    supabase
      .from("reminders")
      .select("id, title, details, due_at, status")
      .eq("user_id", session.user.id)
      .gte("due_at", monthStart.toISOString())
      .lte("due_at", monthEnd.toISOString()),
    supabase
      .from("activity_logs")
      .select("id, title, category, happened_at")
      .eq("user_id", session.user.id)
      .gte("happened_at", monthStart.toISOString())
      .lte("happened_at", monthEnd.toISOString()),
  ]);

  const reminderRows = (remindersResult.data ?? []) as ReminderRow[];
  const activityRows = (activitiesResult.data ?? []) as ActivityRow[];

  return buildCalendarSnapshot(
    reminderRows,
    activityRows,
    targetYear,
    targetMonth,
    selectedDate,
  );
}

export function buildCalendarSnapshot(
  reminderRows: ReminderRow[],
  activityRows: ActivityRow[],
  year: number,
  month: number,
  selectedDate?: string,
): CalendarSnapshot {
  const reminderEvents: CalendarEvent[] = reminderRows.map((row) => {
    const date = new Date(row.due_at);
    return {
      id: row.id,
      kind: "reminder",
      title: row.title,
      subtitle: row.details ?? "",
      date: formatDateKey(date),
      time: formatTime(date),
      status: row.status,
    };
  });

  const activityEvents: CalendarEvent[] = activityRows.map((row) => {
    const date = new Date(row.happened_at);
    return {
      id: row.id,
      kind: "activity",
      title: row.title,
      subtitle: row.category ?? "",
      date: formatDateKey(date),
      time: formatTime(date),
      status: "completed",
    };
  });

  const allEvents = [...reminderEvents, ...activityEvents];

  const dayDetails = new Map<string, DayDetail>();
  for (const event of allEvents) {
    const existing = dayDetails.get(event.date) ?? {
      date: event.date,
      dateLabel: formatDateLabel(event.date),
      events: [],
      reminderCount: 0,
      activityCount: 0,
    };

    existing.events.push(event);
    if (event.kind === "reminder") existing.reminderCount++;
    if (event.kind === "activity") existing.activityCount++;

    dayDetails.set(event.date, existing);
  }

  for (const detail of dayDetails.values()) {
    detail.events.sort((a, b) => a.time.localeCompare(b.time));
  }

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const selectedDay = selectedDate ? dayDetails.get(selectedDate) ?? null : null;

  return {
    year,
    month,
    monthLabel: new Date(year, month).toLocaleDateString("id-ID", {
      month: "long",
      year: "numeric",
    }),
    daysInMonth,
    firstDayOfWeek,
    dayDetails,
    selectedDay,
    totalEventsThisMonth: allEvents.length,
    totalRemindersThisMonth: reminderEvents.length,
    totalActivitiesThisMonth: activityEvents.length,
    daysWithEvents: dayDetails.size,
  };
}

function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function formatDateLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function emptyCalendarSnapshot(
  year?: number,
  month?: number,
): CalendarSnapshot {
  const now = new Date();
  const targetYear = year ?? now.getFullYear();
  const targetMonth = month ?? now.getMonth();

  return {
    year: targetYear,
    month: targetMonth,
    monthLabel: new Date(targetYear, targetMonth).toLocaleDateString("id-ID", {
      month: "long",
      year: "numeric",
    }),
    daysInMonth: new Date(targetYear, targetMonth + 1, 0).getDate(),
    firstDayOfWeek: new Date(targetYear, targetMonth, 1).getDay(),
    dayDetails: new Map(),
    selectedDay: null,
    totalEventsThisMonth: 0,
    totalRemindersThisMonth: 0,
    totalActivitiesThisMonth: 0,
    daysWithEvents: 0,
  };
}
