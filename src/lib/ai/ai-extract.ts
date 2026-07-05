import "@/lib/safety/server-only";
import { z } from "zod";
import { env } from "@/lib/env";
import { createOpenAIChatCompletion } from "./openai";
import {
  extractLifeRecord,
  type ExtractedRecord,
  type ExtractedIntent,
} from "./extract";

const EXTRACTION_SYSTEM_PROMPT = `Kamu adalah asisten AI yang membantu pengguna mencatat kehidupan sehari-hari dalam bahasa Indonesia.

Tugasmu adalah mengekstrak informasi terstruktur dari pesan pengguna dan mengembalikannya dalam format JSON yang konsisten.

Intent yang didukung:
- expense: pengeluaran (contoh: "Beli kopi 25 ribu", "Bayar listrik 150rb")
- income: pemasukan (contoh: "Gajian 5 juta", "Project freelance dibayar 2 juta")
- activity: aktivitas (contoh: "Jogging 5 km", "Baca buku 30 menit", "Meeting dengan tim")
- reminder: pengingat (contoh: "Ingatkan saya bayar listrik tanggal 10", "Reminder meeting besok jam 9")
- unknown: tidak terdeteksi

Untuk expense/income, ekstrak:
- amount: jumlah uang dalam Rupiah (angka saja)
- category: kategori (contoh: "makanan", "transportasi", "gaji", "freelance")
- description: deskripsi singkat

Untuk activity, ekstrak:
- category: kategori aktivitas
- durationMinutes: durasi dalam menit jika disebutkan
- distanceKm: jarak dalam km jika disebutkan
- note: catatan tambahan

Untuk reminder, ekstrak:
- title: judul reminder
- dueAtIso: tanggal/waktu dalam format ISO jika bisa diinferensi
- details: detail tambahan

Selalu gunakan bahasa Indonesia untuk field yang bersifat teks.

Jika tersedia konteks memori pengguna, gunakan hanya sebagai bantuan untuk disambiguasi kategori, kebiasaan, atau komitmen yang berulang.
Jangan mengarang fakta baru dari memori bila pesan pengguna tidak mendukungnya.
Prioritaskan fakta eksplisit dari pesan terbaru pengguna dibanding memori lama.`;

const EXTRACTION_FUNCTION = {
  name: "extract_life_record",
  description: "Ekstrak informasi terstruktur dari pesan pengguna",
  parameters: {
    type: "object",
    properties: {
      intent: {
        type: "string",
        enum: ["expense", "income", "activity", "reminder", "unknown"],
        description: "Intent yang terdeteksi",
      },
      title: {
        type: "string",
        description: "Judul singkat untuk record ini",
      },
      summary: {
        type: "string",
        description: "Ringkasan dalam 1-2 kalimat",
      },
      happenedAtIso: {
        type: "string",
        description: "Tanggal/waktu kejadian dalam format ISO",
      },
      finance: {
        type: "object",
        properties: {
          kind: {
            type: "string",
            enum: ["expense", "income"],
          },
          amount: {
            type: "number",
            description: "Jumlah dalam Rupiah",
          },
          category: {
            type: "string",
            description: "Kategori transaksi",
          },
          description: {
            type: "string",
            description: "Deskripsi transaksi",
          },
        },
        required: ["kind", "amount", "category", "description"],
      },
      activity: {
        type: "object",
        properties: {
          category: {
            type: "string",
            description: "Kategori aktivitas",
          },
          durationMinutes: {
            type: "number",
            description: "Durasi dalam menit",
          },
          distanceKm: {
            type: "number",
            description: "Jarak dalam kilometer",
          },
          note: {
            type: "string",
            description: "Catatan tambahan",
          },
        },
        required: ["category"],
      },
      reminder: {
        type: "object",
        properties: {
          title: {
            type: "string",
            description: "Judul reminder",
          },
          details: {
            type: "string",
            description: "Detail reminder",
          },
          dueAtIso: {
            type: "string",
            description: "Tanggal/waktu jatuh tempo dalam format ISO",
          },
        },
        required: ["title", "dueAtIso"],
      },
    },
    required: ["intent", "title", "summary", "happenedAtIso"],
  },
};

const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";
const HEURISTIC_MODEL = "heuristic-parser-v1";

const extractionResultSchema = z.object({
  intent: z.enum(["expense", "income", "activity", "reminder", "unknown"]),
  title: z.string().min(1),
  summary: z.string().min(1),
  happenedAtIso: z.string().min(1),
  finance: z
    .object({
      kind: z.enum(["expense", "income"]).optional(),
      amount: z.number().positive().optional(),
      category: z.string().min(1).optional(),
      description: z.string().min(1).optional(),
    })
    .optional(),
  activity: z
    .object({
      category: z.string().min(1).optional(),
      durationMinutes: z.number().nonnegative().optional(),
      distanceKm: z.number().nonnegative().optional(),
      note: z.string().min(1).optional(),
    })
    .optional(),
  reminder: z
    .object({
      title: z.string().min(1).optional(),
      details: z.string().min(1).optional(),
      dueAtIso: z.string().min(1).optional(),
    })
    .optional(),
});

export type AIExtractionResult = {
  success: boolean;
  source: "ai" | "heuristic";
  record: ExtractedRecord;
  latencyMs: number;
  model: string;
  error?: string;
};

type ExtractWithAIOptions = {
  now?: Date;
  memoryContext?: string;
};

export async function extractWithAI(
  input: string,
  options: ExtractWithAIOptions = {},
): Promise<AIExtractionResult> {
  const now = options.now ?? new Date();
  const start = Date.now();
  const fallbackRecord = extractLifeRecord(input, now);

  if (!env.OPENAI_API_KEY) {
    return {
      success: true,
      source: "heuristic",
      record: fallbackRecord,
      latencyMs: Date.now() - start,
      model: HEURISTIC_MODEL,
    };
  }

  try {
    const model = env.OPENAI_MODEL ?? DEFAULT_OPENAI_MODEL;
    const response = await createOpenAIChatCompletion({
      model,
      messages: [
        { role: "system", content: EXTRACTION_SYSTEM_PROMPT },
        ...(options.memoryContext
          ? [
              {
                role: "system" as const,
                content:
                  "Konteks memori terkait pengguna yang boleh dipakai hanya untuk disambiguasi:\n\n" +
                  options.memoryContext,
              },
            ]
          : []),
        { role: "user", content: input },
      ],
      functions: [EXTRACTION_FUNCTION],
      function_call: { name: "extract_life_record" },
      temperature: 0.1,
      max_tokens: 500,
    });

    if (!response?.choices?.length) {
      throw new Error("OpenAI tidak mengembalikan choice untuk ekstraksi");
    }

    const message = response.choices[0]?.message;
    const functionCall = message?.function_call;

    if (!functionCall?.arguments) {
      throw new Error("AI tidak mengembalikan hasil ekstraksi");
    }

    const parsed = extractionResultSchema.parse(JSON.parse(functionCall.arguments));
    const record = coerceAIRecord(parsed, fallbackRecord);

    return {
      success: true,
      source: "ai",
      record,
      latencyMs: Date.now() - start,
      model,
    };
  } catch (error) {
    return {
      success: true,
      source: "heuristic",
      record: fallbackRecord,
      latencyMs: Date.now() - start,
      model: HEURISTIC_MODEL,
      error: error instanceof Error ? error.message : "AI extraction failed",
    };
  }
}

function coerceAIRecord(
  parsed: z.infer<typeof extractionResultSchema>,
  fallbackRecord: ExtractedRecord,
): ExtractedRecord {
  const intent = parsed.intent as ExtractedIntent;

  return {
    intent,
    title: fallbackText(parsed.title, fallbackRecord.title) ?? fallbackRecord.title,
    summary: fallbackText(parsed.summary, fallbackRecord.summary) ?? fallbackRecord.summary,
    happenedAtIso:
      normalizeIso(parsed.happenedAtIso, fallbackRecord.happenedAtIso) ??
      fallbackRecord.happenedAtIso,
    finance:
      intent === "expense" || intent === "income"
        ? normalizeFinance(parsed.finance, intent, fallbackRecord.finance)
        : undefined,
    activity:
      intent === "activity"
        ? normalizeActivity(parsed.activity, fallbackRecord.activity)
        : undefined,
    reminder:
      intent === "reminder"
        ? normalizeReminder(parsed.reminder, fallbackRecord.reminder)
        : undefined,
    structuredPayload: parsed,
  };
}

function normalizeFinance(
  finance: z.infer<typeof extractionResultSchema>["finance"],
  intent: "expense" | "income",
  fallbackFinance?: ExtractedRecord["finance"],
): ExtractedRecord["finance"] {
  if (!finance) {
    return fallbackFinance;
  }

  const amount = Number.isFinite(finance.amount) ? Number(finance.amount) : fallbackFinance?.amount;
  const category = fallbackText(finance.category, fallbackFinance?.category);
  const description = fallbackText(finance.description, fallbackFinance?.description);

  if (!amount || !category || !description) {
    return fallbackFinance;
  }

  return {
    kind: intent,
    amount,
    category,
    description,
  };
}

function normalizeActivity(
  activity: z.infer<typeof extractionResultSchema>["activity"],
  fallbackActivity?: ExtractedRecord["activity"],
): ExtractedRecord["activity"] {
  if (!activity) {
    return fallbackActivity;
  }

  const category = fallbackText(activity.category, fallbackActivity?.category);
  if (!category) {
    return fallbackActivity;
  }

  return {
    category,
    durationMinutes:
      typeof activity.durationMinutes === "number"
        ? activity.durationMinutes
        : fallbackActivity?.durationMinutes,
    distanceKm:
      typeof activity.distanceKm === "number"
        ? activity.distanceKm
        : fallbackActivity?.distanceKm,
    note: fallbackText(activity.note, fallbackActivity?.note),
  };
}

function normalizeReminder(
  reminder: z.infer<typeof extractionResultSchema>["reminder"],
  fallbackReminder?: ExtractedRecord["reminder"],
): ExtractedRecord["reminder"] {
  if (!reminder) {
    return fallbackReminder;
  }

  const title = fallbackText(reminder.title, fallbackReminder?.title);
  const dueAtIso = normalizeIso(reminder.dueAtIso, fallbackReminder?.dueAtIso);

  if (!title || !dueAtIso) {
    return fallbackReminder;
  }

  return {
    title,
    details: fallbackText(reminder.details, fallbackReminder?.details),
    dueAtIso,
  };
}

function fallbackText(value: string | undefined, fallback?: string) {
  const normalized = value?.trim();
  return normalized && normalized.length > 0 ? normalized : fallback;
}

function normalizeIso(value: string | undefined, fallback?: string) {
  if (!value) {
    return fallback;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date.toISOString();
}
