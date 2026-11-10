"use client";

import { CONTRACT_ADDRESS } from "@/lib/contract";
import { shortAddress } from "@/lib/format";
import { targetChain } from "@/lib/wagmi";
import { DocIcon } from "./icons";
import { useMarket } from "./market-context";

export function ContractAddress() {
  if (!CONTRACT_ADDRESS) {
    return <span className="font-mono text-ink">Demo (not deployed)</span>;
  }
  const explorer = targetChain.blockExplorers?.default.url;
  const label = shortAddress(CONTRACT_ADDRESS);
  return explorer ? (
    <a
      href={`${explorer}/address/${CONTRACT_ADDRESS}`}
      target="_blank"
      rel="noreferrer"
      title={CONTRACT_ADDRESS}
      className="font-mono text-ink underline decoration-line-strong underline-offset-2 hover:text-accent"
    >
      {label}
    </a>
  ) : (
    <span title={CONTRACT_ADDRESS} className="font-mono text-ink">{label}</span>
  );
}

export function CollectionBar() {
  const { items, maxSupply } = useMarket();
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 self-start rounded-xl border border-line bg-white px-4 py-3 text-sm">
      <span className="flex items-center gap-2 font-semibold">
        <DocIcon />
        Pixel Market Collection
      </span>
      <span className="text-muted">
        Contract <ContractAddress />
      </span>
      <span className="text-muted">
        Network <span className="font-semibold text-ink">{targetChain.name}</span>
      </span>
      <span className="text-muted">
        Standard <span className="font-semibold text-ink">ERC-721</span>
      </span>
      <span className="text-muted">
        Minted{" "}
        <span className="font-semibold text-ink">
          {items.length}
          {maxSupply !== null && ` / ${maxSupply}`}
        </span>
      </span>
    </div>
  );
}

export function CollectionCard() {
  const { items, maxSupply } = useMarket();
  return (
    <div className="flex flex-col gap-1 rounded-[14px] border border-line bg-white px-3.5 py-3 text-[13px] md:hidden">
      <span className="text-sm font-semibold">Pixel Market Collection</span>
      <span className="text-muted">
        ERC-721 · {items.length}
        {maxSupply !== null && ` / ${maxSupply}`} minted · <ContractAddress />
      </span>
    </div>
  );
}
