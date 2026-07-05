import Link from "next/link";
import { formatDateTime, formatRupiah } from "@/lib/ai/extract";
import { getFinanceSnapshot, getBudgetsForMonth } from "@/lib/dal/finance";
import { FinanceEntryActions } from "@/components/finance/finance-entry-actions";
import { BudgetServer } from "@/components/finance/budget-server";

type FinancePageProps = {
  searchParams?: Promise<{
    q?: string | string[];
    kind?: string | string[];
    category?: string | string[];
    period?: string | string[];
  }>;
};

function pickSingleValue(value?: string | string[]) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function formatKindLabel(kind: "income" | "expense") {
  return kind === "income" ? "Income" : "Expense";
}

function getKindBadgeClass(kind: "income" | "expense") {
  return kind === "income"
    ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-200"
    : "border-rose-400/25 bg-rose-400/10 text-rose-200";
}

export default async function FinancePage({ searchParams }: FinancePageProps) {
  const resolvedSearchParams = await searchParams;
  const kind = pickSingleValue(resolvedSearchParams?.kind);
  const period = pickSingleValue(resolvedSearchParams?.period);

  const snapshot = await getFinanceSnapshot({
    query: pickSingleValue(resolvedSearchParams?.q),
    kind: kind === "income" || kind === "expense" ? kind : undefined,
    category: pickSingleValue(resolvedSearchParams?.category),
    period:
      period === "this-month" || period === "last-30-days" || period === "all"
        ? period
        : undefined,
  });

  const now = new Date();
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  const budgets = await getBudgetsForMonth(monthStart);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-12 md:px-10">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Finance</p>
        <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight text-white">
          Lapisan finansial operasional untuk membaca income, expense, dan pola
          transaksi pengguna
        </h1>
        <p className="mt-4 max-w-4xl text-lg leading-8 text-slate-300">
          Modul ini sekarang membaca data nyata dari `finance_entries`, sehingga
          transaksi yang masuk lewat AI Chat bisa langsung dianalisis di satu
          tempat. Filter berbasis URL dipakai agar pencarian dan audit transaksi
          tetap sederhana serta shareable.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="button-primary text-sm" href="/chat">
            Catat transaksi lewat chat
          </Link>
          <Link className="button-secondary text-sm" href="/dashboard">
            Kembali ke dashboard
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article className="panel-card">
          <p className="section-label">Filtered Income</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {formatRupiah(snapshot.filteredIncomeValue)}
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Total pemasukan untuk periode {snapshot.periodLabel}.
          </p>
        </article>
        <article className="panel-card">
          <p className="section-label">Filtered Expense</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {formatRupiah(snapshot.filteredExpenseValue)}
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Total pengeluaran untuk periode {snapshot.periodLabel}.
          </p>
        </article>
        <article className="panel-card">
          <p className="section-label">Net Position</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {formatRupiah(snapshot.filteredNetValue)}
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Selisih income dan expense setelah filter diterapkan.
          </p>
        </article>
        <article className="panel-card">
          <p className="section-label">Transactions</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.filteredTotal}</h2>
          <p className="mt-2 text-sm text-slate-300">
            Jumlah transaksi yang cocok dengan filter aktif.
          </p>
        </article>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article className="panel-card">
          <p className="section-label">This Month Income</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {formatRupiah(snapshot.incomeThisMonth)}
          </h2>
          <p className="mt-2 text-sm text-slate-300">Pemasukan bulan berjalan.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">This Month Expense</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {formatRupiah(snapshot.expenseThisMonth)}
          </h2>
          <p className="mt-2 text-sm text-slate-300">Pengeluaran bulan berjalan.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Avg Expense</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {formatRupiah(snapshot.averageExpenseValue)}
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Rata-rata nominal pengeluaran dari hasil filter aktif.
          </p>
        </article>
        <article className="panel-card">
          <p className="section-label">Coverage</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.totalEntries}</h2>
          <p className="mt-2 text-sm text-slate-300">
            Total transaksi finance yang tersimpan di sistem.
          </p>
        </article>
      </section>

      <section className="panel-card">
        <p className="section-label">Search & Filter</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">
          Temukan transaksi dan pola pengeluaran lebih cepat
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
          Filter ini ditujukan untuk audit transaksi, membaca kategori, dan melihat
          dampak filter secara langsung pada ringkasan finansial.
        </p>
        <form className="mt-6 grid gap-3 lg:grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr_auto]">
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Cari transaksi
            </span>
            <input
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="q"
              placeholder="Cari deskripsi, kategori, source, atau input mentah"
              defaultValue={snapshot.appliedFilters.query}
            />
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Jenis</span>
            <select
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="kind"
              defaultValue={snapshot.appliedFilters.kind}
            >
              <option value="">Semua jenis</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Kategori
            </span>
            <select
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="category"
              defaultValue={snapshot.appliedFilters.category}
            >
              <option value="">Semua kategori</option>
              {snapshot.availableCategories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Periode</span>
            <select
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="period"
              defaultValue={snapshot.appliedFilters.period}
            >
              <option value="all">Semua waktu</option>
              <option value="this-month">Bulan ini</option>
              <option value="last-30-days">30 hari terakhir</option>
            </select>
          </label>
          <div className="flex items-end gap-3">
            <button className="button-primary text-sm" type="submit">
              Terapkan
            </button>
            <a className="button-secondary text-sm" href="/finance">
              Reset
            </a>
          </div>
        </form>
        <div className="mt-4 flex flex-wrap gap-3 text-sm text-slate-300">
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5">
            Hasil filter: {snapshot.filteredTotal}
          </span>
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5">
            Income entries: {snapshot.incomeEntries}
          </span>
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5">
            Expense entries: {snapshot.expenseEntries}
          </span>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <article className="panel-card">
          <p className="section-label">Expense Categories</p>
          <h2 className="mt-3 text-2xl font-semibold text-white">
            Kategori pengeluaran yang paling dominan
          </h2>
          <div className="mt-6 space-y-3">
            {snapshot.topExpenseCategories.length === 0 ? (
              <p className="rounded-[1.25rem] border border-dashed border-white/15 bg-white/4 p-4 text-sm text-slate-300">
                Belum ada pengeluaran yang cukup untuk diringkas pada filter aktif.
              </p>
            ) : (
              snapshot.topExpenseCategories.map((item) => (
                <article
                  key={item.category}
                  className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-white">{item.category}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-400">
                        {item.count} transaksi
                      </p>
                    </div>
                    <strong className="text-lg text-white">{formatRupiah(item.total)}</strong>
                  </div>
                </article>
              ))
            )}
          </div>
        </article>

        <article className="panel-card">
          <p className="section-label">Highlights</p>
          <h2 className="mt-3 text-2xl font-semibold text-white">
            Sorotan nilai terbesar dan posisi bulan ini
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <article className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                Largest expense
              </p>
              {snapshot.largestExpense ? (
                <>
                  <h3 className="mt-3 font-semibold text-white">
                    {snapshot.largestExpense.description}
                  </h3>
                  <p className="mt-2 text-sm text-slate-300">
                    {snapshot.largestExpense.category} •{" "}
                    {formatDateTime(snapshot.largestExpense.happenedAt)}
                  </p>
                  <p className="mt-3 text-lg font-semibold text-white">
                    {formatRupiah(snapshot.largestExpense.amount)}
                  </p>
                </>
              ) : (
                <p className="mt-3 text-sm text-slate-300">
                  Belum ada data pengeluaran pada filter aktif.
                </p>
              )}
            </article>
            <article className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                Largest income
              </p>
              {snapshot.largestIncome ? (
                <>
                  <h3 className="mt-3 font-semibold text-white">
                    {snapshot.largestIncome.description}
                  </h3>
                  <p className="mt-2 text-sm text-slate-300">
                    {snapshot.largestIncome.category} •{" "}
                    {formatDateTime(snapshot.largestIncome.happenedAt)}
                  </p>
                  <p className="mt-3 text-lg font-semibold text-white">
                    {formatRupiah(snapshot.largestIncome.amount)}
                  </p>
                </>
              ) : (
                <p className="mt-3 text-sm text-slate-300">
                  Belum ada data pemasukan pada filter aktif.
                </p>
              )}
            </article>
            <article className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4 sm:col-span-2">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                This month net position
              </p>
              <h3 className="mt-3 text-2xl font-semibold text-white">
                {formatRupiah(snapshot.netThisMonth)}
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                Snapshot cepat untuk membaca apakah bulan ini masih surplus atau sudah
                ditekan oleh pengeluaran.
              </p>
            </article>
          </div>
        </article>
      </section>

      <section className="panel-card">
        <p className="section-label">Monthly Trends</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">
          Tren pemasukan dan pengeluaran 6 bulan terakhir
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          Visualisasi bulanan untuk membaca pola keuangan dari waktu ke waktu.
        </p>

        {snapshot.monthlyTrends.length === 0 ? (
          <div className="mt-6 rounded-[1.25rem] border border-dashed border-white/15 bg-white/4 p-4 text-sm text-slate-300">
            Belum ada data tren bulanan.
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {(() => {
              const maxValue = Math.max(
                ...snapshot.monthlyTrends.flatMap((t) => [t.income, t.expense]),
                1,
              );

              return snapshot.monthlyTrends.map((trend) => {
                const incomeWidth = Math.round((trend.income / maxValue) * 100);
                const expenseWidth = Math.round((trend.expense / maxValue) * 100);

                return (
                  <div
                    key={trend.month}
                    className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <p className="text-sm font-semibold text-white">
                        {trend.monthLabel}
                      </p>
                      <span className="text-xs text-slate-400">
                        {trend.transactionCount} transaksi
                      </span>
                    </div>
                    <div className="mt-3 space-y-2">
                      <div className="flex items-center gap-3">
                        <span className="w-16 text-xs text-emerald-300">
                          Income
                        </span>
                        <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-emerald-400"
                            style={{ width: `${incomeWidth}%` }}
                          />
                        </div>
                        <span className="w-24 text-right text-xs text-slate-300">
                          {formatRupiah(trend.income)}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="w-16 text-xs text-rose-300">
                          Expense
                        </span>
                        <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-rose-400"
                            style={{ width: `${expenseWidth}%` }}
                          />
                        </div>
                        <span className="w-24 text-right text-xs text-slate-300">
                          {formatRupiah(trend.expense)}
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="text-slate-400">Net</span>
                      <span
                        className={
                          trend.net >= 0 ? "text-emerald-300" : "text-rose-300"
                        }
                      >
                        {trend.net >= 0 ? "+" : ""}
                        {formatRupiah(trend.net)}
                      </span>
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        )}
      </section>

      <BudgetServer
        budgets={budgets}
        monthStart={monthStart}
        topExpenseCategories={snapshot.topExpenseCategories}
      />

      <section className="panel-card">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="section-label">Recent Transactions</p>
            <h2 className="mt-3 text-2xl font-semibold text-white">
              Daftar transaksi terbaru
            </h2>
          </div>
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5 text-sm text-slate-300">
            {snapshot.periodLabel}
          </span>
        </div>

        <div className="mt-6 space-y-3">
          {snapshot.recentEntries.length === 0 ? (
            <div className="rounded-[1.5rem] border border-dashed border-white/15 bg-white/4 p-6">
              <h3 className="text-lg font-semibold text-white">Belum ada transaksi yang tampil</h3>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">
                Kirim transaksi seperti &quot;beli makan 35 ribu&quot; atau &quot;gaji masuk 9 juta&quot;
                melalui AI Chat untuk mulai mengisi modul Finance ini.
              </p>
              <Link className="button-primary mt-5 inline-flex text-sm" href="/chat">
                Buka AI Chat
              </Link>
            </div>
          ) : (
            snapshot.recentEntries.map((entry) => (
              <article
                key={entry.id}
                className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.16em]">
                      <span
                        className={`rounded-full border px-2.5 py-1 ${getKindBadgeClass(entry.kind)}`}
                      >
                        {formatKindLabel(entry.kind)}
                      </span>
                      <span className="rounded-full border border-white/10 bg-white/4 px-2.5 py-1 text-slate-300">
                        {entry.category}
                      </span>
                      <span className="rounded-full border border-white/10 bg-white/4 px-2.5 py-1 text-slate-300">
                        {entry.source}
                      </span>
                    </div>
                    <h3 className="mt-3 font-semibold text-white">{entry.description}</h3>
                    <p className="mt-2 text-sm text-slate-300">
                      {formatDateTime(entry.happenedAt)}
                    </p>
                    {entry.rawInput ? (
                      <p className="mt-3 text-sm leading-7 text-slate-300">
                        Input asli: {entry.rawInput}
                      </p>
                    ) : null}
                    <FinanceEntryActions
                      entryId={entry.id}
                      kind={entry.kind}
                      category={entry.category}
                      description={entry.description}
                      amount={entry.amount}
                      happenedAt={entry.happenedAt}
                    />
                  </div>
                  <div className="shrink-0 text-left lg:text-right">
                    <strong className="text-xl text-white">{formatRupiah(entry.amount)}</strong>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
