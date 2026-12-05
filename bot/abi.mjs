export const STATUS402_ABI = [
  {
    type: "function",
    name: "catalogOf",
    stateMutability: "view",
    inputs: [{ name: "siteId", type: "uint256" }],
    outputs: [
      { name: "ids", type: "uint256[]" },
      {
        name: "arts",
        type: "tuple[]",
        components: [
          { name: "siteId", type: "uint256" },
          { name: "author", type: "address" },
          { name: "slug", type: "string" },
          { name: "priceRead", type: "uint256" },
          { name: "contentHash", type: "bytes32" },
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
    type: "function",
    name: "pay",
    stateMutability: "payable",
    inputs: [
      { name: "articleId", type: "uint256" },
      { name: "licenseType", type: "uint8" },
    ],
    outputs: [],
  },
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
];

export const LICENSE = { READ: 1, TRAIN: 2 };
