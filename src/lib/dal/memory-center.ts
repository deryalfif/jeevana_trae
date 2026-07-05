import "@/lib/safety/server-only";
import { hasSupabaseConfigured } from "@/lib/env";
import { requireCompletedOnboarding } from "./auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  buildMemoryAuditEntry,
  type MemoryAuditEntry,
  type MemoryAuditAction,
} from "@/lib/memory/audit-log";

type MemoryRow = {
  id: string;
  title: string;
  content: string;
  kind: string;
  source: "ai" | "manual" | "imported" | "system";
  is_pinned: boolean;
  relevance_score: number | string;
  created_at: string;
  updated_at: string;
};

export type MemoryCenterFilters = {
  query?: string;
  kind?: string;
  source?: "ai" | "manual" | "imported" | "system";
  pinned?: "true" | "false";
};

export type MemoryCenterItem = {
  id: string;
  title: string;
  content: string;
  kind: string;
  source: "ai" | "manual" | "imported" | "system";
  isPinned: boolean;
  relevanceScore: number;
  createdAt: string;
  updatedAt: string;
};

export type MemoryCenterSnapshot = {
  totalMemories: number;
  pinnedCount: number;
  aiGeneratedCount: number;
  manualCount: number;
  kinds: Array<{
    kind: string;
    count: number;
  }>;
  availableKinds: string[];
  appliedFilters: {
    query: string;
    kind: string;
    source: string;
    pinned: string;
  };
  filteredTotal: number;
  pinnedMemories: MemoryCenterItem[];
  recentMemories: MemoryCenterItem[];
  recentAuditLog: MemoryAuditEntry[];
};

export async function getMemoryCenterSnapshot(
  filters: MemoryCenterFilters = {},
): Promise<MemoryCenterSnapshot> {
  if (!hasSupabaseConfigured()) {
    return emptyMemoryCenterSnapshot(filters);
  }

  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("memories")
    .select("id, title, content, kind, source, is_pinned, relevance_score, created_at, updated_at")
    .eq("user_id", session.user.id)
    .is("archived_at", null)
    .order("is_pinned", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(120);

  const { data: auditData } = await supabase
    .from("ai_events")
    .select("id, intent, summary, metadata, created_at")
    .eq("user_id", session.user.id)
    .eq("intent", "memory_audit")
    .order("created_at", { ascending: false })
    .limit(20);

  const auditLog: MemoryAuditEntry[] = (auditData ?? []).map((row) => ({
    memoryId: (row.metadata as Record<string, unknown>)?.memoryId as string ?? row.id,
    action: ((row.metadata as Record<string, unknown>)?.action as MemoryAuditAction) ?? "updated",
    details: row.summary ?? "",
    previousValues: (row.metadata as Record<string, unknown>)?.previousValues as Record<string, unknown>,
    newValues: (row.metadata as Record<string, unknown>)?.newValues as Record<string, unknown>,
    timestamp: row.created_at,
  }));

  return buildMemoryCenterSnapshot((data ?? []) as MemoryRow[], filters, auditLog);
}

export async function updateMemoryById(input: {
  memoryId: string;
  title: string;
  content: string;
  kind: string;
  relevanceScore: number;
}) {
  const supabase = await createSupabaseServerClient();
  const session = await requireCompletedOnboarding();

  const { data: current } = await supabase
    .from("memories")
    .select("title, content, kind, relevance_score")
    .eq("id", input.memoryId)
    .eq("user_id", session.user.id)
    .is("archived_at", null)
    .single();

  const { error } = await supabase
    .from("memories")
    .update({
      title: input.title,
      content: input.content,
      kind: input.kind,
      relevance_score: input.relevanceScore,
    })
    .eq("id", input.memoryId)
    .eq("user_id", session.user.id)
    .is("archived_at", null);

  if (error) {
    throw new Error(error.message);
  }

  await logMemoryAudit(supabase, session.user.id, {
    memoryId: input.memoryId,
    action: "updated",
    previousValues: current ?? {},
    newValues: {
      title: input.title,
      content: input.content,
      kind: input.kind,
      relevanceScore: input.relevanceScore,
    },
  });
}

export async function setMemoryPinnedState(input: {
  memoryId: string;
  isPinned: boolean;
}) {
  const supabase = await createSupabaseServerClient();
  const session = await requireCompletedOnboarding();

  const { error } = await supabase
    .from("memories")
    .update({
      is_pinned: input.isPinned,
    })
    .eq("id", input.memoryId)
    .eq("user_id", session.user.id)
    .is("archived_at", null);

  if (error) {
    throw new Error(error.message);
  }

  await logMemoryAudit(supabase, session.user.id, {
    memoryId: input.memoryId,
    action: input.isPinned ? "pinned" : "unpinned",
  });
}

export async function archiveMemoryById(memoryId: string) {
  const supabase = await createSupabaseServerClient();
  const session = await requireCompletedOnboarding();

  const { error } = await supabase
    .from("memories")
    .update({
      archived_at: new Date().toISOString(),
      is_pinned: false,
    })
    .eq("id", memoryId)
    .eq("user_id", session.user.id)
    .is("archived_at", null);

  if (error) {
    throw new Error(error.message);
  }

  await logMemoryAudit(supabase, session.user.id, {
    memoryId,
    action: "archived",
  });
}

export async function restoreMemoryById(memoryId: string) {
  const supabase = await createSupabaseServerClient();
  const session = await requireCompletedOnboarding();

  const { error } = await supabase
    .from("memories")
    .update({
      archived_at: null,
    })
    .eq("id", memoryId)
    .eq("user_id", session.user.id)
    .not("archived_at", "is", null);

  if (error) {
    throw new Error(error.message);
  }

  await logMemoryAudit(supabase, session.user.id, {
    memoryId,
    action: "restored",
  });
}

export async function deleteMemoryById(memoryId: string) {
  const supabase = await createSupabaseServerClient();
  const session = await requireCompletedOnboarding();

  const { error } = await supabase
    .from("memories")
    .delete()
    .eq("id", memoryId)
    .eq("user_id", session.user.id);

  if (error) {
    throw new Error(error.message);
  }

  await logMemoryAudit(supabase, session.user.id, {
    memoryId,
    action: "deleted",
  });
}

export function buildMemoryCenterSnapshot(
  rows: MemoryRow[],
  filters: MemoryCenterFilters = {},
  auditLog: MemoryAuditEntry[] = [],
): MemoryCenterSnapshot {
  const items = rows.map((row) => ({
    id: row.id,
    title: row.title,
    content: row.content,
    kind: row.kind,
    source: row.source,
    isPinned: row.is_pinned,
    relevanceScore: Number(row.relevance_score),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));

  const normalizedFilters = normalizeMemoryCenterFilters(filters);
  const availableKinds = [...new Set(items.map((item) => item.kind))].sort();
  const filteredItems = items.filter((item) => matchesMemoryFilters(item, normalizedFilters));

  const kindsMap = new Map<string, number>();
  for (const item of filteredItems) {
    kindsMap.set(item.kind, (kindsMap.get(item.kind) ?? 0) + 1);
  }

  return {
    totalMemories: items.length,
    pinnedCount: items.filter((item) => item.isPinned).length,
    aiGeneratedCount: items.filter((item) => item.source === "ai").length,
    manualCount: items.filter((item) => item.source === "manual").length,
    kinds: [...kindsMap.entries()]
      .map(([kind, count]) => ({ kind, count }))
      .sort((left, right) => right.count - left.count)
      .slice(0, 6),
    availableKinds,
    appliedFilters: normalizedFilters,
    filteredTotal: filteredItems.length,
    pinnedMemories: filteredItems.filter((item) => item.isPinned).slice(0, 6),
    recentMemories: filteredItems.slice(0, 18),
    recentAuditLog: auditLog,
  };
}

function emptyMemoryCenterSnapshot(filters: MemoryCenterFilters): MemoryCenterSnapshot {
  const normalizedFilters = normalizeMemoryCenterFilters(filters);

  return {
    totalMemories: 0,
    pinnedCount: 0,
    aiGeneratedCount: 0,
    manualCount: 0,
    kinds: [],
    availableKinds: [],
    appliedFilters: normalizedFilters,
    filteredTotal: 0,
    pinnedMemories: [],
    recentMemories: [],
    recentAuditLog: [],
  };
}

async function logMemoryAudit(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
  input: {
    memoryId: string;
    action: MemoryAuditAction;
    previousValues?: Record<string, unknown>;
    newValues?: Record<string, unknown>;
  },
) {
  const auditEntry = buildMemoryAuditEntry(input);

  await supabase.from("ai_events").insert({
    user_id: userId,
    intent: "memory_audit",
    summary: auditEntry.details,
    source: "system",
    metadata: {
      memoryId: input.memoryId,
      action: input.action,
      previousValues: input.previousValues,
      newValues: input.newValues,
    },
  });
}

function normalizeMemoryCenterFilters(filters: MemoryCenterFilters) {
  return {
    query: filters.query?.trim() ?? "",
    kind: filters.kind?.trim().toLowerCase() ?? "",
    source: filters.source?.trim().toLowerCase() ?? "",
    pinned: filters.pinned?.trim().toLowerCase() ?? "",
  };
}

function matchesMemoryFilters(
  item: MemoryCenterItem,
  filters: ReturnType<typeof normalizeMemoryCenterFilters>,
) {
  if (filters.query) {
    const searchable = `${item.title} ${item.content} ${item.kind} ${item.source}`.toLowerCase();
    if (!searchable.includes(filters.query.toLowerCase())) {
      return false;
    }
  }

  if (filters.kind && item.kind.toLowerCase() !== filters.kind) {
    return false;
  }

  if (filters.source && item.source.toLowerCase() !== filters.source) {
    return false;
  }

  if (filters.pinned === "true" && !item.isPinned) {
    return false;
  }

  if (filters.pinned === "false" && item.isPinned) {
    return false;
  }

  return true;
}
