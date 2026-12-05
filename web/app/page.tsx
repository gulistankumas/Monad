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

      <ul className="space-y-6">
        {ARTICLES.map((a) => (
          <li key={a.slug} className="group">
            <Link href={`/articles/${a.slug}`}>
              <div className="rounded-lg border border-neutral-800 p-5 transition group-hover:border-violet-500/60">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="text-lg font-semibold group-hover:text-violet-300">
                    {a.title}
                  </h2>
                  <span className="shrink-0 font-mono text-[10px] text-neutral-500">
                    BOT: 0.001 MON
                  </span>
                </div>
                <p className="mt-2 text-sm text-neutral-400">{a.excerpt}</p>
                <p className="mt-2 font-mono text-[10px] text-neutral-600">
                  {a.author} · article #{a.id}
                </p>
              </div>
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
