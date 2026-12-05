import Link from "next/link";
import { notFound } from "next/navigation";
import { ARTICLES, bySlug } from "@/lib/articles";

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}
export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = bySlug(slug);
  if (!article) notFound();

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <Link href="/" className="font-mono text-xs text-neutral-500 hover:text-violet-400">
        ← tüm yazılar
      </Link>
      <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
        {article.title}
      </h1>
      <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[11px]">
        <span className="rounded-full border border-neutral-700 px-2.5 py-0.5 text-neutral-300">
          {article.author}
        </span>
        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-400">
          insana bedava
        </span>
        <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-violet-300">
          bota 0.0001 MON · article #{article.id}
        </span>
      </div>
      <p className="mt-7 border-l-2 border-violet-500/60 pl-4 text-lg italic leading-relaxed text-neutral-300">
        {article.excerpt}
      </p>
      <div className="mt-8 space-y-6 text-[17px] leading-8 text-neutral-200">
        {article.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      <div className="mt-10 rounded-lg border border-violet-500/30 bg-violet-500/5 p-4 font-mono text-[11px] text-neutral-400">
        🤖 Bir AI botu bu sayfayı şu an açsaydı <b className="text-violet-300">HTTP 402</b> alacaktı.
        Zincirde lisans satın alıp dönene kadar içerik yok.
      </div>
    </main>
  );
}
