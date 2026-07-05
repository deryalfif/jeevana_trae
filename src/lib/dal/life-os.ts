import "@/lib/safety/server-only";
import { extractWithAI } from "@/lib/ai/ai-extract";
import {
  formatDateTime,
  formatRupiah,
  type ExtractedRecord,
} from "@/lib/ai/extract";
import { buildMemoryAwareAssistantReply } from "@/lib/chat/reply";
import { hasSupabaseConfigured } from "@/lib/env";
import { deriveMemoriesFromRecord } from "@/lib/memory/derive";
import {
  formatMemoryContextForPrompt,
  retrieveRelevantMemories,
} from "@/lib/memory/retrieve";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ChatMessageDTO = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
};

export type ChatSubmitResult = {
  assistantReply: string;
  memoryInsight: string | null;
  detectedIntent: string;
  summary: string;
  extractionSource: "ai" | "heuristic";
  extractionModel: string;
  relatedMemories: Array<{
    id: string;
    title: string;
    kind: string;
    reason: string;
  }>;
};

export type LifeFeedItem = {
  id: string;
  kind: "activity" | "finance" | "reminder";
  title: string;
  subtitle: string;
  occurredAt: string;
};

export type LifeFeedFilters = {
  query?: string;
  kind?: "activity" | "finance" | "reminder" | "all";
  period?: "this-week" | "this-month" | "last-30-days" | "all";
};

export type GroupedFeed = {
  date: string;
  dateLabel: string;
  items: LifeFeedItem[];
};

export type WeeklyRecap = {
  totalEvents: number;
  activities: number;
  financeTransactions: number;
  reminders: number;
  topActivity: string | null;
  topFinanceCategory: string | null;
};

export type LifeFeedSnapshot = {
  totalItems: number;
  filteredTotal: number;
  groupedFeed: GroupedFeed[];
  weeklyRecap: WeeklyRecap;
  appliedFilters: {
    query: string;
    kind: "activity" | "finance" | "reminder" | "all";
    period: "this-week" | "this-month" | "last-30-days" | "all";
  };
  periodLabel: string;
};

export type DashboardSnapshot = {
  incomeThisMonth: number;
  expenseThisMonth: number;
  netThisMonth: number;
  activityCountThisWeek: number;
  topExpenseCategories: Array<{
    category: string;
    total: number;
    count: number;
  }>;
  activityBreakdown: Array<{
    category: string;
    count: number;
  }>;
  totalMemories: number;
  pinnedMemories: number;
  aiGeneratedMemories: number;
  upcomingReminders: Array<{
    id: string;
    title: string;
    dueAt: string;
  }>;
  recentFeed: LifeFeedItem[];
};

export async function getChatMessages(limit = 24): Promise<ChatMessageDTO[]> {
  if (!hasSupabaseConfigured()) {
    return [];
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return [];
  }

  const { data } = await supabase
    .from("messages")
    .select("id, role, content, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? [])
    .map((message) => ({
      id: message.id,
      role: message.role,
      content: message.content,
      createdAt: message.created_at,
    }))
    .reverse();
}

export async function submitLifeCapture(input: string): Promise<ChatSubmitResult> {
  const normalized = input.trim();

  if (!normalized) {
    throw new Error("Pesan tidak boleh kosong.");
  }

  if (!hasSupabaseConfigured()) {
    const extraction = await extractWithAI(normalized);
    const extracted = extraction.record;
    const reply = buildMemoryAwareAssistantReply(extracted, []);

    return {
      assistantReply: reply.assistantReply,
      memoryInsight: reply.memoryInsight,
      detectedIntent: extracted.intent,
      extractionSource: extraction.source,
      extractionModel: extraction.model,
      relatedMemories: [],
      summary:
        extraction.source === "ai"
          ? "Supabase belum aktif, jadi hasil ini masih simulasi ekstraksi AI tanpa penyimpanan database."
          : "Supabase belum aktif, jadi hasil ini masih simulasi ekstraksi heuristic tanpa penyimpanan database.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const startedAt = Date.now();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Sesi login tidak ditemukan.");
  }

  const relatedMemories = await getRelevantMemoriesForChat(supabase, user.id, normalized);
  const extraction = await extractWithAI(normalized, {
    memoryContext: formatMemoryContextForPrompt(relatedMemories),
  });
  const extracted = extraction.record;
  const reply = buildMemoryAwareAssistantReply(extracted, relatedMemories);
  const assistantReply = reply.assistantReply;

  const { data: latestConversation } = await supabase
    .from("conversations")
    .select("id")
    .eq("user_id", user.id)
    .is("archived_at", null)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let conversationId = latestConversation?.id;

  if (!conversationId) {
    const { data: createdConversation, error } = await supabase
      .from("conversations")
      .insert({
        user_id: user.id,
        title: normalized.slice(0, 72),
      })
      .select("id")
      .single();

    if (error || !createdConversation) {
      throw new Error(error?.message ?? "Gagal membuat conversation.");
    }

    conversationId = createdConversation.id;
  }

  const { data: aiEvent, error: aiEventError } = await supabase
    .from("ai_events")
    .insert({
      user_id: user.id,
      conversation_id: conversationId,
      event_type: `extract_${extracted.intent}`,
      status: "processing",
      model: extraction.model,
      input_excerpt: normalized.slice(0, 500),
      structured_payload: {
        source: extraction.source,
        model: extraction.model,
        extractionLatencyMs: extraction.latencyMs,
        relatedMemoryIds: relatedMemories.map((memory) => memory.id),
        relatedMemoryCount: relatedMemories.length,
        ...extracted.structuredPayload,
      },
    })
    .select("id")
    .single();

  if (aiEventError) {
    throw new Error(aiEventError.message);
  }

  if (!aiEvent) {
    throw new Error("AI event gagal dibuat.");
  }

  const { error: userMessageError } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    user_id: user.id,
    role: "user",
    content: normalized,
    structured_payload: {
      source: extraction.source,
      model: extraction.model,
      relatedMemoryIds: relatedMemories.map((memory) => memory.id),
      relatedMemoryCount: relatedMemories.length,
      ...extracted.structuredPayload,
    },
  });

  if (userMessageError) {
    throw new Error(userMessageError.message);
  }

  const entitySummary = await persistStructuredRecord(
    supabase,
    user.id,
    conversationId,
    extracted,
    normalized,
  );

  await persistDerivedMemories(supabase, user.id, extracted, normalized);

  const { error: assistantMessageError } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    user_id: user.id,
    role: "assistant",
    content: assistantReply,
    structured_payload: {
      intent: extracted.intent,
      summary: entitySummary,
      memoryInsight: reply.memoryInsight,
      extractionSource: extraction.source,
      extractionModel: extraction.model,
      relatedMemoryIds: relatedMemories.map((memory) => memory.id),
      relatedMemoryCount: relatedMemories.length,
      ...extracted.structuredPayload,
    },
  });

  if (assistantMessageError) {
    throw new Error(assistantMessageError.message);
  }

  const { error: conversationUpdateError } = await supabase
    .from("conversations")
    .update({
      updated_at: new Date().toISOString(),
    })
    .eq("id", conversationId);

  if (conversationUpdateError) {
    throw new Error(conversationUpdateError.message);
  }

  const { error: aiUpdateError } = await supabase
    .from("ai_events")
    .update({
      status: "completed",
      latency_ms: Date.now() - startedAt,
      error_message: extraction.error ?? null,
      structured_payload: {
        source: extraction.source,
        model: extraction.model,
        extractionLatencyMs: extraction.latencyMs,
        relatedMemoryIds: relatedMemories.map((memory) => memory.id),
        relatedMemoryCount: relatedMemories.length,
        ...extracted.structuredPayload,
        entitySummary,
        memoryInsight: reply.memoryInsight,
      },
    })
    .eq("id", aiEvent.id);

  if (aiUpdateError) {
    throw new Error(aiUpdateError.message);
  }

  return {
    assistantReply,
    memoryInsight: reply.memoryInsight,
    detectedIntent: extracted.intent,
    extractionSource: extraction.source,
    extractionModel: extraction.model,
    relatedMemories: relatedMemories.map((memory) => ({
      id: memory.id,
      title: memory.title,
      kind: memory.kind,
      reason: memory.reason,
    })),
    summary: entitySummary,
  };
}

export async function getLifeFeed(limit = 18): Promise<LifeFeedItem[]> {
  if (!hasSupabaseConfigured()) {
    return [];
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return [];
  }

  const [activitiesResult, financeResult, remindersResult] = await Promise.all([
    supabase
      .from("activity_logs")
      .select("id, title, category, happened_at")
      .eq("user_id", user.id)
      .order("happened_at", { ascending: false })
      .limit(limit),
    supabase
      .from("finance_entries")
      .select("id, kind, amount, description, happened_at")
      .eq("user_id", user.id)
      .order("happened_at", { ascending: false })
      .limit(limit),
    supabase
      .from("reminders")
      .select("id, title, status, due_at")
      .eq("user_id", user.id)
      .order("due_at", { ascending: false })
      .limit(limit),
  ]);

  const feed: LifeFeedItem[] = [
    ...(activitiesResult.data ?? []).map((item) => ({
      id: item.id,
      kind: "activity" as const,
      title: item.title,
      subtitle: item.category ?? "Aktivitas",
      occurredAt: item.happened_at,
    })),
    ...(financeResult.data ?? []).map((item) => ({
      id: item.id,
      kind: "finance" as const,
      title: item.description ?? "Transaksi",
      subtitle: `${item.kind === "income" ? "Income" : "Expense"} • ${formatRupiah(Number(item.amount))}`,
      occurredAt: item.happened_at,
    })),
    ...(remindersResult.data ?? []).map((item) => ({
      id: item.id,
      kind: "reminder" as const,
      title: item.title,
      subtitle: `Reminder • ${item.status}`,
      occurredAt: item.due_at,
    })),
  ];

  return feed
    .sort(
      (left, right) =>
        new Date(right.occurredAt).getTime() - new Date(left.occurredAt).getTime(),
    )
    .slice(0, limit);
}

export async function getFilteredLifeFeed(
  filters: LifeFeedFilters = {},
): Promise<LifeFeedSnapshot> {
  const allFeed = await getLifeFeed(120);
  return buildLifeFeedSnapshot(allFeed, filters);
}

export function buildLifeFeedSnapshot(
  allFeed: LifeFeedItem[],
  filters: LifeFeedFilters = {},
  now = new Date(),
): LifeFeedSnapshot {
  const normalizedFilters = normalizeLifeFeedFilters(filters);
  const filteredItems = allFeed.filter((item) =>
    matchesLifeFeedFilters(item, normalizedFilters, now),
  );

  const groupedFeed = groupFeedByDate(filteredItems);
  const weeklyRecap = calculateWeeklyRecap(allFeed, now);

  return {
    totalItems: allFeed.length,
    filteredTotal: filteredItems.length,
    groupedFeed,
    weeklyRecap,
    appliedFilters: normalizedFilters,
    periodLabel: describeLifeFeedPeriod(normalizedFilters.period),
  };
}

function normalizeLifeFeedFilters(filters: LifeFeedFilters) {
  const kind =
    filters.kind === "activity" ||
    filters.kind === "finance" ||
    filters.kind === "reminder" ||
    filters.kind === "all"
      ? filters.kind
      : "all";

  const period =
    filters.period === "this-week" ||
    filters.period === "this-month" ||
    filters.period === "last-30-days" ||
    filters.period === "all"
      ? filters.period
      : "all";

  return {
    query: filters.query?.trim() ?? "",
    kind,
    period,
  };
}

function matchesLifeFeedFilters(
  item: LifeFeedItem,
  filters: ReturnType<typeof normalizeLifeFeedFilters>,
  now: Date,
) {
  if (filters.query) {
    const haystack = `${item.title} ${item.subtitle}`.toLowerCase();
    if (!haystack.includes(filters.query.toLowerCase())) {
      return false;
    }
  }

  if (filters.kind !== "all" && item.kind !== filters.kind) {
    return false;
  }

  const itemDate = new Date(item.occurredAt);

  if (filters.period === "this-week") {
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 7);
    if (itemDate < weekStart) return false;
  }

  if (filters.period === "this-month") {
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    if (itemDate < monthStart) return false;
  }

  if (filters.period === "last-30-days") {
    const last30 = new Date(now);
    last30.setDate(last30.getDate() - 30);
    if (itemDate < last30) return false;
  }

  return true;
}

function groupFeedByDate(items: LifeFeedItem[]): GroupedFeed[] {
  const groupMap = new Map<string, LifeFeedItem[]>();

  for (const item of items) {
    const date = new Date(item.occurredAt);
    const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const existing = groupMap.get(dateKey) ?? [];
    existing.push(item);
    groupMap.set(dateKey, existing);
  }

  return [...groupMap.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([dateKey, dateItems]) => ({
      date: dateKey,
      dateLabel: formatDateLabel(dateKey, new Date()),
      items: dateItems.sort(
        (a, b) =>
          new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
      ),
    }));
}

function formatDateLabel(dateKey: string, now: Date): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.getTime() === today.getTime()) return "Hari Ini";
  if (date.getTime() === yesterday.getTime()) return "Kemarin";

  return date.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function calculateWeeklyRecap(
  allFeed: LifeFeedItem[],
  now: Date,
): WeeklyRecap {
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - 7);

  const weekItems = allFeed.filter(
    (item) => new Date(item.occurredAt) >= weekStart,
  );

  const activities = weekItems.filter((item) => item.kind === "activity");
  const finance = weekItems.filter((item) => item.kind === "finance");
  const reminders = weekItems.filter((item) => item.kind === "reminder");

  const activityCounts = new Map<string, number>();
  for (const item of activities) {
    const cat = item.subtitle || "lainnya";
    activityCounts.set(cat, (activityCounts.get(cat) ?? 0) + 1);
  }
  const topActivity = [...activityCounts.entries()].sort(
    ([, a], [, b]) => b - a,
  )[0]?.[0] ?? null;

  const financeCounts = new Map<string, number>();
  for (const item of finance) {
    const cat = item.subtitle.split("•")[0]?.trim() || "lainnya";
    financeCounts.set(cat, (financeCounts.get(cat) ?? 0) + 1);
  }
  const topFinanceCategory = [...financeCounts.entries()].sort(
    ([, a], [, b]) => b - a,
  )[0]?.[0] ?? null;

  return {
    totalEvents: weekItems.length,
    activities: activities.length,
    financeTransactions: finance.length,
    reminders: reminders.length,
    topActivity,
    topFinanceCategory,
  };
}

function describeLifeFeedPeriod(
  period: "this-week" | "this-month" | "last-30-days" | "all",
) {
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

export async function getDashboardSnapshot(): Promise<DashboardSnapshot> {
  const recentFeed = await getLifeFeed(8);

  if (!hasSupabaseConfigured()) {
    return {
      incomeThisMonth: 0,
      expenseThisMonth: 0,
      netThisMonth: 0,
      activityCountThisWeek: 0,
      topExpenseCategories: [],
      activityBreakdown: [],
      totalMemories: 0,
      pinnedMemories: 0,
      aiGeneratedMemories: 0,
      upcomingReminders: [],
      recentFeed,
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      incomeThisMonth: 0,
      expenseThisMonth: 0,
      netThisMonth: 0,
      activityCountThisWeek: 0,
      topExpenseCategories: [],
      activityBreakdown: [],
      totalMemories: 0,
      pinnedMemories: 0,
      aiGeneratedMemories: 0,
      upcomingReminders: [],
      recentFeed,
    };
  }

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - 7);

  const [financeResult, activitiesResult, remindersResult, memoriesResult] =
    await Promise.all([
      supabase
        .from("finance_entries")
        .select("kind, amount, category")
        .eq("user_id", user.id)
        .gte("happened_at", monthStart),
      supabase
        .from("activity_logs")
        .select("id, category")
        .eq("user_id", user.id)
        .gte("happened_at", weekStart.toISOString()),
      supabase
        .from("reminders")
        .select("id, title, due_at")
        .eq("user_id", user.id)
        .in("status", ["pending", "scheduled"])
        .gte("due_at", now.toISOString())
        .order("due_at", { ascending: true })
        .limit(5),
      supabase
        .from("memories")
        .select("id, is_pinned, source")
        .eq("user_id", user.id)
        .is("archived_at", null),
    ]);

  const financeRows = financeResult.data ?? [];
  const incomeThisMonth = financeRows
    .filter((item) => item.kind === "income")
    .reduce((total, item) => total + Number(item.amount), 0);
  const expenseThisMonth = financeRows
    .filter((item) => item.kind === "expense")
    .reduce((total, item) => total + Number(item.amount), 0);

  const topExpenseCategories = buildTopExpenseCategories(
    financeRows.filter((item) => item.kind === "expense"),
  );

  const activityRows = activitiesResult.data ?? [];
  const activityBreakdown = buildActivityBreakdown(activityRows);

  const memoryRows = memoriesResult.data ?? [];

  return {
    incomeThisMonth,
    expenseThisMonth,
    netThisMonth: incomeThisMonth - expenseThisMonth,
    activityCountThisWeek: activityRows.length,
    topExpenseCategories,
    activityBreakdown,
    totalMemories: memoryRows.length,
    pinnedMemories: memoryRows.filter((row) => row.is_pinned).length,
    aiGeneratedMemories: memoryRows.filter((row) => row.source === "ai").length,
    upcomingReminders: (remindersResult.data ?? []).map((item) => ({
      id: item.id,
      title: item.title,
      dueAt: item.due_at,
    })),
    recentFeed,
  };
}

function buildTopExpenseCategories(
  expenses: Array<{ category: string | null; amount: number | string }>,
) {
  const categoryMap = new Map<string, { total: number; count: number }>();

  for (const expense of expenses) {
    const category = expense.category ?? "lainnya";
    const existing = categoryMap.get(category) ?? { total: 0, count: 0 };
    existing.total += Number(expense.amount);
    existing.count += 1;
    categoryMap.set(category, existing);
  }

  return [...categoryMap.entries()]
    .map(([category, data]) => ({
      category,
      total: data.total,
      count: data.count,
    }))
    .sort((left, right) => right.total - left.total)
    .slice(0, 5);
}

function buildActivityBreakdown(
  activities: Array<{ category: string | null }>,
) {
  const categoryMap = new Map<string, number>();

  for (const activity of activities) {
    const category = activity.category ?? "lainnya";
    categoryMap.set(category, (categoryMap.get(category) ?? 0) + 1);
  }

  return [...categoryMap.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((left, right) => right.count - left.count)
    .slice(0, 5);
}

async function persistStructuredRecord(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
  conversationId: string,
  extracted: ExtractedRecord,
  rawInput: string,
) {
  if (extracted.intent === "expense" || extracted.intent === "income") {
    const { error } = await supabase.from("finance_entries").insert({
      user_id: userId,
      conversation_id: conversationId,
      source: "ai",
      kind: extracted.finance?.kind,
      category: extracted.finance?.category,
      description: extracted.finance?.description,
      amount: extracted.finance?.amount,
      happened_at: extracted.happenedAtIso,
      raw_input: rawInput,
      metadata: extracted.structuredPayload,
    });

    if (error) {
      throw new Error(error.message);
    }

    return `${extracted.finance?.kind === "income" ? "Income" : "Expense"} ${formatRupiah(extracted.finance?.amount ?? 0)}`;
  }

  if (extracted.intent === "activity") {
    const { error } = await supabase.from("activity_logs").insert({
      user_id: userId,
      source: "ai",
      title: extracted.title,
      category: extracted.activity?.category,
      note: extracted.activity?.note,
      duration_minutes: extracted.activity?.durationMinutes,
      distance_km: extracted.activity?.distanceKm,
      happened_at: extracted.happenedAtIso,
      metadata: extracted.structuredPayload,
    });

    if (error) {
      throw new Error(error.message);
    }

    return `Aktivitas ${extracted.title}`;
  }

  if (extracted.intent === "reminder") {
    const { error } = await supabase.from("reminders").insert({
      user_id: userId,
      title: extracted.reminder?.title,
      details: extracted.reminder?.details,
      due_at: extracted.reminder?.dueAtIso,
      source: "ai",
      metadata: extracted.structuredPayload,
    });

    if (error) {
      throw new Error(error.message);
    }

    return `Reminder ${extracted.reminder?.title} pada ${formatDateTime(extracted.reminder?.dueAtIso ?? extracted.happenedAtIso)}`;
  }

  return "Percakapan tersimpan tanpa record turunan.";
}

async function getRelevantMemoriesForChat(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
  input: string,
) {
  const { data } = await supabase
    .from("memories")
    .select("id, title, content, kind, source, is_pinned, relevance_score, created_at, updated_at")
    .eq("user_id", userId)
    .is("archived_at", null)
    .order("is_pinned", { ascending: false })
    .order("relevance_score", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(40);

  return retrieveRelevantMemories(
    (data ?? []) as Array<{
      id: string;
      title: string;
      content: string;
      kind: string;
      source: "ai" | "manual" | "imported" | "system";
      is_pinned: boolean;
      relevance_score: number | string;
      created_at: string;
      updated_at: string;
    }>,
    input,
  );
}

async function persistDerivedMemories(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
  extracted: ExtractedRecord,
  rawInput: string,
) {
  const drafts = deriveMemoriesFromRecord(extracted, rawInput);

  for (const draft of drafts) {
    const { data: existingMemory } = await supabase
      .from("memories")
      .select("id")
      .eq("user_id", userId)
      .eq("title", draft.title)
      .eq("content", draft.content)
      .eq("kind", draft.kind)
      .limit(1)
      .maybeSingle();

    if (existingMemory) {
      continue;
    }

    const { error } = await supabase.from("memories").insert({
      user_id: userId,
      title: draft.title,
      content: draft.content,
      kind: draft.kind,
      source: draft.source,
      is_pinned: draft.isPinned,
      relevance_score: draft.relevanceScore,
    });

    if (error) {
      throw new Error(error.message);
    }
  }
}
