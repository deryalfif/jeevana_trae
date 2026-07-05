import { describe, expect, it } from "vitest";
import {
  buildMemoryAuditEntry,
  formatAuditLogForDisplay,
} from "./audit-log";

describe("buildMemoryAuditEntry", () => {
  it("membuat entri audit untuk aksi created", () => {
    const entry = buildMemoryAuditEntry({
      memoryId: "mem-1",
      action: "created",
      newValues: { title: "Memori baru" },
    });

    expect(entry.memoryId).toBe("mem-1");
    expect(entry.action).toBe("created");
    expect(entry.details).toContain("Memori baru");
    expect(entry.timestamp).toBeTruthy();
  });

  it("membuat entri audit untuk aksi updated dengan perubahan field", () => {
    const entry = buildMemoryAuditEntry({
      memoryId: "mem-2",
      action: "updated",
      previousValues: { title: "Judul lama", content: "Konten lama" },
      newValues: { title: "Judul baru", content: "Konten baru" },
    });

    expect(entry.action).toBe("updated");
    expect(entry.details).toContain("title");
    expect(entry.details).toContain("content");
    expect(entry.previousValues?.title).toBe("Judul lama");
    expect(entry.newValues?.title).toBe("Judul baru");
  });

  it("membuat entri audit untuk aksi pinned", () => {
    const entry = buildMemoryAuditEntry({
      memoryId: "mem-3",
      action: "pinned",
    });

    expect(entry.action).toBe("pinned");
    expect(entry.details).toContain("dipin");
  });

  it("membuat entri audit untuk aksi archived", () => {
    const entry = buildMemoryAuditEntry({
      memoryId: "mem-4",
      action: "archived",
    });

    expect(entry.action).toBe("archived");
    expect(entry.details).toContain("diarsipkan");
  });

  it("membuat entri audit untuk aksi deleted", () => {
    const entry = buildMemoryAuditEntry({
      memoryId: "mem-5",
      action: "deleted",
    });

    expect(entry.action).toBe("deleted");
    expect(entry.details).toContain("dihapus");
  });
});

describe("formatAuditLogForDisplay", () => {
  it("mengembalikan pesan kosong jika tidak ada entri", () => {
    const result = formatAuditLogForDisplay([]);
    expect(result).toContain("Belum ada riwayat");
  });

  it("memformat entri audit menjadi string", () => {
    const entries = [
      buildMemoryAuditEntry({
        memoryId: "mem-1",
        action: "pinned",
      }),
      buildMemoryAuditEntry({
        memoryId: "mem-2",
        action: "archived",
      }),
    ];

    const result = formatAuditLogForDisplay(entries);
    expect(result).toContain("dipin");
    expect(result).toContain("diarsipkan");
  });
});
