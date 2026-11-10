"use client";

import { useMemo, useState } from "react";
import { getAddress, keccak256, parseEther, toHex, type Address } from "viem";
import { useAccount } from "wagmi";
import { useNow } from "@/lib/use-now";
import type { Market, MarketEvent, Nft } from "@/lib/types";

const fake = (handle: string): Address =>
  getAddress(keccak256(toHex(handle)).slice(0, 42));

const A = {
  mira: fake("mira"),
  kotaro: fake("kotaro"),
  jules: fake("jules"),
  noir: fake("noir_lab"),
  sofia: fake("sofiaart"),
  bram: fake("bram"),
  data: fake("datawave"),
  paper: fake("papercut"),
  tide: fake("tidepool"),
  nina: fake("nina.k"),
  grainy: fake("grainy"),
};

const eth = (v: string) => parseEther(v as `${number}`);

const SEED_ITEMS: Nft[] = [
  { id: 0n, name: "Blue Hour", description: "A single circle drifting past a square, frozen mid-orbit.", category: "Art", creator: A.mira, owner: A.mira, price: eth("0.45") },
  { id: 1n, name: "Ember Field", description: "Two shapes, one moment of balance.", category: "Art", creator: A.kotaro, owner: A.jules, price: eth("1.2") },
  { id: 2n, name: "Night Shift", description: "A calm study in overlap and negative space.", category: "Photography", creator: A.noir, owner: A.noir, price: null },
  { id: 3n, name: "Quiet Grid", description: "Bold geometry pulled from the collection palette.", category: "Art", creator: A.sofia, owner: A.bram, price: eth("0.32") },
  { id: 4n, name: "Signal", description: "Generated at mint time. No two are alike.", category: "Music", creator: A.data, owner: A.data, price: eth("2.05") },
  { id: 5n, name: "Sunday Shapes", description: "Two shapes, one moment of balance.", category: "Gaming", creator: A.paper, owner: A.paper, price: eth("0.15") },
  { id: 6n, name: "Deep Water", description: "A calm study in overlap and negative space.", category: "Photography", creator: A.tide, owner: A.nina, price: eth("0.95") },
  { id: 7n, name: "Halftone", description: "Bold geometry pulled from the collection palette.", category: "Music", creator: A.grainy, owner: A.grainy, price: eth("0.6") },
  { id: 8n, name: "Paper Moon", description: "A single circle drifting past a square, frozen mid-orbit.", category: "Art", creator: A.paper, owner: A.paper, price: null },
].reverse();

const HOUR = 3600;
const DAY = 24 * HOUR;
type SeedEvent = Omit<MarketEvent, "timestamp"> & { ago: number };
const SEED_EVENTS: SeedEvent[] = [
  { key: "s1", type: "Sale", tokenId: 1n, from: A.kotaro, to: A.jules, price: eth("0.9"), ago: 2 * HOUR },
  { key: "s2", type: "Sale", tokenId: 6n, from: A.tide, to: A.nina, price: eth("0.7"), ago: 5 * HOUR },
  { key: "s3", type: "Sale", tokenId: 3n, from: A.sofia, to: A.bram, price: eth("0.25"), ago: DAY + HOUR },
  { key: "m8", type: "Minted", tokenId: 7n, to: A.grainy, ago: 2 * DAY },
  { key: "m6", type: "Minted", tokenId: 5n, to: A.paper, ago: 3 * DAY },
  { key: "m5", type: "Minted", tokenId: 4n, to: A.data, ago: 4 * DAY },
  { key: "m9", type: "Minted", tokenId: 8n, to: A.paper, ago: 4 * DAY + HOUR },
  { key: "m4", type: "Minted", tokenId: 3n, to: A.sofia, ago: 5 * DAY },
  { key: "m7", type: "Minted", tokenId: 6n, to: A.tide, ago: 6 * DAY },
  { key: "m3", type: "Minted", tokenId: 2n, to: A.noir, ago: 8 * DAY },
  { key: "m2", type: "Minted", tokenId: 1n, to: A.kotaro, ago: 9 * DAY },
  { key: "m1", type: "Minted", tokenId: 0n, to: A.mira, ago: 14 * DAY },
];

const ADJ = ["Quiet", "Electric", "Paper", "Velvet", "Hollow", "Neon", "Distant", "Golden", "Static", "Midnight", "Soft", "Broken"];
const NOUN = ["Moon", "Signal", "Garden", "Orbit", "Tide", "Echo", "Grid", "Bloom", "Horizon", "Circuit", "Ember", "Window"];
const CATS = ["Art", "Photography", "Music", "Gaming"];
const DESCS = [
  "A single circle drifting past a square, frozen mid-orbit.",
  "Two shapes, one moment of balance.",
  "Generated at mint time. No two are alike.",
  "Bold geometry pulled from the collection palette.",
  "A calm study in overlap and negative space.",
];
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

const delay = () => new Promise((r) => setTimeout(r, 700));
const nowSec = () => Math.floor(Date.now() / 1000);

export function useDemoMarket(): Market {
  const { address } = useAccount();
  const now = useNow();
  const [items, setItems] = useState<Nft[]>(SEED_ITEMS);
  const [userEvents, setUserEvents] = useState<MarketEvent[]>([]);

  const history = useMemo(
    () => [
      ...userEvents,
      ...SEED_EVENTS.map(({ ago, ...e }) => ({
        ...e,
        timestamp: now ? now - ago : undefined,
      })),
    ],
    [userEvents, now],
  );

  const nextTokenId = BigInt(items.length);

  const requireWallet = () => {
    if (!address) throw new Error("Connect your wallet first.");
    return address;
  };
  const log = (e: Omit<MarketEvent, "key" | "timestamp">) =>
    setUserEvents((prev) => [
      { ...e, key: `u${prev.length}-${e.type}-${e.tokenId}`, timestamp: nowSec() },
      ...prev,
    ]);
  const update = (id: bigint, patch: Partial<Nft>) =>
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  return {
    mode: "demo",
    loading: false,
    items,
    history,
    nextTokenId,
    maxSupply: null,
    mintPrice: eth("0.01"),

    async mint(listPrice) {
      const me = requireWallet();
      await delay();
      const id = nextTokenId;
      const nft: Nft = {
        id,
        name: `${pick(ADJ)} ${pick(NOUN)}`,
        description: pick(DESCS),
        category: pick(CATS),
        creator: me,
        owner: me,
        price: listPrice,
      };
      setItems((prev) => [nft, ...prev]);
      log({ type: "Minted", tokenId: id, to: me });
      if (listPrice) log({ type: "Listed", tokenId: id, from: me, price: listPrice });
      return id;
    },

    async buy(nft) {
      const me = requireWallet();
      if (nft.price === null) throw new Error("This NFT is not for sale.");
      await delay();
      update(nft.id, { owner: me, price: null });
      log({ type: "Sale", tokenId: nft.id, from: nft.owner, to: me, price: nft.price });
    },

    async list(nft, price) {
      const me = requireWallet();
      await delay();
      update(nft.id, { price });
      log({ type: "Listed", tokenId: nft.id, from: me, price });
    },

    async cancel(nft) {
      const me = requireWallet();
      await delay();
      update(nft.id, { price: null });
      log({ type: "Cancelled", tokenId: nft.id, from: me });
    },
  };
}
