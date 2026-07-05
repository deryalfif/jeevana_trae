import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/safety/server-only", () => ({}));

vi.mock("./openai", () => ({
  createOpenAIChatCompletion: vi.fn(),
}));

describe("extractWithAI", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    delete process.env.OPENAI_API_KEY;
  });

  it("fallback ke heuristic saat OpenAI tidak tersedia", async () => {
    const { extractWithAI } = await import("./ai-extract");

    const result = await extractWithAI("Beli kopi susu 25 ribu.");

    expect(result.source).toBe("heuristic");
    expect(result.model).toBe("heuristic-parser-v1");
    expect(result.record.intent).toBe("expense");
    expect(result.record.finance?.amount).toBe(25_000);
  });

  it("menyertakan konteks memori saat ekstraksi AI dipakai", async () => {
    process.env.OPENAI_API_KEY = "test-key";

    const { createOpenAIChatCompletion } = await import("./openai");
    vi.mocked(createOpenAIChatCompletion).mockResolvedValue({
      choices: [
        {
          message: {
            function_call: {
              arguments: JSON.stringify({
                intent: "reminder",
                title: "Bayar listrik",
                summary: "Reminder pembayaran listrik.",
                happenedAtIso: "2026-06-27T10:00:00.000Z",
                reminder: {
                  title: "Bayar listrik",
                  dueAtIso: "2026-07-10T02:00:00.000Z",
                  details: "Tagihan bulanan",
                },
              }),
            },
          },
        },
      ],
    } as never);

    const { extractWithAI } = await import("./ai-extract");

    await extractWithAI("Ingatkan saya bayar listrik tanggal 10", {
      memoryContext:
        "1. [reminder] Komitmen: Bayar listrik\nKonten: Pengguna rutin membayar listrik tiap tanggal 10\nAlasan relevan: kata cocok: bayar, listrik",
    });

    expect(createOpenAIChatCompletion).toHaveBeenCalledTimes(1);
    expect(vi.mocked(createOpenAIChatCompletion).mock.calls[0]?.[0].messages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          role: "system",
          content: expect.stringContaining("Konteks memori terkait pengguna"),
        }),
      ]),
    );
  });
});
