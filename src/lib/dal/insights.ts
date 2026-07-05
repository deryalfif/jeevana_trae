import "@/lib/safety/server-only";
import { hasSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCompletedOnboarding } from "./auth";

type FinanceRow = {
  kind: string;
  amount: number | string;
  category: string | null;
  happened_at: string;
};

type ActivityRow = {
  id: string;
  title: string;
  category: string | null;
  duration_minutes: number | null;
  happened_at: string;
};

type HabitRow = {
  id: string;
  title: string;
  status: string;
  cadence: string;
  target_count: number;
};

type HabitEntryRow = {
  id: string;
  habit_id: string;
  completed_at: string;
};

type ReminderRow = {
  id: string;
  title: string;
  status: string;
  due_at: string;
};

type MemoryRow = {
  id: string;
  kind: string;
  content: string;
  is_pinned: boolean;
  source: string;
  created_at: string;
};

export type DomainHealth = {
  domain: string;
  score: number;
  status: "excellent" | "good" | "fair" | "needs-attention";
  summary: string;
  metrics: Array<{
    label: string;
    value: string;
    trend: "up" | "down" | "stable";
  }>;
};

export type InsightItem = {
  id: string;
  type: "positive" | "warning" | "info" | "achievement";
  domain: string;
  title: string;
  description: string;
  priority: number;
};

export type LifeBalanceScore = {
  overall: number;
  breakdown: Array<{
    domain: string;
    score: number;
    weight: number;
  }>;
};

export type WeeklyTrend = {
  week: string;
  finance: number;
  activities: number;
  habits: number;
  reminders: number;
};

export type InsightsSnapshot = {
  lifeBalanceScore: LifeBalanceScore;
  domainHealth: DomainHealth[];
  insights: InsightItem[];
  weeklyTrends: WeeklyTrend[];
  summary: {
    totalFinanceThisMonth: number;
    totalActivitiesThisWeek: number;
    activeHabits: number;
    habitCompletionRate: number;
    pendingReminders: number;
    totalMemories: number;
    aiGeneratedMemories: number;
  };
};

export async function getInsightsSnapshot(): Promise<InsightsSnapshot> {
  if (!hasSupabaseConfigured()) {
    return emptyInsightsSnapshot();
  }

  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - 7);

  const [financeResult, activitiesResult, habitsResult, entriesResult, remindersResult, memoriesResult] =
    await Promise.all([
      supabase
        .from("finance_entries")
        .select("kind, amount, category, happened_at")
        .eq("user_id", session.user.id)
        .gte("happened_at", monthStart),
      supabase
        .from("activity_logs")
        .select("id, title, category, duration_minutes, happened_at")
        .eq("user_id", session.user.id)
        .gte("happened_at", weekStart.toISOString()),
      supabase
        .from("habits")
        .select("id, title, status, cadence, target_count")
        .eq("user_id", session.user.id),
      supabase
        .from("habit_entries")
        .select("id, habit_id, completed_at")
        .eq("user_id", session.user.id)
        .gte("completed_at", weekStart.toISOString()),
      supabase
        .from("reminders")
        .select("id, title, status, due_at")
        .eq("user_id", session.user.id)
        .in("status", ["pending", "scheduled"]),
      supabase
        .from("memories")
        .select("id, kind, content, is_pinned, source, created_at")
        .eq("user_id", session.user.id)
        .is("archived_at", null),
    ]);

  const financeRows = (financeResult.data ?? []) as FinanceRow[];
  const activityRows = (activitiesResult.data ?? []) as ActivityRow[];
  const habitRows = (habitsResult.data ?? []) as HabitRow[];
  const entryRows = (entriesResult.data ?? []) as HabitEntryRow[];
  const reminderRows = (remindersResult.data ?? []) as ReminderRow[];
  const memoryRows = (memoriesResult.data ?? []) as MemoryRow[];

  return buildInsightsSnapshot(
    financeRows,
    activityRows,
    habitRows,
    entryRows,
    reminderRows,
    memoryRows,
    now,
  );
}

export function buildInsightsSnapshot(
  financeRows: FinanceRow[],
  activityRows: ActivityRow[],
  habitRows: HabitRow[],
  entryRows: HabitEntryRow[],
  reminderRows: ReminderRow[],
  memoryRows: MemoryRow[],
  now = new Date(),
): InsightsSnapshot {
  const financeHealth = analyzeFinanceHealth(financeRows);
  const activityHealth = analyzeActivityHealth(activityRows);
  const habitHealth = analyzeHabitHealth(habitRows, entryRows, now);
  const reminderHealth = analyzeReminderHealth(reminderRows);

  const domainHealth = [financeHealth, activityHealth, habitHealth, reminderHealth];

  const lifeBalanceScore = calculateLifeBalanceScore(domainHealth);

  const insights = generateInsights(
    financeRows,
    activityRows,
    habitRows,
    entryRows,
    reminderRows,
    memoryRows,
    domainHealth,
  );

  const weeklyTrends = calculateWeeklyTrends(financeRows, activityRows, entryRows, now);

  const totalFinanceThisMonth = financeRows.reduce(
    (sum, row) => sum + Number(row.amount),
    0,
  );

  const activeHabits = habitRows.filter((h) => h.status === "active").length;
  const habitCompletionRate =
    activeHabits > 0 ? Math.round((entryRows.length / (activeHabits * 7)) * 100) : 0;

  return {
    lifeBalanceScore,
    domainHealth,
    insights: insights.sort((a, b) => b.priority - a.priority).slice(0, 8),
    weeklyTrends,
    summary: {
      totalFinanceThisMonth,
      totalActivitiesThisWeek: activityRows.length,
      activeHabits,
      habitCompletionRate: Math.min(habitCompletionRate, 100),
      pendingReminders: reminderRows.length,
      totalMemories: memoryRows.length,
      aiGeneratedMemories: memoryRows.filter((m) => m.source === "ai").length,
    },
  };
}

function analyzeFinanceHealth(rows: FinanceRow[]): DomainHealth {
  const income = rows
    .filter((r) => r.kind === "income")
    .reduce((sum, r) => sum + Number(r.amount), 0);
  const expense = rows
    .filter((r) => r.kind === "expense")
    .reduce((sum, r) => sum + Number(r.amount), 0);
  const net = income - expense;
  const savingsRate = income > 0 ? Math.round((net / income) * 100) : 0;

  let score = 50;
  if (net > 0) score += 20;
  if (savingsRate > 20) score += 15;
  if (savingsRate > 40) score += 15;
  if (income === 0 && expense === 0) score = 30;

  const status = score >= 80 ? "excellent" : score >= 60 ? "good" : score >= 40 ? "fair" : "needs-attention";

  return {
    domain: "Finance",
    score: Math.min(score, 100),
    status,
    summary:
      net >= 0
        ? `Surplus Rp ${net.toLocaleString("id-ID")} bulan ini`
        : `Defisit Rp ${Math.abs(net).toLocaleString("id-ID")} bulan ini`,
    metrics: [
      { label: "Income", value: `Rp ${income.toLocaleString("id-ID")}`, trend: "stable" },
      { label: "Expense", value: `Rp ${expense.toLocaleString("id-ID")}`, trend: "stable" },
      { label: "Savings Rate", value: `${savingsRate}%`, trend: savingsRate > 20 ? "up" : "down" },
    ],
  };
}

function analyzeActivityHealth(rows: ActivityRow[]): DomainHealth {
  const count = rows.length;
  const avgDuration =
    rows.filter((r) => r.duration_minutes).length > 0
      ? Math.round(
          rows.reduce((sum, r) => sum + (r.duration_minutes ?? 0), 0) /
            rows.filter((r) => r.duration_minutes).length,
        )
      : 0;

  let score = 30;
  if (count >= 3) score += 20;
  if (count >= 7) score += 20;
  if (avgDuration > 30) score += 15;
  if (count >= 14) score += 15;

  const status = score >= 80 ? "excellent" : score >= 60 ? "good" : score >= 40 ? "fair" : "needs-attention";

  return {
    domain: "Activities",
    score: Math.min(score, 100),
    status,
    summary: `${count} aktivitas minggu ini dengan rata-rata ${avgDuration} menit`,
    metrics: [
      { label: "This Week", value: `${count}`, trend: count >= 7 ? "up" : "down" },
      { label: "Avg Duration", value: `${avgDuration}m`, trend: avgDuration > 30 ? "up" : "stable" },
    ],
  };
}

function analyzeHabitHealth(habits: HabitRow[], entries: HabitEntryRow[], now: Date): DomainHealth {
  const activeHabits = habits.filter((h) => h.status === "active");
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const completedToday = entries.filter((e) => new Date(e.completed_at) >= todayStart).length;

  const completionRate =
    activeHabits.length > 0
      ? Math.round((completedToday / activeHabits.length) * 100)
      : 0;

  let score = 30;
  if (activeHabits.length > 0) score += 10;
  if (completionRate >= 50) score += 20;
  if (completionRate >= 80) score += 20;
  if (entries.length >= 7) score += 20;

  const status = score >= 80 ? "excellent" : score >= 60 ? "good" : score >= 40 ? "fair" : "needs-attention";

  return {
    domain: "Habits",
    score: Math.min(score, 100),
    status,
    summary: `${completedToday}/${activeHabits.length} habit selesai hari ini`,
    metrics: [
      { label: "Active", value: `${activeHabits.length}`, trend: "stable" },
      { label: "Today", value: `${completedToday}/${activeHabits.length}`, trend: completionRate >= 80 ? "up" : "down" },
      { label: "This Week", value: `${entries.length}`, trend: entries.length >= 7 ? "up" : "stable" },
    ],
  };
}

function analyzeReminderHealth(rows: ReminderRow[]): DomainHealth {
  const pending = rows.length;
  const now = new Date();
  const overdue = rows.filter((r) => new Date(r.due_at) < now).length;

  let score = 70;
  if (overdue > 0) score -= overdue * 10;
  if (pending === 0) score = 80;
  if (pending > 10) score -= 10;

  const status = score >= 80 ? "excellent" : score >= 60 ? "good" : score >= 40 ? "fair" : "needs-attention";

  return {
    domain: "Reminders",
    score: Math.max(Math.min(score, 100), 0),
    status,
    summary: overdue > 0 ? `${overdue} reminder terlambat` : `${pending} reminder aktif`,
    metrics: [
      { label: "Pending", value: `${pending}`, trend: "stable" },
      { label: "Overdue", value: `${overdue}`, trend: overdue > 0 ? "down" : "up" },
    ],
  };
}

function calculateLifeBalanceScore(domainHealth: DomainHealth[]): LifeBalanceScore {
  const weights: Record<string, number> = {
    Finance: 0.3,
    Activities: 0.25,
    Habits: 0.25,
    Reminders: 0.2,
  };

  const breakdown = domainHealth.map((domain) => ({
    domain: domain.domain,
    score: domain.score,
    weight: weights[domain.domain] ?? 0.25,
  }));

  const overall = Math.round(
    breakdown.reduce((sum, d) => sum + d.score * d.weight, 0),
  );

  return { overall, breakdown };
}

function generateInsights(
  financeRows: FinanceRow[],
  activityRows: ActivityRow[],
  habitRows: HabitRow[],
  entryRows: HabitEntryRow[],
  reminderRows: ReminderRow[],
  memoryRows: MemoryRow[],
  domainHealth: DomainHealth[],
): InsightItem[] {
  const insights: InsightItem[] = [];

  const financeDomain = domainHealth.find((d) => d.domain === "Finance");
  if (financeDomain && financeDomain.score >= 70) {
    insights.push({
      id: "finance-positive",
      type: "positive",
      domain: "Finance",
      title: "Keuangan Sehat",
      description: financeDomain.summary,
      priority: 3,
    });
  } else if (financeDomain && financeDomain.score < 40) {
    insights.push({
      id: "finance-warning",
      type: "warning",
      domain: "Finance",
      title: "Perhatian Keuangan",
      description: "Pengeluaran melebih pemasukan bulan ini. Pertimbangkan untuk mengurangi pengeluaran non-esensial.",
      priority: 4,
    });
  }

  const activityCount = activityRows.length;
  if (activityCount >= 7) {
    insights.push({
      id: "activity-achievement",
      type: "achievement",
      domain: "Activities",
      title: "Minggu Aktif!",
      description: `Anda mencatat ${activityCount} aktivitas minggu ini. Pertahankan konsistensi ini.`,
      priority: 3,
    });
  } else if (activityCount < 3) {
    insights.push({
      id: "activity-info",
      type: "info",
      domain: "Activities",
      title: "Aktivitas Meningkat",
      description: "Coba catat lebih banyak aktivitas minggu depan untuk mendapatkan insight yang lebih baik.",
      priority: 1,
    });
  }

  const activeHabits = habitRows.filter((h) => h.status === "active");
  if (activeHabits.length > 0) {
    const completionRate = Math.round((entryRows.length / (activeHabits.length * 7)) * 100);
    if (completionRate >= 80) {
      insights.push({
        id: "habit-achievement",
        type: "achievement",
        domain: "Habits",
        title: "Konsistensi Habit Tinggi",
        description: `${completionRate}% completion rate minggu ini. Anda membangun kebiasaan dengan baik!`,
        priority: 3,
      });
    }
  }

  const overdueReminders = reminderRows.filter((r) => new Date(r.due_at) < new Date());
  if (overdueReminders.length > 0) {
    insights.push({
      id: "reminder-warning",
      type: "warning",
      domain: "Reminders",
      title: "Reminder Terlambat",
      description: `${overdueReminders.length} reminder sudah melewati jadwal. Selesaikan atau jadwalkan ulang.`,
      priority: 4,
    });
  }

  const aiMemories = memoryRows.filter((m) => m.source === "ai");
  if (aiMemories.length >= 5) {
    insights.push({
      id: "memory-info",
      type: "info",
      domain: "Memory",
      title: "Memori Bertumbuh",
      description: `${aiMemories.length} memori AI sudah terbentuk. Sistem semakin mengenal pola hidup Anda.`,
      priority: 2,
    });
  }

  if (insights.length === 0) {
    insights.push({
      id: "general-info",
      type: "info",
      domain: "General",
      title: "Mulai Aktif",
      description: "Gunakan AI Chat untuk mencatat aktivitas, keuangan, dan kebiasaan Anda. Insight akan muncul seiring data bertambah.",
      priority: 1,
    });
  }

  return insights;
}

function calculateWeeklyTrends(
  financeRows: FinanceRow[],
  activityRows: ActivityRow[],
  entryRows: HabitEntryRow[],
  now: Date,
): WeeklyTrend[] {
  const trends: WeeklyTrend[] = [];

  for (let i = 3; i >= 0; i--) {
    const weekEnd = new Date(now);
    weekEnd.setDate(now.getDate() - i * 7);
    const weekStart = new Date(weekEnd);
    weekStart.setDate(weekEnd.getDate() - 7);

    const weekFinance = financeRows
      .filter((r) => {
        const date = new Date(r.happened_at);
        return date >= weekStart && date < weekEnd;
      })
      .reduce((sum, r) => sum + Number(r.amount), 0);

    const weekActivities = activityRows.filter((r) => {
      const date = new Date(r.happened_at);
      return date >= weekStart && date < weekEnd;
    }).length;

    const weekHabits = entryRows.filter((r) => {
      const date = new Date(r.completed_at);
      return date >= weekStart && date < weekEnd;
    }).length;

    trends.push({
      week: `Minggu ${4 - i}`,
      finance: weekFinance,
      activities: weekActivities,
      habits: weekHabits,
      reminders: 0,
    });
  }

  return trends;
}

function emptyInsightsSnapshot(): InsightsSnapshot {
  return {
    lifeBalanceScore: { overall: 0, breakdown: [] },
    domainHealth: [],
    insights: [
      {
        id: "empty-info",
        type: "info",
        domain: "General",
        title: "Selamat Datang di Insights",
        description: "Mulai gunakan AI Chat untuk mencatat data hidup Anda. Insight akan muncul di sini seiring data bertambah.",
        priority: 1,
      },
    ],
    weeklyTrends: [],
    summary: {
      totalFinanceThisMonth: 0,
      totalActivitiesThisWeek: 0,
      activeHabits: 0,
      habitCompletionRate: 0,
      pendingReminders: 0,
      totalMemories: 0,
      aiGeneratedMemories: 0,
    },
  };
}
