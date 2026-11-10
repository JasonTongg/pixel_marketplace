"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useEffect, useRef, useState } from "react";
import {
  displayAddress,
  errorMessage,
  formatPrice,
  parsePrice,
  sameAddress,
  timeAgo,
} from "@/lib/format";
import type { Nft } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import { nativeSymbol } from "@/lib/wagmi";
import { ContractAddress } from "./collection-bar";
import { CloseIcon } from "./icons";
import { useMarket } from "./market-context";
import { NftArt } from "./nft-art";
import { Notice, type NoticeState } from "./notice";

export function NftModal() {
  const { items, selectedId, select } = useMarket();
  const nft = items.find((x) => x.id === selectedId);
  if (!nft) return null;
  return <Dialog key={String(nft.id)} nft={nft} onClose={() => select(null)} />;
}

const primaryBtn =
  "h-12 cursor-pointer rounded-xl border-0 bg-accent px-5 text-base font-semibold text-white disabled:cursor-wait disabled:opacity-60";

function Dialog({ nft, onClose }: { nft: Nft; onClose: () => void }) {
  const market = useMarket();
  const { me, history } = market;
  const { openConnectModal } = useConnectModal();
  const now = useNow();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [listPrice, setListPrice] = useState("");
  const [notice, setNotice] = useState<NoticeState>(null);
  const [pending, setPending] = useState(false);

  const mine = sameAddress(nft.owner, me);
  const listed = nft.price !== null;
  const events = history.filter((h) => h.tokenId === nft.id);

  useEffect(() => {
    dialogRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  async function run(action: () => Promise<void>, success: string) {
    if (!me) {
      openConnectModal?.();
      return;
    }
    setPending(true);
    setNotice(null);
    try {
      await action();
      setNotice({ ok: true, text: success });
    } catch (err) {
      setNotice({ ok: false, text: errorMessage(err) });
    } finally {
      setPending(false);
    }
  }

  const buy = () =>
    run(() => market.buy(nft), `Purchase complete. ${nft.name} is now in your wallet.`);

  const list = () => {
    const wei = parsePrice(listPrice);
    if (!wei) {
      setNotice({ ok: false, text: `Enter a price above 0 ${nativeSymbol}.` });
      return;
    }
    run(
      () => market.list(nft, wei),
      `${nft.name} is now on sale for ${formatPrice(wei)} ${nativeSymbol}.`,
    );
  };

  const cancel = () =>
    run(() => market.cancel(nft), `Listing cancelled. ${nft.name} is no longer on sale.`);

  return (
    <div
      className="fixed inset-0 z-10 flex items-end justify-center bg-[rgb(20_20_26/0.55)] md:items-center md:p-4"
      onClick={(e) => e.target === e.currentTarget && !pending && onClose()}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="nft-dialog-title"
        onKeyDown={(e) => e.key === "Escape" && !pending && onClose()}
        className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-[22px] outline-none bg-white px-4 pt-2.5 pb-7 md:max-w-[920px] md:rounded-[20px] md:p-6"
      >
        <div className="mb-3.5 flex items-center justify-between md:hidden">
          <span aria-hidden="true" className="ml-[calc(50%-20px)] h-1 w-10 rounded-sm bg-chip" />
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            aria-label="Close"
            className="flex size-11 cursor-pointer items-center justify-center rounded-xl bg-paper text-ink"
          >
            <CloseIcon />
          </button>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          aria-label="Close"
          className="absolute top-3.5 right-3.5 hidden size-11 cursor-pointer items-center justify-center rounded-xl bg-paper text-ink md:flex"
        >
          <CloseIcon />
        </button>

        <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
          <div className="hidden md:block">
            <NftArt nft={nft} scale="72%" labelled className="rounded-[14px]" />
          </div>

          <div className="flex flex-col gap-3.5 md:gap-4 md:pt-2">
            <div className="flex items-center gap-3.5 md:flex-col md:items-stretch md:gap-4">
              <div className="w-[104px] flex-none overflow-hidden rounded-xl md:hidden">
                <NftArt nft={nft} scale="72%" />
              </div>
              <div className="flex min-w-0 flex-col gap-1 md:gap-4">
                {nft.category && (
                  <span className="self-start rounded-full bg-paper px-[9px] py-[3px] text-xs font-semibold md:px-2.5 md:py-1">
                    {nft.category}
                  </span>
                )}
                <h2
                  id="nft-dialog-title"
                  className="font-display text-[22px] leading-[1.15] font-bold md:pr-12 md:text-[34px] md:leading-[1.1]"
                >
                  {nft.name}
                </h2>
                <span className="text-[13px] text-muted md:hidden">Token #{String(nft.id)} · ERC-721</span>
              </div>
            </div>
            {nft.description && (
              <p className="text-sm leading-relaxed text-subtle md:text-[15px]">{nft.description}</p>
            )}

            <dl className="grid grid-cols-2 gap-2.5 text-[13px] md:flex md:flex-wrap md:gap-6 md:text-sm">
              <div>
                <dt className="text-muted">Creator</dt>
                <dd className="text-sm font-semibold">{displayAddress(nft.creator, me)}</dd>
              </div>
              <div>
                <dt className="text-muted">Owner</dt>
                <dd className="text-sm font-semibold">{displayAddress(nft.owner, me)}</dd>
              </div>
              <div className="hidden md:block">
                <dt className="text-muted">Token ID</dt>
                <dd className="font-semibold">#{String(nft.id)}</dd>
              </div>
            </dl>

            <p className="hidden text-[13px] text-muted md:block">
              Pixel Market Collection · ERC-721 · <ContractAddress />
            </p>

            <div className="flex flex-col gap-2.5 rounded-[14px] bg-paper p-3.5 md:gap-3 md:p-4">
              <div className="text-xs tracking-[.06em] text-muted uppercase">Price</div>
              <div className="font-display text-2xl font-bold md:text-[28px]">
                {listed ? `${formatPrice(nft.price!)} ${nativeSymbol}` : "Not for sale"}
              </div>

              {!mine && listed && (
                <button type="button" onClick={buy} disabled={pending} className={primaryBtn}>
                  {pending ? "Confirm in your wallet…" : me ? "Buy now" : "Connect wallet to buy"}
                </button>
              )}

              {!mine && !listed && (
                <div className="flex h-12 items-center justify-center rounded-xl bg-track text-center font-semibold text-subtle">
                  The owner hasn&apos;t listed this NFT for sale
                </div>
              )}

              {mine && !listed && (
                <div className="flex flex-col gap-2.5">
                  <p className="text-sm font-semibold text-ok">You own this NFT. Set a price to put it on sale.</p>
                  <div className="flex flex-wrap gap-2">
                    <label className="flex h-12 min-w-[140px] flex-1 items-center gap-2 rounded-xl border border-line-strong bg-white px-3.5">
                      <span className="sr-only">Sale price in {nativeSymbol}</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        value={listPrice}
                        onChange={(e) => setListPrice(e.target.value)}
                        placeholder="0.00"
                        className="w-full bg-transparent text-base font-semibold text-ink outline-none"
                      />
                      <span className="font-semibold text-muted">{nativeSymbol}</span>
                    </label>
                    <button type="button" onClick={list} disabled={pending} className={primaryBtn}>
                      {pending ? "Confirm in your wallet…" : "List for sale"}
                    </button>
                  </div>
                </div>
              )}

              {mine && listed && (
                <div className="flex flex-col gap-2.5">
                  <p className="text-sm font-semibold text-ok">
                    You own this NFT and it is on sale. Anyone can buy it at this price.
                  </p>
                  <button
                    type="button"
                    onClick={cancel}
                    disabled={pending}
                    className="h-12 cursor-pointer rounded-xl border border-line-strong bg-white text-base font-semibold text-ink disabled:cursor-wait disabled:opacity-60"
                  >
                    {pending ? "Confirm in your wallet…" : "Cancel listing"}
                  </button>
                </div>
              )}

              <Notice notice={notice} />
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="text-[15px] font-semibold">History</h3>
              {events.length === 0 && <p className="text-sm text-muted">No activity yet.</p>}
              {events.map((h) => (
                <div key={h.key} className="flex justify-between gap-3 border-t border-line-soft py-2.5 text-sm">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-semibold">{h.type}</span>
                    <span className="text-muted">
                      {displayAddress(h.from, me)} → {displayAddress(h.to, me)}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 text-right">
                    <span className="font-semibold">
                      {h.price !== undefined ? `${formatPrice(h.price)} ${nativeSymbol}` : "—"}
                    </span>
                    <span className="text-muted">{timeAgo(h.timestamp, now)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
