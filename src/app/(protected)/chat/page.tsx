import { ChatComposer } from "@/components/chat/chat-composer";
import { getChatMessages } from "@/lib/dal/life-os";
import { formatDateTime } from "@/lib/ai/extract";

export default async function ChatPage() {
  const messages = await getChatMessages();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-12 md:px-10">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Core Experience</p>
        <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight text-white">
          AI Chat sekarang menulis data ke database sambil memanggil memori relevan.
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-300">
          Jalur MVP yang aktif saat ini adalah{" "}
          <code>message -&gt; memory retrieval -&gt; OpenAI extraction -&gt; validated record -&gt; Supabase insert -&gt; assistant confirmation</code>{" "}
          dengan fallback otomatis ke parser heuristic bila AI belum aktif atau hasil
          ekstraksi tidak lolos validasi.
        </p>
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <ChatComposer />

        <section className="rounded-[1.75rem] border border-white/10 bg-[var(--surface)] p-6 shadow-[0_24px_80px_rgba(15,23,42,0.24)]">
          <div className="space-y-2">
            <p className="section-label">Riwayat</p>
            <h2 className="text-2xl font-semibold text-white">
              Percakapan terbaru
            </h2>
          </div>

          <div className="mt-6 space-y-4">
            {messages.length === 0 ? (
              <div className="rounded-[1.5rem] border border-dashed border-white/15 bg-white/4 p-5 text-sm leading-7 text-slate-300">
                Belum ada message yang tersimpan. Kirim satu catatan dari composer
                untuk memulai histori percakapan Jeevana.
              </div>
            ) : (
              messages.map((message) => (
                <article
                  key={message.id}
                  className={`rounded-[1.4rem] border p-4 ${
                    message.role === "assistant"
                      ? "border-sky-400/20 bg-sky-400/10"
                      : "border-white/10 bg-white/5"
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 text-xs uppercase tracking-[0.18em] text-slate-400">
                    <span>{message.role}</span>
                    <span>{formatDateTime(message.createdAt)}</span>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-100">
                    {message.content}
                  </p>
                </article>
              ))
            )}
          </div>
        </section>
      </section>
    </main>
  );
}
