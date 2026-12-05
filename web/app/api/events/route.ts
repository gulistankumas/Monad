import { NextResponse } from "next/server";
import { parseAbiItem } from "viem";
import { publicClient, CONTRACT, DEPLOY_BLOCK } from "@/lib/chain";

const PAID = parseAbiItem(
  "event Paid(address indexed bot, uint256 indexed articleId, uint8 licenseType, bytes32 contentHash, uint256 amount, address indexed author, uint256 authorShare, uint256 siteShare, uint64 timestamp)"
);

const CHUNK = BigInt(50); // Monad public RPC caps eth_getLogs ranges (~50 blocks)
const MAX_CHUNKS_PER_TICK = 18; // stay under the public RPC rate limit
const PARALLEL = 3;
const BATCH_DELAY_MS = 350;

type Row = {
  bot: string; articleId: number; licenseType: number; contentHash: string;
  amount: string; author: string; authorShare: string; siteShare: string;
  timestamp: number; tx: string; block: number;
};

// Module-level incremental scanner. Survives between requests on a warm
// server; a cold start simply re-scans (progressively) from the start block.
const START = process.env.SCAN_FROM_BLOCK
  ? BigInt(process.env.SCAN_FROM_BLOCK)
  : DEPLOY_BLOCK;
let cursor = START;
let rows: Row[] = [];
const seen = new Set<string>();

async function scanChunk(from: bigint, to: bigint) {
  const logs = await publicClient.getLogs({
    address: CONTRACT,
    event: PAID,
    fromBlock: from,
    toBlock: to,
  });
  for (const l of logs) {
    const key = `${l.transactionHash}-${l.logIndex}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({
      bot: l.args.bot!,
      articleId: Number(l.args.articleId),
      licenseType: Number(l.args.licenseType),
      contentHash: l.args.contentHash!,
      amount: l.args.amount!.toString(),
      author: l.args.author!,
      authorShare: l.args.authorShare!.toString(),
      siteShare: l.args.siteShare!.toString(),
      timestamp: Number(l.args.timestamp),
      tx: l.transactionHash,
      block: Number(l.blockNumber),
    });
  }
}

export async function GET() {
  try {
    const latest = await publicClient.getBlockNumber();

    let chunksDone = 0;
    outer: while (cursor <= latest && chunksDone < MAX_CHUNKS_PER_TICK) {
      const ranges: { from: bigint; to: bigint }[] = [];
      for (let i = 0; i < PARALLEL && cursor <= latest && chunksDone < MAX_CHUNKS_PER_TICK; i++) {
        const from = cursor;
        const to = cursor + CHUNK - BigInt(1) > latest ? latest : cursor + CHUNK - BigInt(1);
        ranges.push({ from, to });
        cursor = to + BigInt(1);
        chunksDone++;
      }
      const results = await Promise.allSettled(ranges.map((r) => scanChunk(r.from, r.to)));
      for (let i = 0; i < results.length; i++) {
        if (results[i].status === "rejected") {
          // rewind to the first failed chunk so nothing is skipped (rate limits etc.)
          cursor = ranges[i].from;
          break outer;
        }
      }
      await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
    }

    rows.sort((a, b) => a.block - b.block);
    const caughtUp = cursor > latest;
    return NextResponse.json({
      payments: rows,
      caughtUp,
      scannedTo: cursor.toString(),
      latest: latest.toString(),
    });
  } catch (e) {
    return NextResponse.json({ payments: rows, error: String(e).slice(0, 300) });
  }
}
