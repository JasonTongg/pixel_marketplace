"use client";

import { createContext, useContext, useState } from "react";
import { useAccount } from "wagmi";
import { usePixelMarket } from "@/lib/pixel-market";

const MarketContext = createContext(null);

export function MarketProvider({ children }) {
  const market = usePixelMarket();
  const { address } = useAccount();
  const [query, setQuery] = useState("");
  const [view, setView] = useState("all");
  const [selectedId, select] = useState(null);
  const [lastMintedId, setLastMintedId] = useState(null);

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
