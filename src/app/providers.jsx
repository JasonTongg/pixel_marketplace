"use client";

// BELUM DISETUP: langkah 1.1 di LIVE_CODING.md.
// Nanti aplikasi dibungkus WagmiProvider → QueryClientProvider → RainbowKitProvider.
import { MarketProvider } from "@/components/market-context";

export function Providers({ children }) {
  return <MarketProvider>{children}</MarketProvider>;
}
