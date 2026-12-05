"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ARTICLES } from "@/lib/articles";

type Payment = {
  bot: string;
  articleId: number;
  licenseType: number;
  contentHash: string;
  amount: string;
  author: string;
  authorShare: string;
  siteShare: string;
  timestamp: number;
  tx: string;
};

const MON = (wei: string | bigint) =>
  (Number(BigInt(wei)) / 1e18).toFixed(5).replace(/\.?0+$/, "") || "0";

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export default function Panel() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    try {
      setOrigin(window.location.origin);
    } catch {}
  }, []);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const r = await fetch("/api/events", { cache: "no-store" });
        const j = await r.json();
        if (alive && j.payments) {
          setPayments(j.payments);
          setUpdatedAt(new Date());
        }
      } catch {}
    };
    tick();
    const t = setInterval(tick, 2500);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const stats = useMemo(() => {
    let total = BigInt(0), authors = BigInt(0), site = BigInt(0);
    for (const p of payments) {
      total += BigInt(p.amount);
      authors += BigInt(p.authorShare);
      site += BigInt(p.siteShare);
    }
    return { total, authors, site, count: payments.length };
  }, [payments]);

  // Compliance view: license portfolio per bot.
  const byBot = useMemo(() => {
    const m = new Map<string, Payment[]>();
    for (const p of payments) {
      m.set(p.bot, [...(m.get(p.bot) ?? []), p]);
    }
    return [...m.entries()];
  }, [payments]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex items-baseline justify-between">
        <div>
          <p className="font-mono text-xs tracking-widest text-violet-400">
            STATUS 402 · CANLI PANEL
          </p>
          <h1 className="mt-1 text-3xl font-bold">Lisans Sicili</h1>
        </div>
        <Link href="/" className="font-mono text-xs text-neutral-500 hover:text-violet-400">
          ← site
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Toplam lisans", String(stats.count)],
          ["Toplam gelir", `${MON(stats.total)} MON`],
          ["Yazarlara (%70)", `${MON(stats.authors)} MON`],
          ["Siteye (%30)", `${MON(stats.site)} MON`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg border border-neutral-800 p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">{k}</p>
            <p className="mt-1 text-2xl font-bold text-violet-300">{v}</p>
          </div>
        ))}
      </div>

      {origin && (
        <div className="mt-6 flex items-center gap-4 rounded-lg border border-violet-500/30 bg-violet-500/5 p-4">
          {/* QR içeriği yalnızca bu sitenin URL'si */}
          <img
            src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(origin + "/salon")}`}
            alt="Salon demo QR"
            width={120}
            height={120}
            className="rounded bg-white p-1"
          />
          <div>
            <p className="font-semibold text-violet-300">📱 Sen de bot ol!</p>
            <p className="mt-1 text-sm text-neutral-400">
              QR'ı okut, tek tuşla kendi botunu çalıştır — ödemen bu panele düşsün.
            </p>
            <p className="mt-1 font-mono text-[10px] text-neutral-500">{origin}/salon</p>
          </div>
        </div>
      )}

      <section className="mt-10">
        <h2 className="font-mono text-xs uppercase tracking-widest text-neutral-400">
          Son ödemeler · zincirden canlı
        </h2>
        <div className="mt-3 overflow-x-auto rounded-lg border border-neutral-800">
          <table className="w-full text-left font-mono text-xs">
            <thead className="border-b border-neutral-800 text-neutral-500">
              <tr>
                <th className="p-3">bot</th>
                <th className="p-3">makale</th>
                <th className="p-3">lisans</th>
                <th className="p-3">tutar</th>
                <th className="p-3">yazar payı</th>
                <th className="p-3">tx</th>
              </tr>
            </thead>
            <tbody>
              {[...payments].reverse().slice(0, 25).map((p) => (
                <tr key={p.tx + p.articleId} className="border-b border-neutral-900">
                  <td className="p-3 text-neutral-300">{short(p.bot)}</td>
                  <td className="p-3">#{p.articleId} {ARTICLES[p.articleId]?.title.slice(0, 24)}…</td>
                  <td className="p-3">
                    <span className={p.licenseType === 2 ? "text-amber-400" : "text-emerald-400"}>
                      {p.licenseType === 2 ? "TRAIN" : "READ"}
                    </span>
                  </td>
                  <td className="p-3">{MON(p.amount)} MON</td>
                  <td className="p-3 text-neutral-400">{MON(p.authorShare)} → {short(p.author)}</td>
                  <td className="p-3">
                    <a
                      className="text-violet-400 underline"
                      target="_blank"
                      href={`https://testnet.monadvision.com/tx/${p.tx}`}
                    >
                      {p.tx.slice(0, 10)}…
                    </a>
                  </td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr>
                  <td className="p-6 text-neutral-600" colSpan={6}>
                    Henüz ödeme yok — botu çalıştırın: <b>node bot/crawl.mjs</b>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-mono text-xs uppercase tracking-widest text-neutral-400">
          Uyum görünümü · bot başına lisans portföyü
        </h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {byBot.map(([bot, ps]) => (
            <div key={bot} className="rounded-lg border border-neutral-800 p-4">
              <p className="font-mono text-sm text-violet-300">{short(bot)}</p>
              <p className="font-mono text-[10px] text-neutral-500">
                {ps.length} lisans · {MON(ps.reduce((s, p) => s + BigInt(p.amount), BigInt(0)))} MON
              </p>
              <ul className="mt-2 space-y-1 font-mono text-[11px] text-neutral-400">
                {ps.map((p) => (
                  <li key={p.tx + p.articleId}>
                    #{p.articleId} · {p.licenseType === 2 ? "TRAIN" : "READ"} · hash{" "}
                    {p.contentHash.slice(0, 12)}…
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {byBot.length === 0 && (
            <p className="font-mono text-xs text-neutral-600">Henüz lisanslı bot yok.</p>
          )}
        </div>
      </section>

      <p className="mt-8 font-mono text-[10px] text-neutral-600">
        {updatedAt ? `son güncelleme ${updatedAt.toLocaleTimeString()}` : "yükleniyor…"} · veriler
        doğrudan Monad testnet'ten okunuyor, sunucuda hiçbir kayıt tutulmuyor
      </p>
    </main>
  );
}
