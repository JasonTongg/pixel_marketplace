"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useAccount } from "wagmi";
import { CONTRACT_ADDRESS } from "@/lib/contract";
import { useDemoMarket } from "@/lib/market/use-demo-market";
import { useOnchainMarket } from "@/lib/market/use-onchain-market";
import type { Market } from "@/lib/types";
import type { Address } from "viem";

const useMarketSource = CONTRACT_ADDRESS ? useOnchainMarket : useDemoMarket;

export type View = "all" | "mine";

type MarketContextValue = Market & {
  me: Address | undefined;
  query: string;
  setQuery: (q: string) => void;
  view: View;
  setView: (v: View) => void;
  selectedId: bigint | null;
  select: (id: bigint | null) => void;
  lastMintedId: bigint | null;
  setLastMintedId: (id: bigint | null) => void;
};

const MarketContext = createContext<MarketContextValue | null>(null);

export function MarketProvider({ children }: { children: ReactNode }) {
  const market = useMarketSource();
  const { address } = useAccount();
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>("all");
  const [selectedId, select] = useState<bigint | null>(null);
  const [lastMintedId, setLastMintedId] = useState<bigint | null>(null);

  return (
    <MarketContext.Provider
      value={{
        ...market,
        me: address,
        query,
        setQuery,
        view,
        setView,
        selectedId,
        select,
        lastMintedId,
        setLastMintedId,
      }}
    >
      {children}
    </MarketContext.Provider>
  );
}

export function useMarket() {
  const ctx = useContext(MarketContext);
  if (!ctx) throw new Error("useMarket must be used inside <MarketProvider>");
  return ctx;
}
