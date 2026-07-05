import { describe, expect, it } from "vitest";
import { deriveMemoriesFromRecord } from "./derive";

describe("deriveMemoriesFromRecord", () => {
  it("membentuk memory draft dari reminder", () => {
    const drafts = deriveMemoriesFromRecord(
      {
        intent: "reminder",
        title: "Bayar listrik",
        summary: "Reminder dibuat untuk bayar listrik.",
        happenedAtIso: "2026-06-27T10:00:00.000Z",
        reminder: {
          title: "Bayar listrik",
          dueAtIso: "2026-07-10T02:00:00.000Z",
          details: "Tagihan bulanan",
        },
        structuredPayload: {},
      },
      "Ingatkan saya bayar listrik tanggal 10 jam 9",
    );

    expect(drafts).toHaveLength(1);
    expect(drafts[0]?.kind).toBe("reminder");
    expect(drafts[0]?.source).toBe("ai");
    expect(drafts[0]?.title).toContain("Bayar listrik");
  });

  it("tidak membentuk memory draft untuk intent unknown", () => {
    const drafts = deriveMemoriesFromRecord(
      {
        intent: "unknown",
        title: "Catatan belum terstruktur",
        summary: "Belum yakin dengan intent pesan.",
        happenedAtIso: "2026-06-27T10:00:00.000Z",
        structuredPayload: {},
      },
      "Halo Jeevana",
    );

    expect(drafts).toHaveLength(0);
  });
});
