"use client";

// BELUM DISETUP: langkah 1.2 di LIVE_CODING.md.
// Nanti file ini menyambungkan wallet dan usePixelMarket() ke semua tampilan.
// Sementara: belum ada wallet dan belum ada data, hanya state tampilan (pencarian, tab, NFT yang dibuka).
import { createContext, useContext, useState } from "react";

const MarketContext = createContext(null);

async function belumSiap() {
  throw new Error("Not set up yet. Follow LIVE_CODING.md.");
}

export function MarketProvider({ children }) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState("all");
  const [selectedId, select] = useState(null);
  const [lastMintedId, setLastMintedId] = useState(null);

  return (
    <MarketContext.Provider
      value={{
        me: undefined,
        openConnectModal: undefined,
        loading: false,
        error: undefined,
        items: [],
        history: [],
        nextTokenId: 0n,
        maxSupply: null,
        mintPrice: null,
        mint: belumSiap,
        buy: belumSiap,
        list: belumSiap,
        cancel: belumSiap,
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
