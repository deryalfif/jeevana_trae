import "@/lib/safety/server-only";
import { hasSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCompletedOnboarding } from "./auth";

type FinanceRow = {
  id: string;
  kind: "income" | "expense";
  category: string | null;
  description: string | null;
  amount: number | string;
  currency: string;
  source: "ai" | "manual" | "imported" | "system";
  happened_at: string;
  raw_input: string | null;
};

export type FinanceFilters = {
  query?: string;
  kind?: "income" | "expense";
  category?: string;
  period?: "this-month" | "last-30-days" | "all";
};

export type FinanceItem = {
  id: string;
  kind: "income" | "expense";
  category: string;
  description: string;
  amount: number;
  currency: string;
  source: "ai" | "manual" | "imported" | "system";
  happenedAt: string;
  rawInput: string | null;
};

export type MonthlyTrend = {
  month: string;
  monthLabel: string;
  income: number;
  expense: number;
  net: number;
  transactionCount: number;
};

export type FinanceSnapshot = {
  totalEntries: number;
  incomeEntries: number;
  expenseEntries: number;
  filteredTotal: number;
  filteredIncomeValue: number;
  filteredExpenseValue: number;
  filteredNetValue: number;
  incomeThisMonth: number;
  expenseThisMonth: number;
  netThisMonth: number;
  averageExpenseValue: number;
  largestExpense: FinanceItem | null;
  largestIncome: FinanceItem | null;
  topExpenseCategories: Array<{
    category: string;
    total: number;
    count: number;
  }>;
  monthlyTrends: MonthlyTrend[];
  availableCategories: string[];
  appliedFilters: {
    query: string;
    kind: string;
    category: string;
    period: "this-month" | "last-30-days" | "all";
  };
  periodLabel: string;
  recentEntries: FinanceItem[];
};

export async function getFinanceSnapshot(
  filters: FinanceFilters = {},
): Promise<FinanceSnapshot> {
  if (!hasSupabaseConfigured()) {
    return emptyFinanceSnapshot(filters);
  }

  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("finance_entries")
    .select(
      "id, kind, category, description, amount, currency, source, happened_at, raw_input",
    )
    .eq("user_id", session.user.id)
    .order("happened_at", { ascending: false })
    .limit(240);

  return buildFinanceSnapshot((data ?? []) as FinanceRow[], filters);
}

export function buildFinanceSnapshot(
  rows: FinanceRow[],
  filters: FinanceFilters = {},
  now = new Date(),
): FinanceSnapshot {
  const items = rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    category: row.category?.trim() || "Uncategorized",
    description: row.description?.trim() || "Transaksi tanpa deskripsi",
    amount: Number(row.amount),
    currency: row.currency,
    source: row.source,
    happenedAt: row.happened_at,
    rawInput: row.raw_input,
  }));

  const normalizedFilters = normalizeFinanceFilters(filters);
  const filteredItems = items.filter((item) => matchesFinanceFilters(item, normalizedFilters, now));
  const availableCategories = [...new Set(items.map((item) => item.category))].sort((a, b) =>
    a.localeCompare(b),
  );

  const expenseItems = items.filter((item) => item.kind === "expense");
  const filteredExpenseItems = filteredItems.filter((item) => item.kind === "expense");
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const thisMonthItems = items.filter((item) => new Date(item.happenedAt) >= monthStart);

  const incomeThisMonth = sumAmounts(thisMonthItems, "income");
  const expenseThisMonth = sumAmounts(thisMonthItems, "expense");
  const topExpenseCategories = summarizeExpenseCategories(filteredExpenseItems);
  const monthlyTrends = buildMonthlyTrends(items, now);

  return {
    totalEntries: items.length,
    incomeEntries: items.filter((item) => item.kind === "income").length,
    expenseEntries: expenseItems.length,
    filteredTotal: filteredItems.length,
    filteredIncomeValue: sumAmounts(filteredItems, "income"),
    filteredExpenseValue: sumAmounts(filteredItems, "expense"),
    filteredNetValue: sumAmounts(filteredItems, "income") - sumAmounts(filteredItems, "expense"),
    incomeThisMonth,
    expenseThisMonth,
    netThisMonth: incomeThisMonth - expenseThisMonth,
    averageExpenseValue:
      filteredExpenseItems.length > 0
        ? Math.round(sumAmounts(filteredExpenseItems, "expense") / filteredExpenseItems.length)
        : 0,
    largestExpense: findLargestByKind(filteredExpenseItems, "expense"),
    largestIncome: findLargestByKind(filteredItems, "income"),
    topExpenseCategories,
    monthlyTrends,
    availableCategories,
    appliedFilters: normalizedFilters,
    periodLabel: describePeriod(normalizedFilters.period),
    recentEntries: filteredItems.slice(0, 24),
  };
}

function emptyFinanceSnapshot(filters: FinanceFilters): FinanceSnapshot {
  const normalizedFilters = normalizeFinanceFilters(filters);

  return {
    totalEntries: 0,
    incomeEntries: 0,
    expenseEntries: 0,
    filteredTotal: 0,
    filteredIncomeValue: 0,
    filteredExpenseValue: 0,
    filteredNetValue: 0,
    incomeThisMonth: 0,
    expenseThisMonth: 0,
    netThisMonth: 0,
    averageExpenseValue: 0,
    largestExpense: null,
    largestIncome: null,
    topExpenseCategories: [],
    monthlyTrends: [],
    availableCategories: [],
    appliedFilters: normalizedFilters,
    periodLabel: describePeriod(normalizedFilters.period),
    recentEntries: [],
  };
}

function normalizeFinanceFilters(filters: FinanceFilters) {
  const period =
    filters.period === "this-month" ||
    filters.period === "last-30-days" ||
    filters.period === "all"
      ? filters.period
      : "all";

  return {
    query: filters.query?.trim() ?? "",
    kind:
      filters.kind === "income" || filters.kind === "expense"
        ? filters.kind
        : "",
    category: filters.category?.trim().toLowerCase() ?? "",
    period,
  };
}

function matchesFinanceFilters(
  item: FinanceItem,
  filters: ReturnType<typeof normalizeFinanceFilters>,
  now: Date,
) {
  if (filters.query) {
    const haystack =
      `${item.description} ${item.category} ${item.kind} ${item.source} ${item.rawInput ?? ""}`.toLowerCase();
    if (!haystack.includes(filters.query.toLowerCase())) {
      return false;
    }
  }

  if (filters.kind && item.kind !== filters.kind) {
    return false;
  }

  if (filters.category && item.category.toLowerCase() !== filters.category) {
    return false;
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

function sumAmounts(items: FinanceItem[], kind: "income" | "expense") {
  return items
    .filter((item) => item.kind === kind)
    .reduce((total, item) => total + item.amount, 0);
}

function findLargestByKind(items: FinanceItem[], kind: "income" | "expense") {
  return items
    .filter((item) => item.kind === kind)
    .sort((left, right) => right.amount - left.amount)[0] ?? null;
}

function summarizeExpenseCategories(items: FinanceItem[]) {
  const categoryMap = new Map<string, { total: number; count: number }>();

  for (const item of items) {
    const current = categoryMap.get(item.category) ?? { total: 0, count: 0 };
    current.total += item.amount;
    current.count += 1;
    categoryMap.set(item.category, current);
  }

  return [...categoryMap.entries()]
    .map(([category, summary]) => ({
      category,
      total: summary.total,
      count: summary.count,
    }))
    .sort((left, right) => right.total - left.total)
    .slice(0, 6);
}

const monthNames = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

export function buildMonthlyTrends(
  items: FinanceItem[],
  now: Date = new Date(),
): MonthlyTrend[] {
  const trends: MonthlyTrend[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth();
    const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
    const monthLabel = `${monthNames[month]} ${year}`;

    const monthItems = items.filter((item) => {
      const itemDate = new Date(item.happenedAt);
      return itemDate.getFullYear() === year && itemDate.getMonth() === month;
    });

    const income = sumAmounts(monthItems, "income");
    const expense = sumAmounts(monthItems, "expense");

    trends.push({
      month: monthKey,
      monthLabel,
      income,
      expense,
      net: income - expense,
      transactionCount: monthItems.length,
    });
  }

  return trends;
}

function describePeriod(period: "this-month" | "last-30-days" | "all") {
  switch (period) {
    case "this-month":
      return "bulan ini";
    case "last-30-days":
      return "30 hari terakhir";
    default:
      return "seluruh waktu";
  }
}

export async function updateFinanceEntry(params: {
  entryId: string;
  kind: "income" | "expense";
  category: string;
  description: string;
  amount: number;
  happenedAtIso: string;
}) {
  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("finance_entries")
    .update({
      kind: params.kind,
      category: params.category,
      description: params.description,
      amount: params.amount,
      happened_at: params.happenedAtIso,
    })
    .eq("id", params.entryId)
    .eq("user_id", session.user.id);

  if (error) {
    throw new Error(error.message);
  }
}

export async function deleteFinanceEntry(entryId: string) {
  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("finance_entries")
    .delete()
    .eq("id", entryId)
    .eq("user_id", session.user.id);

  if (error) {
    throw new Error(error.message);
  }
}

export type BudgetRow = {
  id: string;
  category: string;
  monthStart: string;
  targetAmount: number;
  note: string | null;
};

export async function getBudgetsForMonth(monthStartIso: string): Promise<BudgetRow[]> {
  if (!hasSupabaseConfigured()) {
    return [];
  }

  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("finance_budgets")
    .select("id, category, month_start, target_amount, note")
    .eq("user_id", session.user.id)
    .eq("month_start", monthStartIso)
    .order("category", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    category: row.category,
    monthStart: row.month_start,
    targetAmount: Number(row.target_amount),
    note: row.note,
  }));
}

export async function upsertBudget(params: {
  category: string;
  monthStartIso: string;
  targetAmount: number;
  note?: string;
}): Promise<void> {
  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("finance_budgets")
    .upsert(
      {
        user_id: session.user.id,
        category: params.category,
        month_start: params.monthStartIso,
        target_amount: params.targetAmount,
        note: params.note ?? null,
      },
      { onConflict: "user_id,month_start,category" },
    );

  if (error) {
    throw new Error(error.message);
  }
}

export async function deleteBudget(budgetId: string): Promise<void> {
  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("finance_budgets")
    .delete()
    .eq("id", budgetId)
    .eq("user_id", session.user.id);

  if (error) {
    throw new Error(error.message);
  }
}
