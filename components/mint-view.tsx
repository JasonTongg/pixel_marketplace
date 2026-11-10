"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { displayAddress, errorMessage, formatPrice, parsePrice } from "@/lib/format";
import { nativeSymbol } from "@/lib/wagmi";
import { ContractAddress } from "./collection-bar";
import { ChevronLeft } from "./icons";
import { useMarket } from "./market-context";
import { NftArt } from "./nft-art";
import { Notice, type NoticeState } from "./notice";

const STEPS = [
  "Press Mint. The contract creates the next token in the collection, straight into your wallet.",
  "Tokens are minted in order, from #0 to the last one. Each number has its own artwork, name, description and category.",
  "Your NFT appears on the right. Keep it, or list it for sale.",
];

export function MintView() {
  const market = useMarket();
  const { me, items, nextTokenId, maxSupply, mintPrice, lastMintedId, setLastMintedId, setView, setQuery } = market;
  const priceLabel = mintPrice !== null ? ` · ${formatPrice(mintPrice)} ${nativeSymbol}` : "";
  const left = maxSupply !== null ? maxSupply - nextTokenId : null;
  const soldOut = left !== null && left <= 0n;
  const { openConnectModal } = useConnectModal();
  const router = useRouter();
  const [listAfter, setListAfter] = useState(false);
  const [price, setPrice] = useState("");
  const [notice, setNotice] = useState<NoticeState>(null);
  const [pending, setPending] = useState(false);

  const minted = lastMintedId !== null ? items.find((x) => x.id === lastMintedId) : undefined;

  async function mint() {
    if (!me) {
      openConnectModal?.();
      return;
    }
    const wei = listAfter ? parsePrice(price) : null;
    if (listAfter && !wei) {
      setNotice({ ok: false, text: `Enter a sale price above 0 ${nativeSymbol}, or untick "List for sale".` });
      return;
    }
    setPending(true);
    setNotice(null);
    try {
      const id = await market.mint(wei);
      setLastMintedId(id);
      setPrice("");
      setNotice({
        ok: true,
        text: wei
          ? `You minted token #${id} and listed it for ${formatPrice(wei)} ${nativeSymbol}.`
          : `You minted token #${id}. It is in your wallet.`,
      });
    } catch (err) {
      setNotice({ ok: false, text: errorMessage(err) });
    } finally {
      setPending(false);
    }
  }

  function seeMine() {
    setView("mine");
    setQuery("");
    router.push("/#market");
  }

  return (
    <main className="mx-auto flex max-w-[1200px] flex-col gap-[18px] px-4 pt-5 pb-6 md:gap-8 md:px-6 md:pt-10 md:pb-16">
      <div className="flex max-w-[720px] flex-col gap-2 md:gap-3">
        <Link
          href="/"
          className="-ml-1.5 hidden h-11 items-center gap-1.5 self-start text-[15px] font-semibold text-ink md:flex"
        >
          <ChevronLeft width={18} height={18} />
          Back to marketplace
        </Link>
        <h1 className="font-display text-[30px] leading-[1.1] font-bold tracking-[-0.02em] md:text-[44px]">
          Mint a new NFT
        </h1>
        <p className="text-[15px] leading-normal text-body md:text-[17px] md:leading-[1.55]">
          Your NFT is minted from the Pixel Market Collection contract <ContractAddress /> straight into your
          connected wallet. Tokens are minted in order, so you get the next number in the collection.
        </p>
        {mintPrice !== null && (
          <p className="text-[15px]">
            Mint price: <span className="font-semibold">{formatPrice(mintPrice)} {nativeSymbol}</span> per NFT, plus
            network gas.
          </p>
        )}
        {left !== null && (
          <p className="text-[15px] font-semibold">
            {soldOut ? "Sold out: all " : `${left} of `}
            {String(maxSupply)} artworks {soldOut ? "have been minted." : "left to mint. Each one exists only once."}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-[18px] md:gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <div className="flex flex-col gap-[18px] md:gap-[22px] md:rounded-[20px] md:border md:border-line md:bg-white md:p-7">
          <div className="hidden flex-col gap-3.5 md:flex">
            <h2 className="text-[15px] font-semibold">How minting works</h2>
            <ol className="flex flex-col gap-2.5 text-[15px] leading-normal text-subtle">
              {STEPS.map((s, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="flex size-7 flex-none items-center justify-center rounded-full bg-ink text-[13px] font-semibold text-white">
                    {i + 1}
                  </span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex flex-col gap-2.5 rounded-[14px] border border-line bg-white p-3.5 md:gap-3 md:border-0 md:bg-paper md:p-4">
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={listAfter}
                onChange={(e) => setListAfter(e.target.checked)}
                className="size-5 accent-accent"
              />
              <span className="text-[15px] font-semibold">List for sale right after minting</span>
            </label>
            {listAfter && (
              <label className="flex h-12 items-center gap-2 rounded-xl border border-line-strong bg-white px-3.5">
                <span className="sr-only">Sale price in {nativeSymbol}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-transparent text-base font-semibold text-ink outline-none"
                />
                <span className="font-semibold text-muted">{nativeSymbol}</span>
              </label>
            )}
          </div>

          <Notice notice={notice} />

          <div className="flex flex-col gap-3 md:flex-row md:flex-wrap">
            <button
              type="button"
              onClick={mint}
              disabled={pending || soldOut}
              className="h-[52px] w-full cursor-pointer rounded-xl bg-accent px-7 text-base font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 md:w-auto"
            >
              {pending
                ? "Confirm in your wallet…"
                : soldOut
                  ? "Sold out"
                  : !me
                  ? "Connect wallet to mint"
                  : lastMintedId !== null
                    ? `Mint another${priceLabel}`
                    : `Mint NFT${priceLabel}`}
            </button>
            {lastMintedId !== null && (
              <button
                type="button"
                onClick={seeMine}
                className="h-12 w-full cursor-pointer rounded-xl border border-line-strong bg-white px-6 text-[15px] font-semibold text-ink md:h-[52px] md:w-auto md:text-base"
              >
                View in My NFTs
              </button>
            )}
          </div>
        </div>

        <aside className="order-first flex w-full flex-col gap-2 md:max-w-[400px] md:gap-3 lg:order-none lg:max-w-none">
          <span className="text-xs font-semibold tracking-[.06em] text-muted uppercase">
            {minted ? "You minted" : "Next mint"}
          </span>
          <article
            className={`flex rounded-2xl border border-line bg-white md:flex-col md:gap-3 md:p-3 ${
              minted ? "flex-col gap-2.5 p-2.5" : "flex-row items-center gap-3.5 p-2.5 md:items-stretch"
            }`}
          >
            {minted ? (
              <>
                <div className="relative overflow-hidden rounded-[10px]">
                  <NftArt nft={minted} labelled />
                  {minted.category && (
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-white px-2.5 py-1 text-xs font-semibold">
                      {minted.category}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1 px-1">
                  <div className="font-display text-[17px] font-bold">{minted.name}</div>
                  <div className="text-sm text-muted">
                    Token #{String(minted.id)} · Owner {displayAddress(minted.owner, me)}
                  </div>
                  {minted.description && (
                    <p className="text-sm leading-[1.45] text-subtle">{minted.description}</p>
                  )}
                </div>
                <div className="px-1 pb-1">
                  <div className="text-xs tracking-[.06em] text-muted uppercase">Price</div>
                  <div className="text-base font-semibold">
                    {minted.price !== null ? `${formatPrice(minted.price)} ${nativeSymbol}` : "Not for sale"}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="flex size-28 flex-none items-center justify-center rounded-[10px] bg-ink md:aspect-square md:size-auto md:w-full">
                  <span className="font-display text-[56px] font-bold text-paper md:text-8xl">
                    {lastMintedId !== null ? "…" : "?"}
                  </span>
                </div>
                <div className="flex flex-col gap-1 md:gap-0.5 md:px-1 md:pb-1">
                  <div className="font-display text-[17px] font-bold">
                    Token #{String(lastMintedId ?? nextTokenId)}
                  </div>
                  <div className="text-sm text-muted">
                    {lastMintedId !== null
                      ? "Revealing your NFT…"
                      : soldOut
                        ? "The collection is sold out. Browse the marketplace to buy one."
                        : "Mint to reveal its artwork, name and category"}
                  </div>
                </div>
              </>
            )}
          </article>
        </aside>
      </div>
    </main>
  );
}
