"use client";

import { useTransition } from "react";
import { exportLifeLogsAction } from "@/app/actions/settings";

export function ExportDomainButton() {
  const [isPending, startTransition] = useTransition();

  function handleExport() {
    startTransition(async () => {
      const data = await exportLifeLogsAction();
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `jeevana-life-logs-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  }

  return (
    <button
      className="button-primary text-sm"
      type="button"
      onClick={handleExport}
      disabled={isPending}
    >
      {isPending ? "Mengunduh..." : "Export Semua Data (JSON)"}
    </button>
  );
}
