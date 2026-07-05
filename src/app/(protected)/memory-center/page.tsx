import { formatDateTime } from "@/lib/ai/extract";
import { getMemoryCenterSnapshot } from "@/lib/dal/memory-center";
import {
  archiveMemoryAction,
  deleteMemoryAction,
  setMemoryPinnedAction,
  updateMemoryAction,
} from "@/app/actions/memory-center";

type MemoryCenterPageProps = {
  searchParams?: Promise<{
    q?: string;
    kind?: string;
    source?: string;
    pinned?: string;
  }>;
};

function formatPercentScore(value: number) {
  return `${Math.round(value * 100)}%`;
}

export default async function MemoryCenterPage({ searchParams }: MemoryCenterPageProps) {
  const resolvedSearchParams = await searchParams;
  const snapshot = await getMemoryCenterSnapshot({
    query: resolvedSearchParams?.q,
    kind: resolvedSearchParams?.kind,
    source:
      resolvedSearchParams?.source === "ai" ||
      resolvedSearchParams?.source === "manual" ||
      resolvedSearchParams?.source === "imported" ||
      resolvedSearchParams?.source === "system"
        ? resolvedSearchParams.source
        : undefined,
    pinned:
      resolvedSearchParams?.pinned === "true" || resolvedSearchParams?.pinned === "false"
        ? resolvedSearchParams.pinned
        : undefined,
  });

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-12 md:px-10">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Memory Center</p>
        <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight text-white">
          Lapisan memori pengguna yang dipakai untuk membuat Jeevana lebih kontekstual
        </h1>
        <p className="mt-4 max-w-4xl text-lg leading-8 text-slate-300">
          Halaman ini menampilkan konteks onboarding dan memori turunan dari chat AI
          seperti aktivitas penting, transaksi, dan komitmen yang sebelumnya hanya
          tersebar di event operasional. Sekarang memori aktif juga bisa dikelola
          langsung dari halaman ini.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article className="panel-card">
          <p className="section-label">Total</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.totalMemories}</h2>
          <p className="mt-2 text-sm text-slate-300">Jumlah memori yang tersimpan.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Pinned</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.pinnedCount}</h2>
          <p className="mt-2 text-sm text-slate-300">Memori inti yang diprioritaskan.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">AI Generated</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.aiGeneratedCount}</h2>
          <p className="mt-2 text-sm text-slate-300">Memori yang diturunkan dari pipeline AI.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Manual</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.manualCount}</h2>
          <p className="mt-2 text-sm text-slate-300">Memori yang dimasukkan langsung pengguna.</p>
        </article>
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <article className="panel-card">
          <p className="section-label">Pinned Memories</p>
          <h2 className="mt-3 text-2xl font-semibold text-white">Konteks yang paling penting</h2>
          <div className="mt-6 space-y-3">
            {snapshot.pinnedMemories.length === 0 ? (
              <p className="rounded-[1.25rem] border border-dashed border-white/15 bg-white/4 p-4 text-sm text-slate-300">
                Belum ada memori yang di-pin. Konteks onboarding awal akan muncul di sini setelah tersimpan.
              </p>
            ) : (
              snapshot.pinnedMemories.map((memory) => (
                <article
                  key={memory.id}
                  className="rounded-[1.25rem] border border-sky-400/20 bg-sky-400/8 p-4"
                >
                  <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.16em] text-slate-300">
                    <span>{memory.kind}</span>
                    <span>{memory.source}</span>
                    <span>{formatDateTime(memory.updatedAt)}</span>
                  </div>
                  <h3 className="mt-3 font-semibold text-white">{memory.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-slate-200">{memory.content}</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <form action={setMemoryPinnedAction}>
                      <input type="hidden" name="memoryId" value={memory.id} />
                      <input type="hidden" name="isPinned" value="false" />
                      <button className="button-secondary text-sm" type="submit">
                        Lepas pin
                      </button>
                    </form>
                    <details className="min-w-[14rem] flex-1">
                      <summary className="cursor-pointer text-sm text-sky-300">
                        Edit memori
                      </summary>
                      <form action={updateMemoryAction} className="mt-4 space-y-3">
                        <input type="hidden" name="memoryId" value={memory.id} />
                        <label className="block space-y-2">
                          <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Judul</span>
                          <input
                            className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
                            name="title"
                            defaultValue={memory.title}
                          />
                        </label>
                        <label className="block space-y-2">
                          <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Konten</span>
                          <textarea
                            className="min-h-28 w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
                            name="content"
                            defaultValue={memory.content}
                          />
                        </label>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="block space-y-2">
                            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Jenis</span>
                            <input
                              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
                              name="kind"
                              defaultValue={memory.kind}
                            />
                          </label>
                          <label className="block space-y-2">
                            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Relevansi</span>
                            <input
                              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
                              name="relevanceScore"
                              type="number"
                              min="0"
                              max="1"
                              step="0.01"
                              defaultValue={memory.relevanceScore}
                            />
                          </label>
                        </div>
                        <button className="button-primary text-sm" type="submit">
                          Simpan perubahan
                        </button>
                      </form>
                    </details>
                  </div>
                </article>
              ))
            )}
          </div>
        </article>

        <article className="panel-card">
          <p className="section-label">Kind Mix</p>
          <h2 className="mt-3 text-2xl font-semibold text-white">Komposisi jenis memori</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {snapshot.kinds.length === 0 ? (
              <p className="rounded-[1.25rem] border border-dashed border-white/15 bg-white/4 p-4 text-sm text-slate-300 sm:col-span-2">
                Belum ada jenis memori yang bisa diringkas.
              </p>
            ) : (
              snapshot.kinds.map((item) => (
                <div
                  key={item.kind}
                  className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4"
                >
                  <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{item.kind}</p>
                  <strong className="mt-2 block text-2xl text-white">{item.count}</strong>
                </div>
              ))
            )}
          </div>
        </article>
      </section>

      <section className="panel-card">
        <p className="section-label">Search & Filter</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">Temukan memori yang relevan lebih cepat</h2>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
          Filter ini membantu audit memori aktif yang dipakai untuk konteks AI dan
          memudahkan kurasi data sebelum retrieval dipakai kembali di chat.
        </p>
        <form className="mt-6 grid gap-3 lg:grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr_auto]">
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Cari memori</span>
            <input
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="q"
              placeholder="Cari judul, konten, jenis, atau source"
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
              {snapshot.availableKinds.map((kind) => (
                <option key={kind} value={kind}>
                  {kind}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Sumber</span>
            <select
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="source"
              defaultValue={snapshot.appliedFilters.source}
            >
              <option value="">Semua source</option>
              <option value="ai">ai</option>
              <option value="manual">manual</option>
              <option value="imported">imported</option>
              <option value="system">system</option>
            </select>
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Pin status</span>
            <select
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="pinned"
              defaultValue={snapshot.appliedFilters.pinned}
            >
              <option value="">Semua status</option>
              <option value="true">Pinned</option>
              <option value="false">Tidak pinned</option>
            </select>
          </label>
          <div className="flex items-end gap-3">
            <button className="button-primary text-sm" type="submit">
              Terapkan
            </button>
            <a className="button-secondary text-sm" href="/memory-center">
              Reset
            </a>
          </div>
        </form>
        <div className="mt-4 flex flex-wrap gap-3 text-sm text-slate-300">
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5">
            Hasil filter: {snapshot.filteredTotal}
          </span>
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5">
            Total memori aktif: {snapshot.totalMemories}
          </span>
        </div>
      </section>

      <section className="panel-card">
        <p className="section-label">Recent Memories</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">Memori terbaru yang tersedia untuk konteks AI</h2>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
          Daftar ini hanya menampilkan memori aktif. Memori yang diarsipkan tidak lagi
          ikut dipakai oleh retrieval chat.
        </p>
        <div className="mt-6 space-y-4">
          {snapshot.recentMemories.length === 0 ? (
            <p className="rounded-[1.25rem] border border-dashed border-white/15 bg-white/4 p-4 text-sm text-slate-300">
              Tidak ada memori aktif yang cocok dengan filter saat ini. Ubah filter atau
              kirim chat baru untuk memperkaya Memory Center.
            </p>
          ) : (
            snapshot.recentMemories.map((memory) => (
              <article
                key={memory.id}
                className="rounded-[1.35rem] border border-white/10 bg-white/4 p-5"
              >
                <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.16em] text-slate-400">
                  <span className="rounded-full border border-white/10 px-3 py-1 text-sky-300">
                    {memory.kind}
                  </span>
                  <span>{memory.source}</span>
                  <span>{memory.isPinned ? "Pinned" : "Active"}</span>
                  <span>Relevansi {formatPercentScore(memory.relevanceScore)}</span>
                  <span>{formatDateTime(memory.updatedAt)}</span>
                </div>
                <h3 className="mt-3 text-lg font-semibold text-white">{memory.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-200">{memory.content}</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <form action={setMemoryPinnedAction}>
                    <input type="hidden" name="memoryId" value={memory.id} />
                    <input type="hidden" name="isPinned" value={memory.isPinned ? "false" : "true"} />
                    <button className="button-secondary text-sm" type="submit">
                      {memory.isPinned ? "Lepas pin" : "Pin memori"}
                    </button>
                  </form>
                  <form action={archiveMemoryAction}>
                    <input type="hidden" name="memoryId" value={memory.id} />
                    <button className="button-secondary text-sm" type="submit">
                      Arsipkan
                    </button>
                  </form>
                  <form action={deleteMemoryAction}>
                    <input type="hidden" name="memoryId" value={memory.id} />
                    <button className="button-secondary text-sm" type="submit">
                      Hapus permanen
                    </button>
                  </form>
                </div>
                <details className="mt-4">
                  <summary className="cursor-pointer text-sm text-sky-300">
                    Edit memori
                  </summary>
                  <form action={updateMemoryAction} className="mt-4 space-y-3">
                    <input type="hidden" name="memoryId" value={memory.id} />
                    <label className="block space-y-2">
                      <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Judul</span>
                      <input
                        className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
                        name="title"
                        defaultValue={memory.title}
                      />
                    </label>
                    <label className="block space-y-2">
                      <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Konten</span>
                      <textarea
                        className="min-h-28 w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
                        name="content"
                        defaultValue={memory.content}
                      />
                    </label>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block space-y-2">
                        <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Jenis</span>
                        <input
                          className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
                          name="kind"
                          defaultValue={memory.kind}
                        />
                      </label>
                      <label className="block space-y-2">
                        <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Relevansi</span>
                        <input
                          className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
                          name="relevanceScore"
                          type="number"
                          min="0"
                          max="1"
                          step="0.01"
                          defaultValue={memory.relevanceScore}
                        />
                      </label>
                    </div>
                    <button className="button-primary text-sm" type="submit">
                      Simpan perubahan
                    </button>
                  </form>
                </details>
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
