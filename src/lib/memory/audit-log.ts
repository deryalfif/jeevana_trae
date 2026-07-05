export type MemoryAuditAction =
  | "created"
  | "updated"
  | "pinned"
  | "unpinned"
  | "archived"
  | "restored"
  | "deleted";

export type MemoryAuditEntry = {
  memoryId: string;
  action: MemoryAuditAction;
  details: string;
  previousValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  timestamp: string;
};

export function buildMemoryAuditEntry(input: {
  memoryId: string;
  action: MemoryAuditAction;
  previousValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
}): MemoryAuditEntry {
  return {
    memoryId: input.memoryId,
    action: input.action,
    details: buildAuditDetails(input.action, input.previousValues, input.newValues),
    previousValues: input.previousValues,
    newValues: input.newValues,
    timestamp: new Date().toISOString(),
  };
}

function buildAuditDetails(
  action: MemoryAuditAction,
  previousValues?: Record<string, unknown>,
  newValues?: Record<string, unknown>,
): string {
  switch (action) {
    case "created":
      return `Memori "${newValues?.title ?? "baru"}" dibuat.`;
    case "updated": {
      const changedFields = Object.keys(newValues ?? {}).filter(
        (key) => previousValues?.[key] !== newValues?.[key],
      );
      return `Memori diperbarui: ${changedFields.join(", ")}.`;
    }
    case "pinned":
      return "Memori dipin ke Memory Center.";
    case "unpinned":
      return "Pin memori dilepas.";
    case "archived":
      return "Memori diarsipkan.";
    case "restored":
      return "Memori dipulihkan dari arsip.";
    case "deleted":
      return "Memori dihapus permanen.";
    default:
      return "Tindakan tidak dikenal.";
  }
}

export function formatAuditLogForDisplay(entries: MemoryAuditEntry[]): string {
  if (entries.length === 0) {
    return "Belum ada riwayat perubahan.";
  }

  return entries
    .map(
      (entry) =>
        `[${new Date(entry.timestamp).toLocaleString("id-ID")}] ${entry.details}`,
    )
    .join("\n");
}
