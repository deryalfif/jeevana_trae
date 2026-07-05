import "@/lib/safety/server-only";
import { hasSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCompletedOnboarding } from "./auth";

export type LifeLogKind =
  | "activity"
  | "finance"
  | "habit"
  | "reminder"
  | "memory"
  | "ai-event";

export type LifeLogEntry = {
  id: string;
  kind: LifeLogKind;
  title: string;
  subtitle: string;
  occurredAt: string;
  source: string;
};

export type LifeLogFilters = {
  query?: string;
  kind?: LifeLogKind | "all";
  period?: "this-week" | "this-month" | "last-30-days" | "all";
};

export type DomainSummary = {
  kind: LifeLogKind;
  label: string;
  count: number;
};

export type LifeLogsSnapshot = {
  totalEntries: number;
  filteredTotal: number;
  entries: LifeLogEntry[];
  domainSummary: DomainSummary[];
  appliedFilters: {
    query: string;
    kind: LifeLogKind | "all";
    period: "this-week" | "this-month" | "last-30-days" | "all";
  };
  periodLabel: string;
};

const kindLabels: Record<LifeLogKind, string> = {
  activity: "Aktivitas",
  finance: "Finance",
  habit: "Habit",
  reminder: "Reminder",
  memory: "Memori",
  "ai-event": "AI Event",
};

export function buildLifeLogsSnapshot(
  rawEntries: LifeLogEntry[],
  filters: LifeLogFilters,
  now: Date = new Date(),
): LifeLogsSnapshot {
  const totalEntries = rawEntries.length;

  const domainSummary: DomainSummary[] = (
    [
      "activity",
      "finance",
      "habit",
      "reminder",
      "memory",
      "ai-event",
    ] as LifeLogKind[]
  ).map((kind) => ({
    kind,
    label: kindLabels[kind],
    count: rawEntries.filter((e) => e.kind === kind).length,
  }));

  const filtered = applyLifeLogFilters(rawEntries, filters, now);

  const periodLabel = getPeriodLabel(filters.period ?? "all");

  return {
    totalEntries,
    filteredTotal: filtered.length,
    entries: filtered,
    domainSummary,
    appliedFilters: {
      query: filters.query ?? "",
      kind: filters.kind ?? "all",
      period: filters.period ?? "all",
    },
    periodLabel,
  };
}

export function applyLifeLogFilters(
  entries: LifeLogEntry[],
  filters: LifeLogFilters,
  now: Date = new Date(),
): LifeLogEntry[] {
  let result = [...entries];

  const query = filters.query?.trim().toLowerCase();
  if (query) {
    result = result.filter(
      (e) =>
        e.title.toLowerCase().includes(query) ||
        e.subtitle.toLowerCase().includes(query),
    );
  }

  if (filters.kind && filters.kind !== "all") {
    result = result.filter((e) => e.kind === filters.kind);
  }

  if (filters.period && filters.period !== "all") {
    const cutoff = getPeriodCutoff(filters.period, now);
    result = result.filter((e) => new Date(e.occurredAt) >= cutoff);
  }

  result.sort(
    (a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
  );

  return result;
}

function getPeriodCutoff(period: string, now: Date): Date {
  const d = new Date(now);
  switch (period) {
    case "this-week": {
      const day = d.getDay();
      d.setDate(d.getDate() - day);
      d.setHours(0, 0, 0, 0);
      return d;
    }
    case "this-month": {
      d.setDate(1);
      d.setHours(0, 0, 0, 0);
      return d;
    }
    case "last-30-days": {
      d.setDate(d.getDate() - 30);
      d.setHours(0, 0, 0, 0);
      return d;
    }
    default:
      return new Date(0);
  }
}

function getPeriodLabel(period: string): string {
  switch (period) {
    case "this-week":
      return "Minggu ini";
    case "this-month":
      return "Bulan ini";
    case "last-30-days":
      return "30 hari terakhir";
    default:
      return "Semua waktu";
  }
}

export async function getLifeLogsSnapshot(
  filters: LifeLogFilters = {},
): Promise<LifeLogsSnapshot> {
  if (!hasSupabaseConfigured()) {
    return buildLifeLogsSnapshot([], filters);
  }

  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const [activitiesRes, financeRes, habitsRes, entriesRes, remindersRes, memoriesRes, eventsRes] =
    await Promise.all([
      supabase
        .from("activity_logs")
        .select("id, title, category, note, happened_at, source")
        .eq("user_id", session.user.id)
        .order("happened_at", { ascending: false })
        .limit(200),
      supabase
        .from("finance_entries")
        .select("id, kind, category, description, amount, happened_at, source")
        .eq("user_id", session.user.id)
        .order("happened_at", { ascending: false })
        .limit(200),
      supabase
        .from("habits")
        .select("id, title, description, created_at")
        .eq("user_id", session.user.id),
      supabase
        .from("habit_entries")
        .select("id, habit_id, completed_at, source, note")
        .eq("user_id", session.user.id)
        .order("completed_at", { ascending: false })
        .limit(200),
      supabase
        .from("reminders")
        .select("id, title, details, due_at, status, source")
        .eq("user_id", session.user.id)
        .order("due_at", { ascending: false })
        .limit(200),
      supabase
        .from("memories")
        .select("id, title, content, kind, source, created_at")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false })
        .limit(200),
      supabase
        .from("ai_events")
        .select("id, intent, summary, source, created_at")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false })
        .limit(200),
    ]);

  const entries: LifeLogEntry[] = [];

  for (const row of activitiesRes.data ?? []) {
    entries.push({
      id: row.id,
      kind: "activity",
      title: row.title,
      subtitle: [row.category, row.note].filter(Boolean).join(" · "),
      occurredAt: row.happened_at,
      source: row.source,
    });
  }

  const habitTitleMap = new Map<string, string>();
  for (const h of habitsRes.data ?? []) {
    habitTitleMap.set(h.id, h.title);
  }

  for (const row of financeRes.data ?? []) {
    const kindLabel = row.kind === "income" ? "Pemasukan" : "Pengeluaran";
    entries.push({
      id: row.id,
      kind: "finance",
      title: row.description ?? row.category ?? "Transaksi",
      subtitle: `${kindLabel} · ${row.category ?? "-"}`,
      occurredAt: row.happened_at,
      source: row.source,
    });
  }

  for (const row of entriesRes.data ?? []) {
    const habitTitle = habitTitleMap.get(row.habit_id) ?? "Habit";
    entries.push({
      id: row.id,
      kind: "habit",
      title: habitTitle,
      subtitle: row.note ?? "Habit selesai",
      occurredAt: row.completed_at,
      source: row.source,
    });
  }

  for (const row of remindersRes.data ?? []) {
    const statusLabel =
      row.status === "completed"
        ? "Selesai"
        : row.status === "cancelled"
          ? "Dibatalkan"
          : "Aktif";
    entries.push({
      id: row.id,
      kind: "reminder",
      title: row.title,
      subtitle: row.details ?? statusLabel,
      occurredAt: row.due_at,
      source: row.source,
    });
  }

  for (const row of memoriesRes.data ?? []) {
    entries.push({
      id: row.id,
      kind: "memory",
      title: row.title,
      subtitle: row.content.slice(0, 120),
      occurredAt: row.created_at,
      source: row.source,
    });
  }

  for (const row of eventsRes.data ?? []) {
    entries.push({
      id: row.id,
      kind: "ai-event",
      title: row.intent ?? "AI Event",
      subtitle: row.summary ?? "",
      occurredAt: row.created_at,
      source: row.source,
    });
  }

  return buildLifeLogsSnapshot(entries, filters);
}

export async function exportLifeLogsByDomain(): Promise<Record<string, unknown>> {
  if (!hasSupabaseConfigured()) {
    return {};
  }

  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const [activitiesRes, financeRes, habitsRes, entriesRes, remindersRes, memoriesRes, eventsRes] =
    await Promise.all([
      supabase
        .from("activity_logs")
        .select("*")
        .eq("user_id", session.user.id)
        .order("happened_at", { ascending: false }),
      supabase
        .from("finance_entries")
        .select("*")
        .eq("user_id", session.user.id)
        .order("happened_at", { ascending: false }),
      supabase
        .from("habits")
        .select("*")
        .eq("user_id", session.user.id),
      supabase
        .from("habit_entries")
        .select("*")
        .eq("user_id", session.user.id)
        .order("completed_at", { ascending: false }),
      supabase
        .from("reminders")
        .select("*")
        .eq("user_id", session.user.id)
        .order("due_at", { ascending: false }),
      supabase
        .from("memories")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("ai_events")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false }),
    ]);

  return {
    activities: activitiesRes.data ?? [],
    finance: financeRes.data ?? [],
    habits: habitsRes.data ?? [],
    habitEntries: entriesRes.data ?? [],
    reminders: remindersRes.data ?? [],
    memories: memoriesRes.data ?? [],
    aiEvents: eventsRes.data ?? [],
    exportedAt: new Date().toISOString(),
  };
}
