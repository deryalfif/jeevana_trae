import "@/lib/safety/server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdminRole } from "./auth";

type RawAIEventRow = {
  id: string;
  user_id: string | null;
  event_type: string;
  status: string;
  model: string | null;
  latency_ms: number | null;
  input_excerpt: string | null;
  structured_payload: Record<string, unknown> | null;
  error_message: string | null;
  created_at: string;
};

type RawProfileRow = {
  id: string;
  full_name: string | null;
};

export type AdminAIEventItem = {
  id: string;
  createdAt: string;
  userId: string | null;
  userLabel: string;
  eventType: string;
  status: string;
  model: string | null;
  source: "ai" | "heuristic" | "unknown";
  intent: string;
  latencyMs: number | null;
  inputExcerpt: string | null;
  entitySummary: string | null;
  memoryInsight: string | null;
  relatedMemoryCount: number;
  errorMessage: string | null;
};

export type AdminObservabilitySnapshot = {
  totalEvents: number;
  last24HoursEvents: number;
  failedEvents: number;
  aiEventsInSample: number;
  heuristicEventsInSample: number;
  eventsWithMemoryInSample: number;
  averageRelatedMemories: number;
  averageLatencyMs: number;
  sourceBreakdown: Array<{
    label: string;
    count: number;
  }>;
  intentBreakdown: Array<{
    intent: string;
    count: number;
  }>;
  recentFailures: AdminAIEventItem[];
  recentEvents: AdminAIEventItem[];
};

const EVENT_SAMPLE_SIZE = 120;
const RECENT_FAILURE_LIMIT = 6;

export async function getAdminObservabilitySnapshot(): Promise<AdminObservabilitySnapshot> {
  await requireAdminRole();

  const supabase = await createSupabaseServerClient();
  const since = new Date();
  since.setHours(since.getHours() - 24);
  const sinceIso = since.toISOString();

  const [sampleResult, profilesResult, totalResult, last24Result, failedResult] =
    await Promise.all([
      supabase
        .from("ai_events")
        .select(
          "id, user_id, event_type, status, model, latency_ms, input_excerpt, structured_payload, error_message, created_at",
        )
        .order("created_at", { ascending: false })
        .limit(EVENT_SAMPLE_SIZE),
      supabase.from("profiles").select("id, full_name"),
      supabase.from("ai_events").select("id", { count: "exact", head: true }),
      supabase
        .from("ai_events")
        .select("id", { count: "exact", head: true })
        .gte("created_at", sinceIso),
      supabase
        .from("ai_events")
        .select("id", { count: "exact", head: true })
        .not("error_message", "is", null),
    ]);

  const sampleRows = (sampleResult.data ?? []) as RawAIEventRow[];
  const profiles = (profilesResult.data ?? []) as RawProfileRow[];

  return buildAdminObservabilitySnapshot({
    sampleRows,
    profiles,
    totalEvents: totalResult.count ?? 0,
    last24HoursEvents: last24Result.count ?? 0,
    failedEvents: failedResult.count ?? 0,
  });
}

export function buildAdminObservabilitySnapshot(input: {
  sampleRows: RawAIEventRow[];
  profiles: RawProfileRow[];
  totalEvents: number;
  last24HoursEvents: number;
  failedEvents: number;
}): AdminObservabilitySnapshot {
  const profileMap = new Map(input.profiles.map((profile) => [profile.id, profile.full_name]));

  const recentEvents = input.sampleRows.map((row) => mapAdminAIEventItem(row, profileMap));
  const recentFailures = recentEvents
    .filter((event) => event.errorMessage || event.status !== "completed")
    .slice(0, RECENT_FAILURE_LIMIT);

  const aiEventsInSample = recentEvents.filter((event) => event.source === "ai").length;
  const heuristicEventsInSample = recentEvents.filter(
    (event) => event.source === "heuristic",
  ).length;
  const eventsWithMemoryInSample = recentEvents.filter(
    (event) => event.relatedMemoryCount > 0 || event.memoryInsight,
  ).length;
  const averageRelatedMemories = computeAverageRelatedMemories(recentEvents);
  const averageLatencyMs = computeAverageLatency(recentEvents);

  return {
    totalEvents: input.totalEvents,
    last24HoursEvents: input.last24HoursEvents,
    failedEvents: input.failedEvents,
    aiEventsInSample,
    heuristicEventsInSample,
    eventsWithMemoryInSample,
    averageRelatedMemories,
    averageLatencyMs,
    sourceBreakdown: buildBreakdown([
      { label: "AI", count: aiEventsInSample },
      { label: "Heuristic", count: heuristicEventsInSample },
      {
        label: "Unknown",
        count: recentEvents.filter((event) => event.source === "unknown").length,
      },
    ]),
    intentBreakdown: buildIntentBreakdown(recentEvents),
    recentFailures,
    recentEvents: recentEvents.slice(0, 12),
  };
}

function mapAdminAIEventItem(
  row: RawAIEventRow,
  profileMap: Map<string, string | null>,
): AdminAIEventItem {
  const source = inferSource(row);
  const payload = row.structured_payload ?? {};
  const entitySummary = getStringValue(payload.entitySummary);
  const memoryInsight = getStringValue(payload.memoryInsight);
  const relatedMemoryCount = getNumberValue(payload.relatedMemoryCount) ?? 0;
  const profileName = row.user_id ? profileMap.get(row.user_id) : null;

  return {
    id: row.id,
    createdAt: row.created_at,
    userId: row.user_id,
    userLabel: profileName?.trim() || formatUserLabel(row.user_id),
    eventType: row.event_type,
    status: row.status,
    model: row.model,
    source,
    intent: row.event_type.replace(/^extract_/, ""),
    latencyMs: row.latency_ms,
    inputExcerpt: row.input_excerpt,
    entitySummary,
    memoryInsight,
    relatedMemoryCount,
    errorMessage: row.error_message,
  };
}

function inferSource(row: RawAIEventRow): "ai" | "heuristic" | "unknown" {
  const payloadSource = getStringValue(row.structured_payload?.source);
  if (payloadSource === "ai" || payloadSource === "heuristic") {
    return payloadSource;
  }

  if (row.model === "heuristic-parser-v1") {
    return "heuristic";
  }

  return row.model ? "ai" : "unknown";
}

function buildIntentBreakdown(events: AdminAIEventItem[]) {
  const counts = new Map<string, number>();

  for (const event of events) {
    const key = event.intent || "unknown";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([intent, count]) => ({ intent, count }))
    .sort((left, right) => right.count - left.count)
    .slice(0, 6);
}

function buildBreakdown(items: Array<{ label: string; count: number }>) {
  return items.filter((item) => item.count > 0).sort((left, right) => right.count - left.count);
}

function computeAverageLatency(events: AdminAIEventItem[]) {
  const latencies = events
    .map((event) => event.latencyMs)
    .filter((value): value is number => typeof value === "number" && value >= 0);

  if (latencies.length === 0) {
    return 0;
  }

  return Math.round(latencies.reduce((total, value) => total + value, 0) / latencies.length);
}

function computeAverageRelatedMemories(events: AdminAIEventItem[]) {
  const counts = events
    .map((event) => event.relatedMemoryCount)
    .filter((value) => typeof value === "number" && value >= 0);

  if (counts.length === 0) {
    return 0;
  }

  return Number((counts.reduce((total, value) => total + value, 0) / counts.length).toFixed(1));
}

function getStringValue(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function getNumberValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function formatUserLabel(userId: string | null) {
  if (!userId) {
    return "Sistem";
  }

  return `User ${userId.slice(0, 8)}`;
}
