type PagePlaceholderProps = {
  eyebrow: string;
  title: string;
  description: string;
  bullets: string[];
};

export function PagePlaceholder({
  eyebrow,
  title,
  description,
  bullets,
}: PagePlaceholderProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-6 py-16 md:px-10">
      <div className="space-y-4">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-sky-400">
          {eyebrow}
        </p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-white md:text-5xl">
          {title}
        </h1>
        <p className="max-w-3xl text-lg leading-8 text-slate-300">{description}</p>
      </div>

      <section className="grid gap-4 md:grid-cols-2">
        {bullets.map((item) => (
          <article
            key={item}
            className="rounded-3xl border border-white/10 bg-white/5 p-6 text-slate-200 shadow-[0_24px_80px_rgba(15,23,42,0.24)]"
          >
            {item}
          </article>
        ))}
      </section>
    </main>
  );
}
