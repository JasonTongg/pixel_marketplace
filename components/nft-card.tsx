"use client";

import { displayAddress, formatPrice, sameAddress } from "@/lib/format";
import type { Nft } from "@/lib/types";
import { nativeSymbol } from "@/lib/wagmi";
import { useMarket } from "./market-context";
import { NftArt } from "./nft-art";

const btn =
  "h-10 w-full shrink-0 cursor-pointer rounded-[10px] text-sm font-semibold md:h-11 md:w-auto md:px-5 md:text-[15px]";

export function NftCard({ nft }: { nft: Nft }) {
  const { me, select } = useMarket();
  const mine = sameAddress(nft.owner, me);
  const listed = nft.price !== null;
  const open = () => select(nft.id);

  const action = mine
    ? { label: listed ? "On sale" : "Sell", cls: "border border-ok-line bg-ok-bg text-ok" }
    : listed
      ? { label: "Buy", cls: "border-0 bg-accent text-white" }
      : { label: "View", cls: "border border-line-strong bg-white text-ink" };

  return (
    <article className="nft-card flex flex-col gap-2 rounded-[14px] border border-line bg-white p-2 md:gap-3 md:rounded-2xl md:p-3">
      <button
        type="button"
        onClick={open}
        aria-label={`View ${nft.name}`}
        className="relative cursor-pointer overflow-hidden rounded-[10px] p-0"
      >
        <NftArt nft={nft} />
        {nft.category && (
          <span className="absolute top-2.5 left-2.5 hidden rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-ink md:block">
            {nft.category}
          </span>
        )}
      </button>

      <div className="flex min-w-0 flex-col gap-px px-0.5 md:gap-0.5 md:px-1">
        <h3 className="truncate font-display text-[15px] font-bold md:text-[17px]">{nft.name}</h3>
        <p className="truncate text-xs text-muted md:text-sm">Owner {displayAddress(nft.owner, me)}</p>
      </div>

      <div className="flex flex-col gap-2 px-0.5 md:flex-row md:items-center md:justify-between md:px-1 md:pb-1">
        <div>
          <div className="hidden text-xs tracking-[.06em] text-muted uppercase md:block">Price</div>
          <div className="text-sm font-semibold md:text-base">
            {listed ? `${formatPrice(nft.price!)} ${nativeSymbol}` : "Not for sale"}
          </div>
        </div>
        <button type="button" onClick={open} className={`${btn} ${action.cls}`}>
          {action.label}
        </button>
      </div>
    </article>
  );
}
