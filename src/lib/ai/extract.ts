export type ExtractedIntent =
  | "expense"
  | "income"
  | "activity"
  | "reminder"
  | "unknown";

export type ExtractedRecord = {
  intent: ExtractedIntent;
  title: string;
  summary: string;
  happenedAtIso: string;
  finance?: {
    kind: "expense" | "income";
    amount: number;
    category: string;
    description: string;
  };
  activity?: {
    category: string;
    durationMinutes?: number;
    distanceKm?: number;
    note?: string;
  };
  reminder?: {
    title: string;
    details?: string;
    dueAtIso: string;
  };
  structuredPayload: Record<string, unknown>;
};

const expenseKeywords = [
  "beli",
  "bayar",
  "jajan",
  "pesan",
  "ngopi",
  "makan",
];

const incomeKeywords = [
  "dibayar",
  "gajian",
  "gaji",
  "pemasukan",
  "income",
  "freelance",
  "bonus",
  "masuk",
];

const activityKeywords = [
  "jogging",
  "lari",
  "olahraga",
  "berjalan",
  "jalan kaki",
  "membaca",
  "baca",
  "belajar",
  "meeting",
  "rapat",
  "kerja",
  "gym",
];

const reminderKeywords = ["ingatkan", "reminder", "ingat", "besok", "tanggal"];

export function extractLifeRecord(input: string, now = new Date()): ExtractedRecord {
  const normalized = input.trim();
  const lower = normalized.toLowerCase();
  const happenedAt = inferDate(lower, now);

  if (looksLikeReminder(lower)) {
    const reminderTitle = sanitizeReminderTitle(normalized);
    const dueAt = inferReminderDueDate(lower, now);

    return {
      intent: "reminder",
      title: reminderTitle,
      summary: `Reminder dibuat untuk ${reminderTitle}.`,
      happenedAtIso: now.toISOString(),
      reminder: {
        title: reminderTitle,
        details: normalized,
        dueAtIso: dueAt.toISOString(),
      },
      structuredPayload: {
        dueAtIso: dueAt.toISOString(),
        raw: normalized,
      },
    };
  }

  const amount = parseCurrencyAmount(lower);

  if (amount && looksLikeIncome(lower)) {
    const description = extractFinanceDescription(normalized, "income");

    return {
      intent: "income",
      title: description,
      summary: `Pemasukan ${formatRupiah(amount)} dicatat.`,
      happenedAtIso: happenedAt.toISOString(),
      finance: {
        kind: "income",
        amount,
        category: inferIncomeCategory(lower),
        description,
      },
      structuredPayload: {
        amount,
        category: inferIncomeCategory(lower),
      },
    };
  }

  if (amount && looksLikeExpense(lower)) {
    const description = extractFinanceDescription(normalized, "expense");

    return {
      intent: "expense",
      title: description,
      summary: `Pengeluaran ${formatRupiah(amount)} dicatat.`,
      happenedAtIso: happenedAt.toISOString(),
      finance: {
        kind: "expense",
        amount,
        category: inferExpenseCategory(lower),
        description,
      },
      structuredPayload: {
        amount,
        category: inferExpenseCategory(lower),
      },
    };
  }

  if (looksLikeActivity(lower)) {
    const durationMinutes = parseDurationMinutes(lower);
    const distanceKm = parseDistanceKm(lower);
    const category = inferActivityCategory(lower);
    const title = toTitleCase(category);

    return {
      intent: "activity",
      title,
      summary: `Aktivitas ${title.toLowerCase()} berhasil dicatat.`,
      happenedAtIso: happenedAt.toISOString(),
      activity: {
        category,
        durationMinutes,
        distanceKm,
        note: normalized,
      },
      structuredPayload: {
        durationMinutes,
        distanceKm,
        category,
      },
    };
  }

  return {
    intent: "unknown",
    title: "Catatan belum terstruktur",
    summary:
      "Jeevana belum yakin dengan intent pesan ini. Simpan sebagai percakapan biasa sambil menunggu parser AI lanjutan.",
    happenedAtIso: happenedAt.toISOString(),
    structuredPayload: {
      raw: normalized,
    },
  };
}

export function buildAssistantReply(record: ExtractedRecord) {
  switch (record.intent) {
    case "expense":
      return `Siap, saya catat pengeluaran ${record.finance?.description ?? "Anda"} sebesar ${formatRupiah(record.finance?.amount ?? 0)} pada kategori ${record.finance?.category ?? "lainnya"}.`;
    case "income":
      return `Berhasil, saya simpan pemasukan ${record.finance?.description ?? "Anda"} sebesar ${formatRupiah(record.finance?.amount ?? 0)}.`;
    case "activity":
      return `Aktivitas ${record.title.toLowerCase()} sudah saya simpan${record.activity?.durationMinutes ? ` dengan durasi ${record.activity.durationMinutes} menit` : ""}${record.activity?.distanceKm ? ` dan jarak ${record.activity.distanceKm} km` : ""}.`;
    case "reminder":
      return `Siap, saya buat reminder untuk ${record.reminder?.title ?? "aktivitas Anda"} pada ${formatDateTime(record.reminder?.dueAtIso ?? record.happenedAtIso)}.`;
    default:
      return "Pesan Anda sudah tersimpan sebagai percakapan. Parser AI berikutnya akan membantu mengubahnya menjadi data terstruktur.";
  }
}

export function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function looksLikeExpense(input: string) {
  return expenseKeywords.some((keyword) => input.includes(keyword));
}

function looksLikeIncome(input: string) {
  return incomeKeywords.some((keyword) => input.includes(keyword));
}

function looksLikeActivity(input: string) {
  return activityKeywords.some((keyword) => input.includes(keyword));
}

function looksLikeReminder(input: string) {
  return reminderKeywords.some((keyword) => input.includes(keyword));
}

function parseCurrencyAmount(input: string) {
  const compact = input.replace(/\./g, "").replace(/,/g, ".");
  const match =
    compact.match(/rp\s*([\d.]+)/i) ??
    compact.match(/(\d+(?:\.\d+)?)\s*(ribu|rb|juta|jt|miliar|m)\b/i) ??
    compact.match(/(\d{4,})/);

  if (!match) {
    return null;
  }

  if (match[2]) {
    const base = Number.parseFloat(match[1]);
    const unit = match[2];

    if (unit === "ribu" || unit === "rb") {
      return Math.round(base * 1_000);
    }

    if (unit === "juta" || unit === "jt") {
      return Math.round(base * 1_000_000);
    }

    if (unit === "miliar" || unit === "m") {
      return Math.round(base * 1_000_000_000);
    }
  }

  return Math.round(Number.parseFloat(match[1]));
}

function parseDurationMinutes(input: string) {
  const hourMatch = input.match(/(\d+(?:\.\d+)?)\s*jam\b/i);
  if (hourMatch) {
    return Math.round(Number.parseFloat(hourMatch[1]) * 60);
  }

  const minuteMatch = input.match(/(\d+)\s*menit\b/i);
  if (minuteMatch) {
    return Number.parseInt(minuteMatch[1], 10);
  }

  return undefined;
}

function parseDistanceKm(input: string) {
  const match = input.match(/(\d+(?:\.\d+)?)\s*km\b/i);
  if (!match) {
    return undefined;
  }

  return Number.parseFloat(match[1]);
}

function inferDate(input: string, now: Date) {
  const result = new Date(now);

  if (input.includes("kemarin")) {
    result.setDate(result.getDate() - 1);
  }

  if (input.includes("besok")) {
    result.setDate(result.getDate() + 1);
  }

  return result;
}

function inferReminderDueDate(input: string, now: Date) {
  const due = inferDate(input, now);
  due.setHours(9, 0, 0, 0);

  const dateMatch = input.match(/tanggal\s+(\d{1,2})/i);
  if (dateMatch) {
    due.setDate(Number.parseInt(dateMatch[1], 10));
  }

  const timeMatch = input.match(/jam\s+(\d{1,2})(?:[:.](\d{2}))?/i);
  if (timeMatch) {
    due.setHours(
      Number.parseInt(timeMatch[1], 10),
      timeMatch[2] ? Number.parseInt(timeMatch[2], 10) : 0,
      0,
      0,
    );
  }

  return due;
}

function sanitizeReminderTitle(input: string) {
  return input
    .replace(/ingatkan saya/i, "")
    .replace(/ingatkan/i, "")
    .replace(/besok/gi, "")
    .replace(/tanggal\s+\d{1,2}/gi, "")
    .replace(/jam\s+\d{1,2}(?::\d{2})?/gi, "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.]+$/, "") || "Reminder baru";
}

function extractFinanceDescription(input: string, kind: "income" | "expense") {
  const cleaned = input
    .replace(/rp\s*[\d.]+/gi, "")
    .replace(/\d+(?:[.,]\d+)?\s*(ribu|rb|juta|jt|miliar|m)\b/gi, "")
    .replace(/\d{4,}/g, "")
    .replace(kind === "expense" ? /saya\s+/gi : /project\s+/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return kind === "expense" ? "Pengeluaran" : "Pemasukan";
  }

  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function inferExpenseCategory(input: string) {
  if (input.includes("kopi") || input.includes("makan") || input.includes("minum")) {
    return "food_beverage";
  }

  if (input.includes("transport") || input.includes("bensin") || input.includes("ojek")) {
    return "transport";
  }

  if (input.includes("listrik") || input.includes("internet") || input.includes("tagihan")) {
    return "bills";
  }

  return "general";
}

function inferIncomeCategory(input: string) {
  if (input.includes("gaji")) {
    return "salary";
  }

  if (input.includes("freelance") || input.includes("project")) {
    return "freelance";
  }

  if (input.includes("bonus")) {
    return "bonus";
  }

  return "other_income";
}

function inferActivityCategory(input: string) {
  if (input.includes("jogging") || input.includes("lari")) {
    return "exercise";
  }

  if (input.includes("baca") || input.includes("membaca")) {
    return "reading";
  }

  if (input.includes("belajar")) {
    return "learning";
  }

  if (input.includes("meeting") || input.includes("rapat")) {
    return "meeting";
  }

  return "activity";
}

function toTitleCase(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
