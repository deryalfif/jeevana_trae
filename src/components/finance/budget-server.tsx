"use client";

import { useTransition } from "react";
import { formatRupiah } from "@/lib/ai/extract";
import { upsertBudgetAction, deleteBudgetAction } from "@/app/actions/finance";
import type { BudgetRow } from "@/lib/dal/finance";

type BudgetServerProps = {
  budgets: BudgetRow[];
  monthStart: string;
  topExpenseCategories: Array<{
    category: string;
    total: number;
    count: number;
  }>;
};

export function BudgetServer({
  budgets,
  monthStart,
  topExpenseCategories,
}: BudgetServerProps) {
  const [isPending, startTransition] = useTransition();

  function handleUpsert(formData: FormData) {
    startTransition(async () => {
      await upsertBudgetAction(formData);
    });
  }

  function handleDelete(budgetId: string) {
    const formData = new FormData();
    formData.set("budgetId", budgetId);
    startTransition(async () => {
      await deleteBudgetAction(formData);
    });
  }

  const totalBudget = budgets.reduce((sum, b) => sum + b.targetAmount, 0);
  const totalSpent = topExpenseCategories.reduce((sum, c) => sum + c.total, 0);
  const usagePercent =
    totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

  return (
    <section className="panel-card">
      <p className="section-label">Budget Tracker</p>
      <h2 className="mt-3 text-2xl font-semibold text-white">
        Pantau target pengeluaran bulanan
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
        Atur budget per kategori untuk memantau pengeluaran bulan ini. Budget
        tersimpan di server sehingga bisa diakses dari perangkat mana pun.
      </p>

      {budgets.length > 0 ? (
        <div className="mt-6 space-y-4">
          <div className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-white">Total Budget</p>
                <p className="text-xs text-slate-400">
                  {budgets.length} kategori
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-300">
                  {formatRupiah(totalSpent)} / {formatRupiah(totalBudget)}
                </p>
                <p
                  className={`text-sm font-semibold ${
                    usagePercent > 100
                      ? "text-rose-300"
                      : usagePercent > 80
                        ? "text-amber-300"
                        : "text-emerald-300"
                  }`}
                >
                  {usagePercent}% terpakai
                </p>
              </div>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all ${
                  usagePercent > 100
                    ? "bg-rose-400"
                    : usagePercent > 80
                      ? "bg-amber-400"
                      : "bg-emerald-400"
                }`}
                style={{ width: `${Math.min(usagePercent, 100)}%` }}
              />
            </div>
          </div>

          {budgets.map((budget) => {
            const categoryExpense = topExpenseCategories.find(
              (c) =>
                c.category.toLowerCase() === budget.category.toLowerCase(),
            );
            const spent = categoryExpense?.total ?? 0;
            const percent =
              budget.targetAmount > 0
                ? Math.round((spent / budget.targetAmount) * 100)
                : 0;

            return (
              <div
                key={budget.id}
                className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4"
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {budget.category}
                    </p>
                    <p className="text-xs text-slate-400">
                      {categoryExpense?.count ?? 0} transaksi
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm text-slate-300">
                        {formatRupiah(spent)} / {formatRupiah(budget.targetAmount)}
                      </p>
                      <p
                        className={`text-xs font-semibold ${
                          percent > 100
                            ? "text-rose-300"
                            : percent > 80
                              ? "text-amber-300"
                              : "text-emerald-300"
                        }`}
                      >
                        {percent}%
                      </p>
                    </div>
                    <button
                      className="rounded-lg border border-white/10 bg-white/4 px-2 py-1 text-xs text-slate-400 transition hover:border-rose-400/60 hover:text-rose-300 disabled:opacity-50"
                      onClick={() => handleDelete(budget.id)}
                      disabled={isPending}
                    >
                      x
                    </button>
                  </div>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all ${
                      percent > 100
                        ? "bg-rose-400"
                        : percent > 80
                          ? "bg-amber-400"
                          : "bg-emerald-400"
                    }`}
                    style={{ width: `${Math.min(percent, 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 rounded-[1.25rem] border border-dashed border-white/15 bg-white/4 p-4 text-sm text-slate-300">
          Belum ada budget yang diatur. Tambahkan budget di bawah untuk mulai
          memantau.
        </div>
      )}

      <form action={handleUpsert} className="mt-6 grid gap-3 sm:grid-cols-[1fr_0.5fr_auto]">
        <input
          className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
          placeholder="Nama kategori"
          name="category"
          list="budget-category-suggestions"
          required
        />
        <datalist id="budget-category-suggestions">
          {topExpenseCategories.map((cat) => (
            <option key={cat.category} value={cat.category} />
          ))}
        </datalist>
        <input
          className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
          placeholder="Target (Rp)"
          type="number"
          min="0"
          name="targetAmount"
          required
        />
        <input type="hidden" name="monthStart" value={monthStart} />
        <button
          className="button-primary text-sm disabled:opacity-50"
          type="submit"
          disabled={isPending}
        >
          {isPending ? "Menyimpan…" : "Tambah"}
        </button>
      </form>
    </section>
  );
}
