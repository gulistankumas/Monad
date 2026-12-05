"use client";

// Salon demo: everyone in the room becomes an AI crawler for 60 seconds.
// A throwaway wallet is created in the browser, funded with a sliver of
// testnet MON, then licenses a random article by paying on Monad.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  createPublicClient,
  createWalletClient,
  custom,
  http,
  encodeFunctionData,
  formatEther,
} from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { monadTestnet, RPC_URL, CONTRACT } from "@/lib/chain";
import { ARTICLES } from "@/lib/articles";

const PAY_ABI = [
  {
    type: "function",
    name: "pay",
    stateMutability: "payable",
    inputs: [
      { name: "articleId", type: "uint256" },
      { name: "licenseType", type: "uint8" },
    ],
    outputs: [],
  },
] as const;

type Log = { t: string; cls?: string };

export default function Salon() {
  const [address, setAddress] = useState<string>("");
  const [logs, setLogs] = useState<Log[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const pkRef = useRef<`0x${string}` | null>(null);

  const log = (t: string, cls?: string) => setLogs((l) => [...l, { t, cls }]);

  useEffect(() => {
    let pk: `0x${string}` | null = null;
    try {
      pk = localStorage.getItem("salon-pk") as `0x${string}` | null;
    } catch {}
    if (!pk) {
      pk = generatePrivateKey();
      try {
        localStorage.setItem("salon-pk", pk);
      } catch {}
    }
    pkRef.current = pk;
    setAddress(privateKeyToAccount(pk).address);
  }, []);

  async function runBot() {
    if (!pkRef.current || busy) return;
    setBusy(true);
    setLogs([]);
    try {
      const account = privateKeyToAccount(pkRef.current);
      const pub = createPublicClient({ chain: monadTestnet, transport: http(RPC_URL) });
      const wallet = createWalletClient({ account, chain: monadTestnet, transport: http(RPC_URL) });

      // 1 — fund
      log("💧 cüzdana testnet MON isteniyor…");
      const f = await fetch("/api/fund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: account.address }),
      }).then((r) => r.json());
      log(f.funded ? "   fonlandı ✓" : `   ${f.reason ?? f.error ?? "fonlama yok"}`);
      if (f.funded) await new Promise((r) => setTimeout(r, 1200));

      // Boş cüzdanla ödemeye kalkma — net mesaj ver ve dur.
      const bal = await pub.getBalance({ address: account.address });
      if (bal < BigInt("1000000000000000")) {
        log("❌ cüzdanda gas için yeterli MON yok (fonlama kapalı olabilir).", "err");
        log("   organizatör: Vercel'e FUNDER_PRIVATE_KEY ekleyip redeploy edin.");
        return;
      }
      log(`   bakiye: ${formatEther(bal)} MON`);

      // 2 — pick an article (sticky per wallet: repeat runs prove the
      // durable license instead of buying a new one each time)
      let artIdx = Math.floor(Math.random() * ARTICLES.length);
      try {
        const saved = localStorage.getItem("salon-article");
        if (saved !== null) artIdx = Number(saved);
        else localStorage.setItem("salon-article", String(artIdx));
      } catch {}
      const art = ARTICLES[artIdx] ?? ARTICLES[0];
      const headers: Record<string, string> = {
        "X-Salon-Bot": "1",
        "X-Bot-Address": account.address,
      };
      log(`🤖 bot oldu: /articles/${art.slug} isteniyor…`);
      let res = await fetch(`/api/content/${art.slug}`, { headers });
      if (res.status === 200) {
        log("✅ 200 — lisansın zaten var (bir kez öde, hep oku)", "ok");
        setDone(true);
        return;
      }
      const quote = await res.json();
      log(`🛑 HTTP 402 — fiyat: ${formatEther(BigInt(quote.priceRead))} MON`, "warn");

      // 3 — pay on Monad (sync receipt)
      log("⛓️ Monad'da ödeniyor…");
      const t0 = performance.now();
      const data = encodeFunctionData({
        abi: PAY_ABI,
        functionName: "pay",
        args: [BigInt(art.id), 1],
      });
      const request = await wallet.prepareTransactionRequest({
        to: CONTRACT,
        data,
        value: BigInt(quote.priceRead),
      });
      const raw = await wallet.signTransaction(request);
      let txHash: string;
      try {
        const receipt: any = await pub.request({
          method: "eth_sendRawTransactionSync" as any,
          params: [raw] as any,
        });
        txHash = receipt.transactionHash;
      } catch {
        txHash = (await pub.request({
          method: "eth_sendRawTransaction" as any,
          params: [raw] as any,
        })) as string;
        await pub.waitForTransactionReceipt({ hash: txHash as `0x${string}` });
      }
      const ms = Math.round(performance.now() - t0);
      log(`💸 ödendi — makbuz ${ms}ms`, "ok");

      // 4 — retry with proof
      headers["X-Payment-Tx"] = txHash;
      res = await fetch(`/api/content/${art.slug}`, { headers });
      const body = await res.json();
      if (res.status === 200) {
        log(`✅ 200 — içerik lisanslandı: "${body.title}"`, "ok");
        log(`🧾 lisansın: testnet.monadvision.com/tx/${txHash.slice(0, 18)}…`);
        setDone(true);
      } else {
        log(`❌ ${res.status} — ${JSON.stringify(body).slice(0, 120)}`, "err");
      }
    } catch (e) {
      log(`❌ hata: ${String(e).slice(0, 160)}`, "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <p className="font-mono text-xs tracking-widest text-violet-400">STATUS 402 · SALON DEMO</p>
      <h1 className="mt-2 text-3xl font-bold">60 saniyeliğine bir AI botu ol.</h1>
      <p className="mt-3 text-sm text-neutral-400">
        Tarayıcında geçici bir cüzdan oluşturduk. Butona bas: bot gibi içerik
        iste, <b className="text-violet-300">402</b> ye, Monad'da öde, lisansını
        al. Ödemen <Link href="/panel" className="underline">canlı panelde</Link> görünecek.
      </p>

      <div className="mt-5 rounded-lg border border-neutral-800 p-4 font-mono text-[11px]">
        <p className="text-neutral-500">geçici bot cüzdanın</p>
        <p className="mt-1 break-all text-violet-300">{address || "oluşturuluyor…"}</p>
      </div>

      <button
        onClick={runBot}
        disabled={busy || !address}
        className="mt-5 w-full rounded-lg bg-violet-600 py-3 font-semibold transition hover:bg-violet-500 disabled:opacity-40"
      >
        {busy ? "bot çalışıyor…" : done ? "tekrar çalıştır (lisans hatırlanır)" : "🤖 Botu Çalıştır"}
      </button>

      <div className="mt-5 min-h-40 rounded-lg border border-neutral-800 bg-neutral-900/50 p-4 font-mono text-[11px] leading-relaxed">
        {logs.length === 0 && <p className="text-neutral-600">çıktı burada akacak…</p>}
        {logs.map((l, i) => (
          <p
            key={i}
            className={
              l.cls === "ok"
                ? "text-emerald-400"
                : l.cls === "warn"
                ? "text-amber-400"
                : l.cls === "err"
                ? "text-red-400"
                : "text-neutral-300"
            }
          >
            {l.t}
          </p>
        ))}
      </div>

      <p className="mt-4 font-mono text-[10px] text-neutral-600">
        testnet · gerçek para değildir · cüzdan yalnızca bu tarayıcıda yaşar
      </p>
    </main>
  );
}
