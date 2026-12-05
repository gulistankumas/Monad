import { createPublicClient, http, defineChain } from "viem";

export const CONTRACT = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS ??
  "0x0e1ead8D000dc8Ba7179596A6005cb49908EE794") as `0x${string}`;

export const DEPLOY_BLOCK = BigInt(85522857);

export const RPC_URL =
  process.env.NEXT_PUBLIC_MONAD_RPC_URL ?? "https://testnet-rpc.monad.xyz";

export const monadTestnet = defineChain({
  id: 10143,
  name: "Monad Testnet",
  nativeCurrency: { name: "MON", symbol: "MON", decimals: 18 },
  rpcUrls: { default: { http: [RPC_URL] } },
  blockExplorers: {
    default: { name: "MonadVision", url: "https://testnet.monadvision.com" },
  },
});

export const publicClient = createPublicClient({
  chain: monadTestnet,
  transport: http(RPC_URL),
});

export const STATUS402_ABI = [
  {
    type: "function",
    name: "hasLicense",
    stateMutability: "view",
    inputs: [
      { name: "bot", type: "address" },
      { name: "articleId", type: "uint256" },
      { name: "licenseType", type: "uint8" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "getLicense",
    stateMutability: "view",
    inputs: [
      { name: "bot", type: "address" },
      { name: "articleId", type: "uint256" },
    ],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "licenseType", type: "uint8" },
          { name: "contentHash", type: "bytes32" },
          { name: "amountPaid", type: "uint256" },
          { name: "timestamp", type: "uint64" },
        ],
      },
    ],
  },
  {
    type: "function",
    name: "getSite",
    stateMutability: "view",
    inputs: [{ name: "siteId", type: "uint256" }],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "owner", type: "address" },
          { name: "payout", type: "address" },
          { name: "name", type: "string" },
          { name: "termsHash", type: "bytes32" },
        ],
      },
    ],
  },
  {
    type: "event",
    name: "Paid",
    inputs: [
      { name: "bot", type: "address", indexed: true },
      { name: "articleId", type: "uint256", indexed: true },
      { name: "licenseType", type: "uint8", indexed: false },
      { name: "contentHash", type: "bytes32", indexed: false },
      { name: "amount", type: "uint256", indexed: false },
      { name: "author", type: "address", indexed: true },
      { name: "authorShare", type: "uint256", indexed: false },
      { name: "siteShare", type: "uint256", indexed: false },
      { name: "timestamp", type: "uint64", indexed: false },
    ],
  },
] as const;

export const LICENSE = { READ: 1, TRAIN: 2 } as const;

/** Known AI crawler User-Agents + our own demo bot. */
export const AI_BOT_UA =
  /GPTBot|ClaudeBot|Claude-Web|CCBot|PerplexityBot|Bytespider|Google-Extended|Applebot-Extended|anthropic-ai|cohere-ai|Status402Bot/i;
