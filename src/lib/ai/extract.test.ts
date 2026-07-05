import { describe, expect, it } from "vitest";
import { buildAssistantReply, extractLifeRecord } from "./extract";

describe("extractLifeRecord", () => {
  it("mengenali pengeluaran sederhana", () => {
    const record = extractLifeRecord("Beli kopi susu 25 ribu.");

    expect(record.intent).toBe("expense");
    expect(record.finance?.amount).toBe(25_000);
    expect(record.finance?.category).toBe("food_beverage");
  });

  it("mengenali pemasukan freelance", () => {
    const record = extractLifeRecord("Project freelance dibayar 2 juta.");

    expect(record.intent).toBe("income");
    expect(record.finance?.amount).toBe(2_000_000);
    expect(record.finance?.category).toBe("freelance");
  });

  it("mengenali aktivitas jogging beserta durasi dan jarak", () => {
    const record = extractLifeRecord("Hari ini jogging 5 km selama 45 menit.");

    expect(record.intent).toBe("activity");
    expect(record.activity?.distanceKm).toBe(5);
    expect(record.activity?.durationMinutes).toBe(45);
  });

  it("mengenali reminder dengan tanggal", () => {
    const record = extractLifeRecord(
      "Ingatkan saya bayar listrik tanggal 10 jam 9.",
      new Date("2026-06-26T10:00:00.000Z"),
    );

    expect(record.intent).toBe("reminder");
    expect(record.reminder?.title.toLowerCase()).toContain("bayar listrik");
    expect(record.reminder?.dueAtIso).toBeTruthy();
  });

  it("membangun balasan asisten yang relevan", () => {
    const record = extractLifeRecord("Beli kopi 25 ribu.");
    const reply = buildAssistantReply(record);

    expect(reply.toLowerCase()).toContain("pengeluaran");
    expect(reply).toContain("Rp");
  });
});
