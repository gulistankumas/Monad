import { NextRequest, NextResponse } from "next/server";
import { bySlug } from "@/lib/articles";
import {
  publicClient,
  CONTRACT,
  STATUS402_ABI,
  LICENSE,
  AI_BOT_UA,
  monadTestnet,
} from "@/lib/chain";


/**
 * The 402 gate. Completely stateless: the only source of truth is the
 * Status402 contract on Monad. A bot proves itself with X-Payment-Tx —
 * we read the payer from the receipt, then check hasLicense on-chain.
 * Licenses are durable: pay once, read forever.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const article = bySlug(slug);
  if (!article) {
    return NextResponse.json({ error: "unknown article" }, { status: 404 });
  }

  const ua = req.headers.get("user-agent") ?? "";
  // Browsers can't spoof User-Agent via fetch; the salon demo marks itself
  // as a bot with an explicit header instead.
  const isBot = AI_BOT_UA.test(ua) || req.headers.get("x-salon-bot") === "1";

  // Humans (and anything we don't recognize as an AI crawler) read free.
  if (!isBot) return serve(article);

  const txHash = req.headers.get("x-payment-tx") as `0x${string}` | null;
  let botAddr = req.headers.get("x-bot-address") as `0x${string}` | null;

  // Identify the bot: by declared address, or by the payer of the tx.
  // (Demo simplification: production would demand a signed challenge
  // proving address ownership — stated in the README.)
  if (!botAddr && txHash) {
    try {
      const receipt = await publicClient.getTransactionReceipt({ hash: txHash });
      if (receipt.status === "success" && receipt.to?.toLowerCase() === CONTRACT.toLowerCase()) {
        botAddr = receipt.from;
      }
    } catch {}
  }

  if (botAddr) {
    // The license lives on-chain, durable: pay once, read forever.
    // Fresh payments land in ~0.5s; retry briefly to cover state lag.
    for (let attempt = 0; attempt < (txHash ? 5 : 1); attempt++) {
      try {
        const licensed = await publicClient.readContract({
          address: CONTRACT,
          abi: STATUS402_ABI,
          functionName: "hasLicense",
          args: [botAddr, BigInt(article.id), LICENSE.READ],
        });
        if (licensed) return serve(article, botAddr);
      } catch {}
      await new Promise((r) => setTimeout(r, 350));
    }
  }

  // No valid license -> HTTP 402 with an on-chain quote.
  const priceRead = BigInt("100000000000000"); // 0.0001 MON (catalog is also on-chain)
  return NextResponse.json(
    {
      error: "Payment Required",
      message:
        "AI crawler detected. License this content on-chain, then retry with the X-Payment-Tx header.",
      chainId: monadTestnet.id,
      contract: CONTRACT,
      articleId: article.id,
      priceRead: priceRead.toString(),
      priceTrain: (priceRead * BigInt(10)).toString(),
      method: "pay(uint256 articleId, uint8 licenseType)",
      licenseTypes: { READ: 1, TRAIN: 2 },
      catalog: "catalogOf(0) — the binding, on-chain robots.txt",
    },
    { status: 402, headers: { "x-status402": "payment-required" } }
  );
}

function serve(
  article: NonNullable<ReturnType<typeof bySlug>>,
  licensee?: string
) {
  return NextResponse.json(
    {
      slug: article.slug,
      title: article.title,
      author: article.author,
      body: article.body.join("\n\n"),
      ...(licensee ? { licensedTo: licensee } : {}),
    },
    { headers: licensee ? { "x-status402": "licensed" } : {} }
  );
}
