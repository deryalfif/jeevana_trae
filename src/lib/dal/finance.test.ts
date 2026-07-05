import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/safety/server-only", () => ({}));

import { buildFinanceSnapshot, buildMonthlyTrends } from "./finance";
import type { FinanceItem } from "./finance";

describe("buildFinanceSnapshot", () => {
  it("merangkum nilai income, expense, dan kategori pengeluaran", () => {
    const snapshot = buildFinanceSnapshot(
      [
        {
          id: "fin-1",
          kind: "income",
          category: "Salary",
          description: "Gaji bulanan",
          amount: 9000000,
          currency: "IDR",
          source: "ai",
          happened_at: "2026-06-20T08:00:00.000Z",
          raw_input: "Gaji masuk 9 juta",
        },
        {
          id: "fin-2",
          kind: "expense",
          category: "Food",
          description: "Makan siang tim",
          amount: 150000,
          currency: "IDR",
          source: "ai",
          happened_at: "2026-06-21T05:00:00.000Z",
          raw_input: "Makan siang 150 ribu",
        },
        {
          id: "fin-3",
          kind: "expense",
          category: "Transport",
          description: "Taksi bandara",
          amount: 275000,
          currency: "IDR",
          source: "manual",
          happened_at: "2026-06-22T05:00:00.000Z",
          raw_input: null,
        },
      ],
      {},
      new Date("2026-06-25T10:00:00.000Z"),
    );

    expect(snapshot.totalEntries).toBe(3);
    expect(snapshot.incomeEntries).toBe(1);
    expect(snapshot.expenseEntries).toBe(2);
    expect(snapshot.filteredIncomeValue).toBe(9000000);
    expect(snapshot.filteredExpenseValue).toBe(425000);
    expect(snapshot.filteredNetValue).toBe(8575000);
    expect(snapshot.largestExpense?.description).toBe("Taksi bandara");
    expect(snapshot.topExpenseCategories[0]).toEqual({
      category: "Transport",
      total: 275000,
      count: 1,
    });
  });

  it("menerapkan filter query, kind, category, dan period", () => {
    const snapshot = buildFinanceSnapshot(
      [
        {
          id: "fin-1",
          kind: "income",
          category: "Salary",
          description: "Gaji bulanan",
          amount: 9000000,
          currency: "IDR",
          source: "ai",
          happened_at: "2026-06-20T08:00:00.000Z",
          raw_input: "Gaji masuk 9 juta",
        },
        {
          id: "fin-2",
          kind: "expense",
          category: "Food",
          description: "Makan siang tim",
          amount: 150000,
          currency: "IDR",
          source: "ai",
          happened_at: "2026-06-21T05:00:00.000Z",
          raw_input: "Makan siang 150 ribu",
        },
        {
          id: "fin-3",
          kind: "expense",
          category: "Food",
          description: "Makan malam klien",
          amount: 220000,
          currency: "IDR",
          source: "manual",
          happened_at: "2026-05-10T05:00:00.000Z",
          raw_input: null,
        },
      ],
      {
        query: "makan",
        kind: "expense",
        category: "Food",
        period: "this-month",
      },
      new Date("2026-06-25T10:00:00.000Z"),
    );

    expect(snapshot.filteredTotal).toBe(1);
    expect(snapshot.recentEntries[0]?.description).toBe("Makan siang tim");
    expect(snapshot.filteredExpenseValue).toBe(150000);
    expect(snapshot.appliedFilters.query).toBe("makan");
    expect(snapshot.appliedFilters.kind).toBe("expense");
    expect(snapshot.appliedFilters.category).toBe("food");
    expect(snapshot.appliedFilters.period).toBe("this-month");
    expect(snapshot.periodLabel).toBe("bulan ini");
  });
});

describe("buildMonthlyTrends", () => {
  it("menghitung tren 6 bulan dengan benar", () => {
    const items: FinanceItem[] = [
      {
        id: "1",
        kind: "income",
        category: "Salary",
        description: "Gaji",
        amount: 9000000,
        currency: "IDR",
        source: "ai",
        happenedAt: "2026-07-01T00:00:00.000Z",
        rawInput: null,
      },
      {
        id: "2",
        kind: "expense",
        category: "Food",
        description: "Makan",
        amount: 200000,
        currency: "IDR",
        source: "ai",
        happenedAt: "2026-07-05T00:00:00.000Z",
        rawInput: null,
      },
      {
        id: "3",
        kind: "expense",
        category: "Transport",
        description: "Grab",
        amount: 50000,
        currency: "IDR",
        source: "manual",
        happenedAt: "2026-06-15T00:00:00.000Z",
        rawInput: null,
      },
      {
        id: "4",
        kind: "income",
        category: "Freelance",
        description: "Project",
        amount: 3000000,
        currency: "IDR",
        source: "ai",
        happenedAt: "2026-05-20T00:00:00.000Z",
        rawInput: null,
      },
    ];

    const trends = buildMonthlyTrends(items, new Date("2026-07-05T12:00:00.000Z"));

    expect(trends).toHaveLength(6);

    const jul = trends.find((t) => t.month === "2026-07");
    expect(jul?.income).toBe(9000000);
    expect(jul?.expense).toBe(200000);
    expect(jul?.net).toBe(8800000);
    expect(jul?.transactionCount).toBe(2);

    const jun = trends.find((t) => t.month === "2026-06");
    expect(jun?.income).toBe(0);
    expect(jun?.expense).toBe(50000);
    expect(jun?.net).toBe(-50000);
    expect(jun?.transactionCount).toBe(1);

    const mei = trends.find((t) => t.month === "2026-05");
    expect(mei?.income).toBe(3000000);
    expect(mei?.expense).toBe(0);
    expect(mei?.net).toBe(3000000);
    expect(mei?.transactionCount).toBe(1);
  });

  it("mengembalikan 6 bulan kosong jika tidak ada data", () => {
    const trends = buildMonthlyTrends([], new Date("2026-07-05T12:00:00.000Z"));

    expect(trends).toHaveLength(6);
    for (const trend of trends) {
      expect(trend.income).toBe(0);
      expect(trend.expense).toBe(0);
      expect(trend.net).toBe(0);
      expect(trend.transactionCount).toBe(0);
    }
  });
});
