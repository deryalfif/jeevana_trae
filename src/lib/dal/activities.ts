import "@/lib/safety/server-only";
import { hasSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCompletedOnboarding } from "./auth";

type ActivityRow = {
  id: string;
  title: string;
  category: string | null;
  note: string | null;
  duration_minutes: number | null;
  distance_km: number | string | null;
  source: "ai" | "manual" | "imported" | "system";
  happened_at: string;
  metadata: Record<string, unknown> | null;
};

export type ActivityFilters = {
  query?: string;
  category?: string;
  period?: "this-week" | "this-month" | "last-30-days" | "all";
};

export type ActivityItem = {
  id: string;
  title: string;
  category: string;
  note: string;
  durationMinutes: number | null;
  distanceKm: number | null;
  source: "ai" | "manual" | "imported" | "system";
  happenedAt: string;
};

export type ActivitySnapshot = {
  totalActivities: number;
  filteredTotal: number;
  thisWeekCount: number;
  thisMonthCount: number;
  averageDurationMinutes: number;
  totalDistanceKm: number;
  topCategories: Array<{
    category: string;
    count: number;
    totalDuration: number;
  }>;
  availableCategories: string[];
  appliedFilters: {
    query: string;
    category: string;
    period: "this-week" | "this-month" | "last-30-days" | "all";
  };
  periodLabel: string;
  recentActivities: ActivityItem[];
};

export async function getActivitiesSnapshot(
  filters: ActivityFilters = {},
): Promise<ActivitySnapshot> {
  if (!hasSupabaseConfigured()) {
    return emptyActivitySnapshot(filters);
  }

  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("activity_logs")
    .select("id, title, category, note, duration_minutes, distance_km, source, happened_at, metadata")
    .eq("user_id", session.user.id)
    .order("happened_at", { ascending: false })
    .limit(240);

  return buildActivitySnapshot((data ?? []) as ActivityRow[], filters);
}

export function buildActivitySnapshot(
  rows: ActivityRow[],
  filters: ActivityFilters = {},
  now = new Date(),
): ActivitySnapshot {
  const items = rows.map(mapActivityRow);
  const normalizedFilters = normalizeActivityFilters(filters);
  const filteredItems = items.filter((item) =>
    matchesActivityFilters(item, normalizedFilters, now),
  );

  const availableCategories = [...new Set(items.map((item) => item.category))].sort((a, b) =>
    a.localeCompare(b),
  );

  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - 7);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const thisWeekItems = items.filter((item) => new Date(item.happenedAt) >= weekStart);
  const thisMonthItems = items.filter((item) => new Date(item.happenedAt) >= monthStart);

  const durationsWithValues = items.filter((item) => item.durationMinutes != null);
  const averageDurationMinutes =
    durationsWithValues.length > 0
      ? Math.round(
          durationsWithValues.reduce((sum, item) => sum + (item.durationMinutes ?? 0), 0) /
            durationsWithValues.length,
        )
      : 0;

  const totalDistanceKm = items.reduce((sum, item) => sum + (item.distanceKm ?? 0), 0);

  return {
    totalActivities: items.length,
    filteredTotal: filteredItems.length,
    thisWeekCount: thisWeekItems.length,
    thisMonthCount: thisMonthItems.length,
    averageDurationMinutes,
    totalDistanceKm: Math.round(totalDistanceKm * 100) / 100,
    topCategories: summarizeActivityCategories(items),
    availableCategories,
    appliedFilters: normalizedFilters,
    periodLabel: describePeriod(normalizedFilters.period),
    recentActivities: filteredItems.slice(0, 24),
  };
}

export function mapActivityRow(row: ActivityRow): ActivityItem {
  return {
    id: row.id,
    title: row.title,
    category: row.category?.trim() || "lainnya",
    note: row.note?.trim() || "",
    durationMinutes: row.duration_minutes,
    distanceKm: row.distance_km != null ? Number(row.distance_km) : null,
    source: row.source,
    happenedAt: row.happened_at,
  };
}

function emptyActivitySnapshot(filters: ActivityFilters): ActivitySnapshot {
  const normalizedFilters = normalizeActivityFilters(filters);

  return {
    totalActivities: 0,
    filteredTotal: 0,
    thisWeekCount: 0,
    thisMonthCount: 0,
    averageDurationMinutes: 0,
    totalDistanceKm: 0,
    topCategories: [],
    availableCategories: [],
    appliedFilters: normalizedFilters,
    periodLabel: describePeriod(normalizedFilters.period),
    recentActivities: [],
  };
}

function normalizeActivityFilters(filters: ActivityFilters) {
  const period =
    filters.period === "this-week" ||
    filters.period === "this-month" ||
    filters.period === "last-30-days" ||
    filters.period === "all"
      ? filters.period
      : "all";

  return {
    query: filters.query?.trim() ?? "",
    category: filters.category?.trim().toLowerCase() ?? "",
    period,
  };
}

function matchesActivityFilters(
  item: ActivityItem,
  filters: ReturnType<typeof normalizeActivityFilters>,
  now: Date,
) {
  if (filters.query) {
    const haystack = `${item.title} ${item.category} ${item.note} ${item.source}`.toLowerCase();
    if (!haystack.includes(filters.query.toLowerCase())) {
      return false;
    }
  }

  if (filters.category && item.category.toLowerCase() !== filters.category) {
    return false;
  }

  if (filters.period === "this-week") {
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 7);
    if (new Date(item.happenedAt) < weekStart) {
      return false;
    }
  }

  if (filters.period === "this-month") {
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    if (new Date(item.happenedAt) < monthStart) {
      return false;
    }
  }

  if (filters.period === "last-30-days") {
    const last30Days = new Date(now);
    last30Days.setDate(last30Days.getDate() - 30);
    if (new Date(item.happenedAt) < last30Days) {
      return false;
    }
  }

  return true;
}

function summarizeActivityCategories(items: ActivityItem[]) {
  const categoryMap = new Map<string, { count: number; totalDuration: number }>();

  for (const item of items) {
    const current = categoryMap.get(item.category) ?? { count: 0, totalDuration: 0 };
    current.count += 1;
    current.totalDuration += item.durationMinutes ?? 0;
    categoryMap.set(item.category, current);
  }

  return [...categoryMap.entries()]
    .map(([category, summary]) => ({
      category,
      count: summary.count,
      totalDuration: summary.totalDuration,
    }))
    .sort((left, right) => right.count - left.count)
    .slice(0, 6);
}

function describePeriod(period: "this-week" | "this-month" | "last-30-days" | "all") {
  switch (period) {
    case "this-week":
      return "minggu ini";
    case "this-month":
      return "bulan ini";
    case "last-30-days":
      return "30 hari terakhir";
    default:
      return "seluruh waktu";
  }
}

export async function updateActivityEntry(params: {
  entryId: string;
  title: string;
  category: string;
  note: string;
  durationMinutes: number | null;
  distanceKm: number | null;
  happenedAtIso: string;
}) {
  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("activity_logs")
    .update({
      title: params.title,
      category: params.category,
      note: params.note,
      duration_minutes: params.durationMinutes,
      distance_km: params.distanceKm,
      happened_at: params.happenedAtIso,
    })
    .eq("id", params.entryId)
    .eq("user_id", session.user.id);

  if (error) {
    throw new Error(error.message);
  }
}

export async function deleteActivityEntry(entryId: string) {
  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("activity_logs")
    .delete()
    .eq("id", entryId)
    .eq("user_id", session.user.id);

  if (error) {
    throw new Error(error.message);
  }
}
