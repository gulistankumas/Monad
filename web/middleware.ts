import { NextRequest, NextResponse } from "next/server";

// Keep the middleware dependency-free (edge runtime): UA regex inlined.
const AI_BOT_UA =
  /GPTBot|ClaudeBot|Claude-Web|CCBot|PerplexityBot|Bytespider|Google-Extended|Applebot-Extended|anthropic-ai|cohere-ai|Status402Bot/i;

/** Bots hitting the human HTML pages get a 402 pointing at the API gate. */
export function middleware(req: NextRequest) {
  const ua = req.headers.get("user-agent") ?? "";
  if (AI_BOT_UA.test(ua)) {
    const slug = req.nextUrl.pathname.split("/").pop();
    return NextResponse.json(
      {
        error: "Payment Required",
        message: `AI crawler detected. Use GET /api/content/${slug} — pay on-chain, retry with X-Payment-Tx.`,
        gate: `/api/content/${slug}`,
      },
      { status: 402 }
    );
  }
  return NextResponse.next();
}

export const config = { matcher: "/articles/:path*" };
