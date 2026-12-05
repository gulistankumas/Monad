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
      <h1 className="mt-4 text-3xl font-bold tracking-tight">{article.title}</h1>
      <p className="mt-2 font-mono text-xs text-neutral-500">
        {article.author} · article #{article.id} · insanlara bedava, botlara 0.001 MON
      </p>
      <div className="prose prose-invert mt-8 space-y-4 text-neutral-300">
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
