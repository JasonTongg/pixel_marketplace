"use client";

import { MarketProvider } from "@/components/market-context";

// BELUM DISETUP: langkah 3.3 menambahkan WagmiProvider, QueryClientProvider, dan RainbowKitProvider di sini.
export function Providers({ children }) {
  return <MarketProvider>{children}</MarketProvider>;
}
