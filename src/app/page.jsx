import { CollectionBar, CollectionCard } from "@/components/collection-bar";
import { HistorySection } from "@/components/history-section";
import { MarketSection } from "@/components/market-section";

export default function Home() {
  return (
    <main className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 pt-4 pb-6 md:gap-16 md:px-6 md:pt-12 md:pb-16">
      <section className="hidden max-w-[720px] flex-col gap-4 md:flex">
        <h1 className="font-display text-[38px] leading-[1.05] font-bold tracking-[-0.02em] sm:text-[56px]">
          Discover, collect and sell digital art.
        </h1>
        <p className="text-lg leading-[1.55] text-body">
          Every NFT here is minted from one smart contract. Open any NFT to see its owner and full trade history, and
          connect your wallet to buy it in one click.
        </p>
        <CollectionBar />
      </section>

      <CollectionCard />
      <MarketSection />
      <div className="hidden md:block">
        <HistorySection />
      </div>
    </main>
  );
}
