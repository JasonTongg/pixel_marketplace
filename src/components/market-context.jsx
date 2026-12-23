"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import { createContext, useContext, useState } from "react";
import { useAccount } from "wagmi";
import { ipfsToHttp, useMetadata } from "@/lib/metadata";
import { usePixelMarket } from "@/lib/pixel-market";

const MarketContext = createContext(null);

// One contract event → one row of the History table
function toHistoryRow(log) {
  const { eventName, args } = log;
  const row = {
    key: `${log.transactionHash}-${log.logIndex}`,
    tokenId: args.id,
    timestamp: Number(log.blockTimestamp),
  };

  if (eventName === "Minted") return { ...row, type: "Minted", to: args.ke };
  if (eventName === "Listed") return { ...row, type: "Listed", price: args.harga };
  if (eventName === "Cancelled") return { ...row, type: "Cancelled" };
  return { ...row, type: "Sale", from: args.dari, to: args.ke, price: args.harga };
}

// Shares the data from usePixelMarket() (src/lib/pixel-market.js) with every component.
// It adds what the UI needs on top: metadata from IPFS, History rows and the creator of each NFT.
export function MarketProvider({ children }) {
  const market = usePixelMarket();
  const { address } = useAccount();
  const { openConnectModal } = useConnectModal();
  const metadata = useMetadata(market.nfts.map((nft) => nft.uri));
  const history = market.history.map(toHistoryRow);

  const [query, setQuery] = useState("");
  const [view, setView] = useState("all");
  const [selectedId, select] = useState(null);
  const [lastMintedId, setLastMintedId] = useState(null);

  const items = market.nfts
    .map((nft) => {
      const info = metadata[nft.uri];
      const minted = history.find((row) => row.type === "Minted" && row.tokenId === nft.id);

      return {
        id: nft.id,
        owner: nft.pemilik,
        price: nft.harga > 0n ? nft.harga : null,
        creator: minted?.to,
        name: info?.name ?? `Pixel #${nft.id}`,
        description: info?.description ?? "",
        category: info?.attributes?.find((attribute) => attribute.trait_type === "Category")?.value ?? "",
        image: info?.image ? ipfsToHttp(info.image) : undefined,
        loading: info === undefined,
      };
    })
    .reverse(); // newest first

  // Mint, then (optionally) list the new NFT right away
  async function mint(listPrice) {
    const id = BigInt(market.nfts.length);
    await market.mint();
    if (listPrice) await market.list(id, listPrice);
    return id;
  }

  return (
    <MarketContext.Provider
      value={{
        me: address,
        openConnectModal,
        loading: market.loading,
        error: market.error ? "Couldn't read the Pixel Market contract on Sepolia." : undefined,
        items,
        history,
        nextTokenId: BigInt(market.nfts.length),
        maxSupply: market.maxSupply ?? null,
        mintPrice: market.mintPrice ?? null,
        mint,
        buy: (nft) => market.buy(nft.id, nft.price),
        list: (nft, harga) => market.list(nft.id, harga),
        cancel: (nft) => market.cancel(nft.id),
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
