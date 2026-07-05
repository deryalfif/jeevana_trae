import { extractLifeRecord } from "@/lib/ai/extract";

const tokenAliases: Record<string, string> = {
  bayar: "pay",
  bayarin: "pay",
  dibayar: "pay",
  pembayaran: "pay",
  tagihan: "bill",
  invoice: "bill",
  cicilan: "installment",
  utang: "debt",
  hutang: "debt",
  listrik: "electricity",
  pln: "electricity",
  lampu: "electricity",
  reminder: "reminder",
  ingatkan: "reminder",
  pengingat: "reminder",
  jadwalkan: "reminder",
  besok: "tomorrow",
  lusa: "future",
  pagi: "morning",
  siang: "afternoon",
  sore: "evening",
  malam: "night",
  harian: "daily",
  mingguan: "weekly",
  bulanan: "monthly",
  tiap: "recurring",
  setiap: "recurring",
  rutin: "recurring",
  gaji: "salary",
  gajian: "salary",
  bonus: "income",
  salary: "salary",
  pemasukan: "income",
  income: "income",
  pengeluaran: "expense",
  expense: "expense",
  freelance: "freelance",
  proyek: "freelance",
  project: "freelance",
  transport: "transport",
  bensin: "transport",
  makan: "food",
  makanan: "food",
  kopi: "food",
  olahraga: "exercise",
  jogging: "exercise",
  lari: "exercise",
  gym: "exercise",
  meeting: "meeting",
  rapat: "meeting",
  standup: "meeting",
};

const semanticExpansions: Record<string, string[]> = {
  salary: ["income", "finance"],
  income: ["salary", "finance"],
  expense: ["finance"],
  finance: ["income", "expense"],
  pay: ["bill"],
  bill: ["pay"],
  electricity: ["bill"],
  reminder: ["schedule"],
  exercise: ["activity"],
  meeting: ["activity"],
};

const stopwords = new Set([
  "aku",
  "saya",
  "tolong",
  "mohon",
  "please",
  "yang",
  "dan",
  "untuk",
  "dengan",
  "pada",
  "ini",
  "itu",
  "ada",
  "biasa",
  "biasanya",
]);

type RetrievalSignals = {
  terms: string[];
  phrases: string[];
  numericTerms: string[];
  structuredTerms: string[];
  intentKind?: string;
};

type MemoryRetrievalRow = {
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

export type RetrievedMemory = {
  id: string;
  title: string;
  content: string;
  kind: string;
  source: "ai" | "manual" | "imported" | "system";
  isPinned: boolean;
  relevanceScore: number;
  score: number;
  tfidfBoost: number;
  matchedTerms: string[];
  reason: string;
  updatedAt: string;
};

export function retrieveRelevantMemories(
  rows: MemoryRetrievalRow[],
  input: string,
  limit = 4,
): RetrievedMemory[] {
  const trimmedInput = input.trim();
  if (!trimmedInput) {
    return [];
  }

  const inferredRecord = extractLifeRecord(trimmedInput);
  const signals = buildRetrievalSignals(trimmedInput, inferredRecord);
  const idfMap = buildIdfMap(rows);

  return rows
    .map((row) => scoreMemory(row, signals, idfMap))
    .filter((item) => item.score > 0)
    .sort(
      (left, right) =>
        right.score - left.score ||
        new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
    )
    .slice(0, limit);
}

export function formatMemoryContextForPrompt(memories: RetrievedMemory[]): string {
  if (memories.length === 0) {
    return "";
  }

  return memories
    .map(
      (memory, index) =>
        `${index + 1}. [${memory.kind}] ${memory.title}\n` +
        `Konten: ${memory.content}\n` +
        `Alasan relevan: ${memory.reason}`,
    )
    .join("\n\n");
}

function scoreMemory(
  row: MemoryRetrievalRow,
  signals: RetrievalSignals,
  idfMap: Map<string, number>,
): RetrievedMemory {
  const searchableText = `${row.title} ${row.content} ${row.kind}`;
  const memoryTokens = getNormalizedTokens(searchableText);
  const memoryTerms = new Set(memoryTokens);
  const memoryPhrases = new Set(buildPhrasesFromTokens(memoryTokens));
  const normalizedSearchableText = normalizeText(searchableText);
  const matchedTerms = signals.terms.filter((term) => memoryTerms.has(term));
  const matchedPhrases = signals.phrases.filter((phrase) => memoryPhrases.has(phrase));
  const matchedNumbers = signals.numericTerms.filter((value) =>
    normalizedSearchableText.includes(value),
  );
  const matchedStructuredTerms = signals.structuredTerms.filter(
    (term) => memoryTerms.has(term) || normalizedSearchableText.includes(term),
  );
  const relevanceScore = Number(row.relevance_score);
  const kindMatched = row.kind === signals.intentKind;

  const tfidfBoost = computeTfidfBoost(matchedTerms, memoryTokens, idfMap);

  let score = matchedTerms.length * 3;
  score += matchedPhrases.length * 4;
  score += matchedNumbers.length * 2.5;
  score += matchedStructuredTerms.length * 2;
  score += tfidfBoost;

  if (kindMatched) {
    score += 4;
  }

  if (row.is_pinned) {
    score += 2;
  }

  if ((row.source === "manual" || row.source === "system") && score > 0) {
    score += 0.75;
  }

  if (Number.isFinite(relevanceScore)) {
    score += relevanceScore;
  }

  if (matchedTerms.length > 0 && normalizedSearchableText.includes(matchedTerms[0] ?? "")) {
    score += 1.25;
  }

  score += computeRecencyBoost(row.updated_at);

  if (
    matchedTerms.length === 0 &&
    matchedPhrases.length === 0 &&
    matchedNumbers.length === 0 &&
    matchedStructuredTerms.length === 0 &&
    !kindMatched &&
    !row.is_pinned
  ) {
    score = 0;
  }

  return {
    id: row.id,
    title: row.title,
    content: row.content,
    kind: row.kind,
    source: row.source,
    isPinned: row.is_pinned,
    relevanceScore: Number.isFinite(relevanceScore) ? relevanceScore : 0,
    score: Number(score.toFixed(2)),
    tfidfBoost: Number(tfidfBoost.toFixed(2)),
    matchedTerms,
    reason: buildReason({
      matchedTerms,
      matchedPhrases,
      matchedNumbers,
      matchedStructuredTerms,
      kindMatched,
      isPinned: row.is_pinned,
    }),
    updatedAt: row.updated_at,
  };
}

function buildReason(input: {
  matchedTerms: string[];
  matchedPhrases: string[];
  matchedNumbers: string[];
  matchedStructuredTerms: string[];
  kindMatched: boolean;
  isPinned: boolean;
}) {
  const reasons: string[] = [];

  if (input.matchedPhrases.length > 0) {
    reasons.push(`frasa cocok: ${input.matchedPhrases.slice(0, 2).join(", ")}`);
  }

  if (input.matchedTerms.length > 0) {
    reasons.push(`kata cocok: ${input.matchedTerms.slice(0, 4).join(", ")}`);
  }

  if (input.matchedNumbers.length > 0) {
    reasons.push(`angka cocok: ${input.matchedNumbers.slice(0, 3).join(", ")}`);
  }

  if (input.matchedStructuredTerms.length > 0) {
    reasons.push(
      `sinyal struktur: ${input.matchedStructuredTerms.slice(0, 3).join(", ")}`,
    );
  }

  if (input.kindMatched) {
    reasons.push("jenis memori sesuai intent chat");
  }

  if (input.isPinned) {
    reasons.push("memori dipin");
  }

  return reasons.join(" | ") || "relevansi umum";
}

function tokenize(value: string) {
  return [...new Set(getNormalizedTokens(value))];
}

function getNormalizedTokens(value: string) {
  return [
    ...normalizeText(value)
      .split(/\s+/)
      .map(normalizeToken)
      .filter((token) => token.length >= 3 && !stopwords.has(token)),
  ];
}

function expandSemanticTerms(terms: string[]) {
  const expanded = new Set(terms);

  for (const term of terms) {
    for (const alias of semanticExpansions[term] ?? []) {
      expanded.add(alias);
    }
  }

  return [...expanded];
}

function buildRetrievalSignals(
  input: string,
  inferredRecord: ReturnType<typeof extractLifeRecord>,
): RetrievalSignals {
  const baseTerms = tokenize(input);
  const structuredTerms = collectStructuredTerms(inferredRecord);
  const terms = expandSemanticTerms([...new Set([...baseTerms, ...structuredTerms])]);

  return {
    terms,
    phrases: buildPhrases(input),
    numericTerms: extractNumericTerms(input),
    structuredTerms,
    intentKind: mapIntentToMemoryKind(inferredRecord.intent),
  };
}

function collectStructuredTerms(record: ReturnType<typeof extractLifeRecord>) {
  if (record.intent === "expense" || record.intent === "income") {
    return tokenize(
      `${record.title} ${record.finance?.category ?? ""} ${record.finance?.description ?? ""}`,
    );
  }

  if (record.intent === "activity") {
    return tokenize(
      `${record.title} ${record.activity?.category ?? ""} ${record.activity?.note ?? ""}`,
    );
  }

  if (record.intent === "reminder") {
    return tokenize(
      `${record.title} ${record.reminder?.title ?? ""} ${record.reminder?.details ?? ""}`,
    );
  }

  return tokenize(record.title);
}

function buildPhrases(value: string) {
  return buildPhrasesFromTokens(getNormalizedTokens(value));
}

function buildPhrasesFromTokens(tokens: string[]) {
  const phrases: string[] = [];

  for (let index = 0; index < tokens.length - 1; index += 1) {
    const bigram = `${tokens[index]} ${tokens[index + 1]}`;
    if (tokens[index]?.length >= 3 && tokens[index + 1]?.length >= 3) {
      phrases.push(bigram);
    }
  }

  return [...new Set(phrases)];
}

function extractNumericTerms(value: string) {
  return [...new Set(value.match(/\d+/g) ?? [])];
}

function mapIntentToMemoryKind(intent: ReturnType<typeof extractLifeRecord>["intent"]) {
  if (intent === "expense" || intent === "income") {
    return "finance";
  }

  if (intent === "activity") {
    return "activity";
  }

  if (intent === "reminder") {
    return "reminder";
  }

  return undefined;
}

function computeRecencyBoost(updatedAt: string) {
  const updatedTime = new Date(updatedAt).getTime();
  if (Number.isNaN(updatedTime)) {
    return 0;
  }

  const ageInDays = (Date.now() - updatedTime) / (1000 * 60 * 60 * 24);

  if (ageInDays <= 3) {
    return 1.5;
  }

  if (ageInDays <= 14) {
    return 0.75;
  }

  return 0;
}

function buildIdfMap(rows: MemoryRetrievalRow[]): Map<string, number> {
  const docFrequency = new Map<string, number>();
  const totalDocs = rows.length;

  for (const row of rows) {
    const tokens = new Set(
      getNormalizedTokens(`${row.title} ${row.content} ${row.kind}`),
    );
    for (const token of tokens) {
      docFrequency.set(token, (docFrequency.get(token) ?? 0) + 1);
    }
  }

  const idfMap = new Map<string, number>();
  for (const [term, freq] of docFrequency) {
    idfMap.set(term, Math.log((totalDocs + 1) / (freq + 1)) + 1);
  }

  return idfMap;
}

function computeTfidfBoost(
  matchedTerms: string[],
  memoryTokens: string[],
  idfMap: Map<string, number>,
): number {
  if (matchedTerms.length === 0 || memoryTokens.length === 0) {
    return 0;
  }

  const termFrequency = new Map<string, number>();
  for (const token of memoryTokens) {
    termFrequency.set(token, (termFrequency.get(token) ?? 0) + 1);
  }

  let boost = 0;
  for (const term of matchedTerms) {
    const tf = (termFrequency.get(term) ?? 0) / memoryTokens.length;
    const idf = idfMap.get(term) ?? 1;
    boost += tf * idf;
  }

  return boost * 2;
}

function normalizeText(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function normalizeToken(token: string) {
  if (tokenAliases[token]) {
    return tokenAliases[token];
  }

  if (token.startsWith("keuangan")) {
    return "finance";
  }

  if (token.startsWith("gaji")) {
    return "salary";
  }

  if (token.includes("bayar")) {
    return "pay";
  }

  if (token.includes("tagih") || token.includes("invoice")) {
    return "bill";
  }

  if (token.includes("ingat")) {
    return "reminder";
  }

  if (token.includes("bulan")) {
    return "monthly";
  }

  if (token.includes("minggu")) {
    return "weekly";
  }

  if (token.includes("hari")) {
    return "daily";
  }

  if (token.includes("listrik")) {
    return "electricity";
  }

  if (token.includes("jog") || token.includes("lari") || token.includes("olahraga")) {
    return "exercise";
  }

  if (token.includes("rapat") || token.includes("meet")) {
    return "meeting";
  }

  return token;
}
