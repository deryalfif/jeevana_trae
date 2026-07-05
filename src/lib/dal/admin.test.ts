import { describe, expect, it } from "vitest";

import { vi } from "vitest";

vi.mock("@/lib/safety/server-only", () => ({}));

import { buildAdminObservabilitySnapshot } from "./admin";

describe("buildAdminObservabilitySnapshot", () => {
  it("merangkum source, intent, dan error dari event AI terbaru", () => {
    const snapshot = buildAdminObservabilitySnapshot({
      totalEvents: 42,
      last24HoursEvents: 10,
      failedEvents: 2,
      profiles: [{ id: "user-1", full_name: "Jeevana Admin" }],
      sampleRows: [
        {
          id: "evt-1",
          user_id: "user-1",
          event_type: "extract_expense",
          status: "completed",
          model: "gpt-4o-mini",
          latency_ms: 820,
          input_excerpt: "Beli kopi 25 ribu",
          structured_payload: {
            source: "ai",
            entitySummary: "Expense Rp25.000",
          },
          error_message: null,
          created_at: "2026-06-27T10:00:00.000Z",
        },
        {
          id: "evt-2",
          user_id: "user-2",
          event_type: "extract_reminder",
          status: "completed",
          model: "heuristic-parser-v1",
          latency_ms: 45,
          input_excerpt: "Ingatkan saya bayar listrik tanggal 10",
          structured_payload: {
            source: "heuristic",
            relatedMemoryCount: 2,
            memoryInsight: "Saya memakai konteks komitmen terkait.",
          },
          error_message: "OpenAI timeout",
          created_at: "2026-06-27T10:02:00.000Z",
        },
      ],
    });

    expect(snapshot.totalEvents).toBe(42);
    expect(snapshot.last24HoursEvents).toBe(10);
    expect(snapshot.failedEvents).toBe(2);
    expect(snapshot.aiEventsInSample).toBe(1);
    expect(snapshot.heuristicEventsInSample).toBe(1);
    expect(snapshot.averageLatencyMs).toBe(433);
    expect(snapshot.eventsWithMemoryInSample).toBe(1);
    expect(snapshot.averageRelatedMemories).toBe(1);
    expect(snapshot.intentBreakdown[0]).toEqual({ intent: "expense", count: 1 });
    expect(snapshot.recentEvents[0]?.userLabel).toBe("Jeevana Admin");
    expect(snapshot.recentEvents[1]?.memoryInsight).toBe(
      "Saya memakai konteks komitmen terkait.",
    );
    expect(snapshot.recentEvents[1]?.relatedMemoryCount).toBe(2);
    expect(snapshot.recentFailures[0]?.source).toBe("heuristic");
  });
});
