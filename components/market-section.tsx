"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useState } from "react";
import { sameAddress } from "@/lib/format";
import { useIsMobile } from "@/lib/use-mobile";
import { useMarket, type View } from "./market-context";
import { NftCard } from "./nft-card";

type Sale = "any" | "listed" | "unlisted";

export function MarketSection() {
  const { items, me, query, view, setView, loading, error } = useMarket();
  const { openConnectModal } = useConnectModal();
  const [showAll, setShowAll] = useState(false);
  const [sale, setSale] = useState<Sale>("any");
  const PAGE_SIZE = useIsMobile() ? 6 : 8;

  const q = query.trim().toLowerCase();
  const mineCount = me ? items.filter((x) => sameAddress(x.owner, me)).length : 0;
  const needConnect = view === "mine" && !me;

  const base = needConnect
    ? []
    : items
        .filter((x) => view === "all" || sameAddress(x.owner, me))
        .filter(
          (x) =>
            !q ||
            x.name.toLowerCase().includes(q) ||
            x.category.toLowerCase().includes(q) ||
            `#${x.id}` === q ||
            x.owner.toLowerCase().includes(q) ||
            !!x.creator?.toLowerCase().includes(q),
        );
  const listedCount = base.filter((x) => x.price !== null).length;
  const visible = base.filter((x) => sale === "any" || (sale === "listed") === (x.price !== null));
  const shown = showAll ? visible : visible.slice(0, PAGE_SIZE);

  const tabs: { id: View; label: string; count: number | string }[] = [
    { id: "all", label: "All NFTs", count: items.length },
    { id: "mine", label: "My NFTs", count: me ? mineCount : "–" },
  ];

  const filters: { id: Sale; label: string; count: number }[] = [
    { id: "any", label: "All", count: base.length },
    { id: "listed", label: "For sale", count: listedCount },
    { id: "unlisted", label: "Not for sale", count: base.length - listedCount },
  ];

  return (
    <section id="market" className="flex scroll-mt-6 flex-col gap-4 md:gap-6">
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
        <div
          role="tablist"
          aria-label="Which NFTs to show"
          className="grid grid-cols-2 gap-1 rounded-xl bg-track p-1 md:flex md:rounded-[14px]"
        >
          {tabs.map((t) => {
            const active = view === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setView(t.id)}
                className={`flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[9px] px-2.5 text-sm font-semibold md:gap-2 md:rounded-[10px] md:px-4 md:text-[15px] ${
                  active ? "bg-white text-ink shadow-[0_1px_2px_rgb(20_20_30/0.08)]" : "text-body"
                }`}
              >
                {t.label}
                <span className={`rounded-full px-[7px] py-px text-xs md:px-2 md:py-0.5 ${active ? "bg-ink text-white" : "bg-chip text-ink"}`}>
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        <div role="group" aria-label="Filter by sale status" className="flex gap-2 overflow-x-auto">
          {filters.map((f) => {
            const active = sale === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSale(f.id);
                  setShowAll(false);
                }}
                className={`flex h-9 flex-none cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold md:h-10 md:px-4 ${
                  active ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink"
                }`}
              >
                {f.label}
                <span className={active ? "text-white/70" : "text-muted"}>{f.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && <Empty>{error}</Empty>}

      {needConnect ? (
        <div className="flex flex-col items-center gap-3.5 rounded-2xl border border-line bg-white px-5 py-7 text-center md:gap-4 md:p-10">
          <p className="text-[15px] leading-normal text-body md:text-base">Connect your wallet to see the NFTs you own from this collection.</p>
          <button
            type="button"
            onClick={openConnectModal}
            className="h-11 cursor-pointer rounded-xl bg-ink px-5 text-[15px] font-semibold text-white"
          >
            Connect Wallet
          </button>
        </div>
      ) : loading ? (
        <Empty>Loading NFTs…</Empty>
      ) : (
        visible.length === 0 &&
        !error && (
          <Empty>
            {base.length > 0
              ? sale === "listed"
                ? "None of these NFTs are for sale right now."
                : "Every one of these NFTs is listed for sale."
              : q
              ? "No NFTs match your search."
              : view === "mine"
                ? "Your wallet holds no NFTs from this collection yet."
                : "Nothing has been minted yet. Be the first."}
          </Empty>
        )
      )}

      {shown.length > 0 && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fill,minmax(250px,1fr))] md:gap-5">
          {shown.map((nft) => (
            <NftCard key={String(nft.id)} nft={nft} />
          ))}
        </div>
      )}

      {visible.length > PAGE_SIZE && (
        <div className="flex flex-col items-center gap-2 md:gap-2.5">
          <span className="text-[13px] text-muted md:text-sm">
            Showing {shown.length} of {visible.length} NFTs
          </span>
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="h-12 w-full cursor-pointer rounded-xl border border-ink bg-white px-7 text-[15px] font-semibold text-ink md:w-auto"
          >
            {showAll ? "Show less" : `Show all ${visible.length} NFTs`}
          </button>
        </div>
      )}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-line bg-white px-5 py-7 text-center text-[15px] text-muted md:p-10 md:text-base">
      {children}
    </p>
  );
}
