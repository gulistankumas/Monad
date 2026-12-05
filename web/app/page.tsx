import Link from "next/link";
import { ARTICLES } from "@/lib/articles";
import { CONTRACT } from "@/lib/chain";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <header className="mb-10 border-b border-neutral-800 pb-6">
        <p className="font-mono text-xs tracking-widest text-violet-400">
          STATUS 402 · DEMO PUBLISHER
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight">
          İnsanlara bedava.
          <br />
          <span className="text-violet-400">Botlara lisanslı.</span>
        </h1>
        <p className="mt-4 max-w-xl text-neutral-400">
          Bu site Status 402 ile korunuyor: AI botları her makale için Monad
          üzerinde mikro ödeme yapar ve karşılığında zincirde kalıcı bir{" "}
          <em>lisans kaydı</em> alır. Sen bir insansın — keyfine bak, bedava.
        </p>
        <div className="mt-4 flex flex-wrap gap-3 font-mono text-xs text-neutral-500">
          <a
            className="underline hover:text-violet-400"
            href={`https://testnet.monadvision.com/address/${CONTRACT}`}
            target="_blank"
          >
            kontrat ↗
          </a>
          <Link className="underline hover:text-violet-400" href="/panel">
            canlı panel →
          </Link>
        </div>
      </header>

      <ul className="space-y-4">
        {ARTICLES.map((a) => (
          <li key={a.slug} className="group">
            <Link href={`/articles/${a.slug}`}>
              <article className="flex gap-5 rounded-xl border border-neutral-800/80 bg-neutral-900/30 p-5 transition group-hover:-translate-y-0.5 group-hover:border-violet-500/60 group-hover:bg-neutral-900/60">
                <span className="hidden shrink-0 select-none font-mono text-3xl font-bold text-neutral-800 transition group-hover:text-violet-500/40 sm:block">
                  {String(a.id + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold leading-snug group-hover:text-violet-300">
                    {a.title}
                  </h2>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-neutral-400">
                    {a.excerpt}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[10px]">
                    <span className="text-neutral-500">{a.author}</span>
                    <span className="text-neutral-700">·</span>
                    <span className="text-neutral-500">~{Math.max(1, Math.round(a.body.join(" ").length / 1100))} dk okuma</span>
                    <span className="ml-auto rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-400">
                      insana bedava
                    </span>
                    <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-violet-300">
                      bota 0.0001 MON
                    </span>
                  </div>
                </div>
              </article>
            </Link>
          </li>
        ))}
      </ul>

      <footer className="mt-12 border-t border-neutral-800 pt-6 font-mono text-[11px] leading-relaxed text-neutral-600">
        <p>
          x402 bir ödeme protokolü. <span className="text-violet-400">Status 402 bir lisans protokolü.</span>
        </p>
        <p className="mt-1">
          Monad Testnet · chain 10143 · Monad Blitz Antalya 2026
        </p>
      </footer>
    </main>
  );
}
