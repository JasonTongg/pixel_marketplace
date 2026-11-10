"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMarket } from "./market-context";
import { LogoMark, PlusIcon, SearchIcon } from "./icons";
import { WalletButton } from "./wallet-button";

function SearchField({ className = "" }: { className?: string }) {
  const { query, setQuery } = useMarket();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <label className={`flex h-11 items-center gap-2 rounded-xl border border-line bg-paper px-3 md:px-3.5 ${className}`}>
      <SearchIcon className="shrink-0 text-muted" />
      <span className="sr-only">Search NFTs</span>
      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          if (pathname !== "/") router.push("/#market");
        }}
        placeholder="Search name, category or #ID"
        className="w-full bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
      />
    </label>
  );
}

export function SiteHeader() {
  const { mode } = useMarket();
  const pathname = usePathname();

  return (
    <header className="border-b border-line bg-white">
      <div className="flex flex-col gap-3 px-4 pt-3.5 pb-3 md:hidden">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 font-display text-[19px] font-bold text-ink">
            <LogoMark width={24} height={24} />
            Pixel Market
          </Link>
          <WalletButton compact />
        </div>
        {pathname === "/" && <SearchField />}
      </div>

      <div className="mx-auto hidden max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-3 px-6 py-4 md:flex">
        <Link href="/" className="flex items-center gap-2.5 font-display text-[22px] font-bold text-ink">
          <LogoMark />
          Pixel Market
        </Link>

        <SearchField className="min-w-[200px] flex-1" />

        <nav className="flex gap-6 text-[15px] font-medium">
          <Link href="/#market" className="hover:text-accent">Explore</Link>
          <Link href="/#history" className="hover:text-accent">History</Link>
        </nav>

        <Link
          href="/mint"
          className="flex h-11 items-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-[15px] font-semibold text-ink"
        >
          <PlusIcon />
          Mint
        </Link>

        <WalletButton />
      </div>

      {mode === "demo" && (
        <p className="border-t border-line bg-[#FFF4D6] px-4 py-2 text-center text-[13px] text-subtle md:px-6">
          Demo mode: no contract is configured, so trades and mints are simulated in your browser.
          Set <code className="font-mono">NEXT_PUBLIC_PIXEL_MARKET_ADDRESS</code> to go on-chain.
        </p>
      )}
    </header>
  );
}
