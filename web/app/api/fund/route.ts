import { NextRequest, NextResponse } from "next/server";
import { createWalletClient, http, parseEther, isAddress } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { publicClient, monadTestnet, RPC_URL } from "@/lib/chain";

const FUND_AMOUNT = parseEther("0.025"); // 1 pay() incl. gas (~0.0202) + buffer
const ALREADY_FUNDED = parseEther("0.018"); // stateless guard: skip rich wallets

/**
 * Salon demo faucet: tops up a throwaway audience wallet with a tiny
 * amount of testnet MON. Stateless guard — if the wallet already holds
 * enough, it is refused (the chain itself is the rate limiter).
 */
export async function POST(req: NextRequest) {
  const pk = process.env.FUNDER_PRIVATE_KEY as `0x${string}` | undefined;
  if (!pk) {
    return NextResponse.json({ error: "funding disabled" }, { status: 503 });
  }

  const { address } = await req.json().catch(() => ({}));
  if (!address || !isAddress(address)) {
    return NextResponse.json({ error: "bad address" }, { status: 400 });
  }

  const balance = await publicClient.getBalance({ address });
  if (balance >= ALREADY_FUNDED) {
    return NextResponse.json({ funded: false, reason: "already funded" });
  }

  const funder = privateKeyToAccount(pk);
  const wallet = createWalletClient({
    account: funder,
    chain: monadTestnet,
    transport: http(RPC_URL),
  });

  // One retry for nonce races when several people scan at once.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const hash = await wallet.sendTransaction({ to: address, value: FUND_AMOUNT });
      return NextResponse.json({ funded: true, hash });
    } catch (e) {
      if (attempt === 1) {
        return NextResponse.json({ error: String(e).slice(0, 200) }, { status: 500 });
      }
      await new Promise((r) => setTimeout(r, 400 + Math.random() * 600));
    }
  }
  return NextResponse.json({ error: "unreachable" }, { status: 500 });
}
