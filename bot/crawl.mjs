// Status402Bot — an AI crawler that licenses content before reading it.
//
// Flow per article:
//   1. read the publisher's on-chain catalog (binding robots.txt)
//   2. GET the page       -> 402 Payment Required + price quote
//   3. pay() on Monad     -> eth_sendRawTransactionSync (sub-second receipt)
//   4. GET again w/ tx    -> 200, content served
//
// Usage: node crawl.mjs [--train] [--pages N] [--base URL]

import "dotenv/config";
import {
  createPublicClient,
  createWalletClient,
  http,
  encodeFunctionData,
  formatEther,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { STATUS402_ABI, LICENSE } from "./abi.mjs";

const RPC = process.env.MONAD_RPC_URL ?? "https://testnet-rpc.monad.xyz";
const CONTRACT = process.env.CONTRACT_ADDRESS;
const PK = process.env.BOT_PRIVATE_KEY;
if (!CONTRACT || !PK) {
  console.error("CONTRACT_ADDRESS / BOT_PRIVATE_KEY missing (.env)");
  process.exit(1);
}

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);

const BASE = (opt("--base", process.env.SITE_BASE_URL ?? "http://localhost:3000")).replace(/\/$/, "");
const WANT = flag("--train") ? LICENSE.TRAIN : LICENSE.READ;
const UA = "Status402Bot/1.0 (+https://github.com/gulistankumas/Monad)";

const monad = {
  id: 10143,
  name: "Monad Testnet",
  nativeCurrency: { name: "MON", symbol: "MON", decimals: 18 },
  rpcUrls: { default: { http: [RPC] } },
};

const account = privateKeyToAccount(PK);
const pub = createPublicClient({ chain: monad, transport: http(RPC) });
const wallet = createWalletClient({ account, chain: monad, transport: http(RPC) });

/** Pay and wait for receipt; prefers eth_sendRawTransactionSync. */
async function payFor(articleId, licenseType, price) {
  const data = encodeFunctionData({
    abi: STATUS402_ABI,
    functionName: "pay",
    args: [BigInt(articleId), licenseType],
  });
  const request = await wallet.prepareTransactionRequest({
    to: CONTRACT,
    data,
    value: price,
  });
  const raw = await wallet.signTransaction(request);

  try {
    // Monad-native: returns the full receipt synchronously.
    const receipt = await pub.request({
      method: "eth_sendRawTransactionSync",
      params: [raw],
    });
    return { hash: receipt.transactionHash, sync: true };
  } catch (e) {
    // Fallback: classic async send + wait.
    const hash = await pub.request({ method: "eth_sendRawTransaction", params: [raw] });
    await pub.waitForTransactionReceipt({ hash });
    return { hash, sync: false };
  }
}

async function fetchArticle(slug, txHash) {
  const headers = { "User-Agent": UA, "X-Bot-Address": account.address };
  if (txHash) headers["X-Payment-Tx"] = txHash;
  const res = await fetch(`${BASE}/api/content/${slug}`, { headers });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function main() {
  console.log(`\n🤖 Status402Bot  wallet=${account.address}`);
  console.log(`   target=${BASE}  license=${WANT === LICENSE.TRAIN ? "TRAIN" : "READ"}\n`);

  const bal = await pub.getBalance({ address: account.address });
  console.log(`   balance: ${formatEther(bal)} MON`);

  // 1 — on-chain robots.txt: read the catalog BEFORE visiting the site.
  console.log("\n📖 Reading publisher catalog from Monad (on-chain robots.txt)...");
  const [site, [ids, arts]] = await Promise.all([
    pub.readContract({ address: CONTRACT, abi: STATUS402_ABI, functionName: "getSite", args: [0n] }),
    pub.readContract({ address: CONTRACT, abi: STATUS402_ABI, functionName: "catalogOf", args: [0n] }),
  ]);
  console.log(`   site: "${site.name}"  terms=${site.termsHash.slice(0, 18)}…`);
  for (let i = 0; i < ids.length; i++) {
    console.log(
      `   #${ids[i]} /${arts[i].slug}  READ=${formatEther(arts[i].priceRead)} MON  TRAIN=${formatEther(arts[i].priceRead * 10n)} MON`
    );
  }

  const limit = Math.min(Number(opt("--pages", ids.length)), ids.length);
  let paidTotal = 0n;
  const times = [];

  for (let i = 0; i < limit; i++) {
    const articleId = ids[i];
    const art = arts[i];
    const price = WANT === LICENSE.TRAIN ? art.priceRead * 10n : art.priceRead;
    console.log(`\n—— /${art.slug}`);

    // 2 — first request: expect 402 (or 200 if we already own a license)
    let r = await fetchArticle(art.slug);
    if (r.status === 200) {
      console.log(`   ✅ 200 — existing license recognized, no payment (pay once, read forever)`);
      continue;
    }
    if (r.status !== 402) {
      console.log(`   ⚠️ unexpected status ${r.status}:`, r.body);
      continue;
    }
    console.log(`   🛑 402 Payment Required — quote: READ=${formatEther(BigInt(r.body.priceRead ?? price))} MON`);

    // 3 — pay on Monad
    const t0 = performance.now();
    const { hash, sync } = await payFor(articleId, WANT, price);
    const payMs = Math.round(performance.now() - t0);

    // 4 — retry with proof
    r = await fetchArticle(art.slug, hash);
    const totalMs = Math.round(performance.now() - t0);

    if (r.status === 200) {
      paidTotal += price;
      times.push(totalMs);
      console.log(`   💸 paid ${formatEther(price)} MON (${sync ? "sync" : "async"} receipt in ${payMs}ms)`);
      console.log(`   ✅ 200 — licensed & served in ${totalMs}ms  tx=${hash.slice(0, 22)}…`);
      console.log(`   📄 "${(r.body.title ?? "").slice(0, 60)}"`);
    } else {
      console.log(`   ❌ still ${r.status} after payment:`, r.body);
    }
  }

  console.log(`\n═══ crawl done: ${times.length} pages licensed, ${formatEther(paidTotal)} MON spent`);
  if (times.length) {
    console.log(`    avg pay→content: ${Math.round(times.reduce((a, b) => a + b, 0) / times.length)}ms`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
