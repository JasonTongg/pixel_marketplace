import type { Address } from "viem";

export type Nft = {
  id: bigint;
  name: string;
  description: string;
  category: string;
  image?: string;
  loading?: boolean;
  owner: Address;
  creator?: Address;
  price: bigint | null;
};

export type EventType = "Minted" | "Listed" | "Sale" | "Cancelled" | "Transfer";

export type MarketEvent = {
  key: string;
  type: EventType;
  tokenId: bigint;
  from?: Address;
  to?: Address;
  price?: bigint;
  timestamp?: number;
};

export type Market = {
  mode: "demo" | "onchain";
  loading: boolean;
  error?: string;
  items: Nft[];
  history: MarketEvent[];
  nextTokenId: bigint;
  maxSupply: bigint | null;
  mintPrice: bigint | null;
  mint: (listPrice: bigint | null) => Promise<bigint>;
  buy: (nft: Nft) => Promise<void>;
  list: (nft: Nft, price: bigint) => Promise<void>;
  cancel: (nft: Nft) => Promise<void>;
};
